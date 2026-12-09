/**
 * OPTIONAL: nice link previews for ONE business (WhatsApp, Facebook, Google).
 * Location: api/business.js   (a Vercel serverless function)
 *
 * WHY: WhatsApp and Facebook do not run our React code. Without this, every
 * business link shows the same home-page preview. This function opens the normal
 * index.html, puts the business name, text and first photo into it, and sends it.
 * The React app then starts exactly as usual.
 *
 * SAFE BY DESIGN
 *  - only approved, not-expired businesses (the same rule as the website)
 *  - everything is HTML-escaped (a business name can never inject code)
 *  - if ANYTHING fails, the normal page is still sent
 */

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

// <meta property="og:title" content="...">  ->  replaces only the content
function setMeta(html, attr, key, value) {
  const re = new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`, 'i')
  return html.replace(re, (_m, before, after) => before + esc(value) + after)
}

const shorten = (text, max = 160) => {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max - 1).trim()}…` : clean
}

export function inject(html, business, siteUrl, id) {
  const name = business.name
  const city = business.cities?.name_en || ''
  const ward = business.wards?.name || ''
  const place = [ward, city].filter(Boolean).join(', ')
  const category = business.categories?.name_en || ''
  const description =
    shorten(business.description_ha || business.description_en) ||
    shorten([category, place].filter(Boolean).join(' · ') + ' | Asartun Directory')

  const photos = [...(business.business_photos || [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
  const photo = photos[0]?.image_url || ''
  const hasPhoto = /^https:\/\//i.test(photo)
  const image = hasPhoto ? photo : `${siteUrl}/og-image.png`
  const pageUrl = `${siteUrl}/business/${id}`
  const title = `${name} | Asartun Directory`

  let out = html
  out = out.replace(/<title>[^<]*<\/title>/i, `<title>${esc(title)}</title>`)
  out = setMeta(out, 'name', 'description', description)
  out = setMeta(out, 'property', 'og:title', title)
  out = setMeta(out, 'property', 'og:description', description)
  out = setMeta(out, 'property', 'og:url', pageUrl)
  out = setMeta(out, 'property', 'og:image', image)
  out = setMeta(out, 'name', 'twitter:title', title)
  out = setMeta(out, 'name', 'twitter:description', description)
  out = setMeta(out, 'name', 'twitter:image', image)
  // the 1200x630 size belongs to our own image only
  if (hasPhoto) out = out.replace(/\s*<meta property="og:image:(width|height)"[^>]*>/gi, '')

  // Information for Google (local business)
  const data = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name,
    url: pageUrl,
    ...(hasPhoto ? { image: photo } : {}),
    ...(business.phone ? { telephone: business.phone } : {}),
    address: {
      '@type': 'PostalAddress',
      ...(business.address || ward ? { streetAddress: [business.address, ward].filter(Boolean).join(', ') } : {}),
      ...(city ? { addressLocality: city } : {}),
      addressRegion: 'Kebbi',
      addressCountry: 'NG',
    },
  }
  const json = JSON.stringify(data).replace(/</g, '\\u003c')
  const extra = `<link rel="canonical" href="${esc(pageUrl)}" />\n    <script type="application/ld+json">${json}</script>\n  </head>`
  return out.replace('</head>', () => extra)
}

export default async function handler(req, res) {
  const id = String(req.query?.id || '')
  const host = req.headers['x-forwarded-host'] || req.headers.host
  const origin = `https://${host}`
  const siteUrl = (process.env.VITE_SITE_URL || origin).replace(/\/+$/, '')

  // 1) the normal page (a static file of this same deployment)
  let html
  try {
    const page = await fetch(`${origin}/index.html`)
    if (!page.ok) throw new Error(`index.html ${page.status}`)
    html = await page.text()
  } catch (err) {
    console.error('business preview: cannot read index.html', err)
    res.statusCode = 302
    res.setHeader('Location', '/')
    res.end()
    return
  }

  // 2) the business (public data only); on any problem we keep the normal page
  try {
    const base = process.env.VITE_SUPABASE_URL
    const key = process.env.VITE_SUPABASE_ANON_KEY
    if (base && key && /^\d{1,9}$/.test(id)) {
      const url = new URL(`${base.replace(/\/+$/, '')}/rest/v1/businesses`)
      url.searchParams.set('id', `eq.${id}`)
      url.searchParams.set('status', 'eq.approved')
      if (process.env.HIDE_EXPIRED_LISTINGS === 'true') {
        url.searchParams.set('or', `(expires_at.is.null,expires_at.gt.${new Date().toISOString()})`)
      }
      url.searchParams.set(
        'select',
        'id,name,address,phone,description_ha,description_en,cities(name_en),wards(name),categories(name_en),business_photos(image_url,sort_order)'
      )
      url.searchParams.set('limit', '1')
      const response = await fetch(url, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
      if (response.ok) {
        const rows = await response.json()
        if (rows[0]) html = inject(html, rows[0], siteUrl, id)
      }
    }
  } catch (err) {
    console.error('business preview: using the normal page', err)
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600')
  res.status(200).send(html)
}
