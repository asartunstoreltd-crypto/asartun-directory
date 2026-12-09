/* ============================================================
   PHASE 15 - ADMIN SEES CALLS, WHATSAPP AND QR (whole directory + each business)
   Run AFTER: phase14-qr-stats.sql   (safe to run twice)
   ============================================================ */

/* 1. Admin overview: same as phase 6 + qr_views at the end */
DROP FUNCTION IF EXISTS public.admin_overview(INT);

CREATE FUNCTION public.admin_overview(p_days INT DEFAULT 30)
RETURNS TABLE (
  views BIGINT, calls BIGINT, whatsapp BIGINT,
  prev_views BIGINT, prev_calls BIGINT, prev_whatsapp BIGINT,
  new_businesses BIGINT, prev_new_businesses BIGINT,
  qr_views BIGINT
)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_days INT := LEAST(GREATEST(COALESCE(p_days, 30), 1), 90);
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin only';
  END IF;

  RETURN QUERY
  WITH ev AS (
    SELECT x.event_type, x.source, (x.created_at >= NOW() - MAKE_INTERVAL(days => v_days)) AS is_current
    FROM public.business_events x
    WHERE x.created_at >= NOW() - MAKE_INTERVAL(days => 2 * v_days)
  )
  SELECT
    COUNT(*) FILTER (WHERE ev.event_type = 'view'     AND ev.is_current),
    COUNT(*) FILTER (WHERE ev.event_type = 'call'     AND ev.is_current),
    COUNT(*) FILTER (WHERE ev.event_type = 'whatsapp' AND ev.is_current),
    COUNT(*) FILTER (WHERE ev.event_type = 'view'     AND NOT ev.is_current),
    COUNT(*) FILTER (WHERE ev.event_type = 'call'     AND NOT ev.is_current),
    COUNT(*) FILTER (WHERE ev.event_type = 'whatsapp' AND NOT ev.is_current),
    (SELECT COUNT(*) FROM public.businesses b
       WHERE b.created_at >= NOW() - MAKE_INTERVAL(days => v_days)),
    (SELECT COUNT(*) FROM public.businesses b
       WHERE b.created_at >= NOW() - MAKE_INTERVAL(days => 2 * v_days)
         AND b.created_at <  NOW() - MAKE_INTERVAL(days => v_days)),
    COUNT(*) FILTER (WHERE ev.event_type = 'view' AND ev.source = 'qr' AND ev.is_current)
  FROM ev;
END;
$$;

/* 2. Admin: numbers of EVERY business (for the list "Kasuwanci") */
DROP FUNCTION IF EXISTS public.admin_business_stats(INT);

CREATE FUNCTION public.admin_business_stats(p_days INT DEFAULT 30)
RETURNS TABLE (business_id INT, views BIGINT, calls BIGINT, whatsapp BIGINT, qr_views BIGINT)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_days INT := LEAST(GREATEST(COALESCE(p_days, 30), 1), 90);
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin only';
  END IF;

  RETURN QUERY
  SELECT
    e.business_id,
    COUNT(*) FILTER (WHERE e.event_type = 'view'),
    COUNT(*) FILTER (WHERE e.event_type = 'call'),
    COUNT(*) FILTER (WHERE e.event_type = 'whatsapp'),
    COUNT(*) FILTER (WHERE e.event_type = 'view' AND e.source = 'qr')
  FROM public.business_events e
  WHERE e.created_at >= NOW() - MAKE_INTERVAL(days => v_days)
  GROUP BY e.business_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_overview(INT)       FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_business_stats(INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_overview(INT)       TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_business_stats(INT) TO authenticated;

SELECT COUNT(*) AS functions_found
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' AND p.proname IN ('admin_overview', 'admin_business_stats');
