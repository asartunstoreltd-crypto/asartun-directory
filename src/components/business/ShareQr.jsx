/**
 * Share tools for ONE live business: WhatsApp message, copy link, and a QR poster to print.
 * Location: src/components/business/ShareQr.jsx
 *
 * Needs the package "qrcode":   npm install qrcode
 * The poster is drawn in the browser (nothing is uploaded) and saved as a PNG.
 */
import React, { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../i18n'

const GREEN = '#15803d'

// The public address of the business page (VITE_SITE_URL if set, else this site)
function businessUrl(id) {
  const site = String(import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/+$/, '')
  return `${site}/business/${id}`
}

// Break a name into at most `maxLines` lines that fit `maxWidth`
function wrapText(ctx, text, maxWidth, maxLines) {
  const words = String(text).split(/\s+/).filter(Boolean)
  const lines = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width <= maxWidth || !line) {
      line = test
    } else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    kept[maxLines - 1] = `${kept[maxLines - 1].replace(/\s+\S*$/, '')}…`
    return kept
  }
  return lines
}

// Draws the poster (name + QR + website name) and returns a canvas
async function drawPoster(business, url, texts) {
  const QRCode = (await import('qrcode')).default
  const qrCanvas = document.createElement('canvas')
  // the code opens the page with ?src=qr so the owner can see how many came from the poster
  await QRCode.toCanvas(qrCanvas, `${url}?src=qr`, { width: 720, margin: 1, errorCorrectionLevel: 'M' })

  const W = 1080
  const H = 1440
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const font = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)

  // top band
  ctx.fillStyle = GREEN
  ctx.fillRect(0, 0, W, 170)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `bold 64px ${font}`
  ctx.fillText('Asartun Directory', W / 2, 85)

  // business name (up to 2 lines)
  ctx.fillStyle = '#111827'
  ctx.font = `bold 78px ${font}`
  const lines = wrapText(ctx, business.name, W - 160, 2)
  const startY = 330 - ((lines.length - 1) * 90) / 2
  lines.forEach((l, i) => ctx.fillText(l, W / 2, startY + i * 90))

  // QR with a frame
  const qrSize = 720
  const qx = (W - qrSize) / 2
  const qy = 480
  ctx.strokeStyle = GREEN
  ctx.lineWidth = 10
  ctx.strokeRect(qx - 30, qy - 30, qrSize + 60, qrSize + 60)
  ctx.drawImage(qrCanvas, qx, qy, qrSize, qrSize)

  // instructions
  ctx.fillStyle = GREEN
  ctx.font = `bold 56px ${font}`
  ctx.fillText(texts.scan, W / 2, 1270)
  ctx.fillStyle = '#4b5563'
  ctx.font = `34px ${font}`
  ctx.fillText(url.replace(/^https?:\/\//, ''), W / 2, 1350)
  return canvas
}

function ShareQr({ business }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState(false)
  const [copied, setCopied] = useState(false)
  const posterRef = useRef(null)
  const url = businessUrl(business.id)

  // Draw the poster only when the panel is opened
  useEffect(() => {
    if (!open || posterRef.current) return undefined
    let cancelled = false
    drawPoster(business, url, { scan: t('qrScan') })
      .then((canvas) => {
        if (cancelled) return
        posterRef.current = canvas
        setPreview(canvas.toDataURL('image/png'))
      })
      .catch((err) => {
        console.error('QR poster error:', err)
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [open, business, url, t])

  const download = () => {
    const canvas = posterRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) return
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `asartun-qr-${business.id}.png`
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    }, 'image/png')
  }

  const message = t('shareMessage').replace('{name}', business.name)
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${message}\n${url}`)}`

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard blocked - the link is also shown below
    }
  }

  const btn =
    'inline-flex items-center justify-center gap-2 px-4 py-3 font-semibold rounded-xl border-2 active:scale-95'

  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 space-y-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between text-left font-semibold text-gray-900"
      >
        <span>
          <span aria-hidden="true">📣 </span>
          {t('shareToolsTitle')}
        </span>
        <span aria-hidden="true">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="space-y-3">
          <p className="text-sm text-gray-600">{t('shareToolsHelp')}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`${btn} border-[#25D366] bg-[#25D366] text-white`}
            >
              <span aria-hidden="true">💬</span>
              {t('shareOnWhatsApp')}
            </a>
            <button type="button" onClick={copyLink} className={`${btn} border-gray-300 bg-white text-gray-900`}>
              <span aria-hidden="true">🔗</span>
              {copied ? t('linkCopied') : t('copyLink')}
            </button>
          </div>
          <p className="text-xs text-gray-500 break-all">{url}</p>

          <div className="space-y-2">
            <h3 className="font-semibold text-gray-900">{t('qrTitle')}</h3>
            <p className="text-sm text-gray-600">{t('qrHelp')}</p>
            {error && <p className="text-sm text-red-600">{t('qrError')}</p>}
            {!error && !preview && <p className="text-sm text-gray-500">{t('loading')}</p>}
            {preview && (
              <>
                <img
                  src={preview}
                  alt={t('qrTitle')}
                  className="w-full max-w-xs mx-auto rounded-lg border border-gray-200 bg-white"
                />
                <button type="button" onClick={download} className={`${btn} w-full border-primary-600 bg-primary-600 text-white`}>
                  <span aria-hidden="true">⬇️</span>
                  {t('qrDownload')}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default ShareQr
