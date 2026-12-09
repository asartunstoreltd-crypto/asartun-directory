/**
 * OPTIONAL: /sitemap.xml - a list of all business pages for Google.
 * Location: api/sitemap.js   (a Vercel serverless function)
 */
const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

export default async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host
  const site = (process.env.VITE_SITE_URL || `https://${host}`).replace(/\/+$/, '')

  const urls = [{ loc: `${site}/` }, { loc: `${site}/search` }]

  try {
    const base = process.env.VITE_SUPABASE_URL
    const key = process.env.VITE_SUPABASE_ANON_KEY
    if (base && key) {
      const url = new URL(`${base.replace(/\/+$/, '')}/rest/v1/businesses`)
      url.searchParams.set('status', 'eq.approved')
      if (process.env.HIDE_EXPIRED_LISTINGS === 'true') {
        url.searchParams.set('or', `(expires_at.is.null,expires_at.gt.${new Date().toISOString()})`)
      }
      url.searchParams.set('select', 'id,updated_at')
      url.searchParams.set('order', 'id.asc')
      url.searchParams.set('limit', '1000')
      const response = await fetch(url, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
      if (response.ok) {
        const rows = await response.json()
        for (const row of rows) {
          urls.push({ loc: `${site}/business/${row.id}`, lastmod: row.updated_at ? String(row.updated_at).slice(0, 10) : '' })
        }
      }
    }
  } catch (err) {
    console.error('sitemap: showing only the main pages', err)
  }

  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls
      .map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${esc(u.lastmod)}</lastmod>` : ''}</url>`)
      .join('\n') +
    `\n</urlset>\n`

  res.setHeader('Content-Type', 'application/xml; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=7200')
  res.status(200).send(body)
}
