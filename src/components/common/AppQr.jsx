/**
 * QR code of the whole app (the home page link only) - to scan, share and print.
 * Location: src/components/common/AppQr.jsx
 *
 * Needs the package "qrcode" (already installed for the business QR).
 * The address is VITE_SITE_URL if set, else the address of this site. No tracking added:
 * the code is only the link of the app.
 * The picture is drawn in the browser (nothing is uploaded).
 */
import React, { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../i18n'

const GREEN = '#15803d'
const siteUrl = () => String(import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/+$/, '')

const loadImage = (src) =>
  new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null) // no logo: the QR still works
    img.src = src
  })

async function drawPoster(url, scanText) {
  const QRCode = (await import('qrcode')).default
  const qrSize = 720
  const qrCanvas = document.createElement('canvas')
  // level H: up to 30% of the code can be covered, so the logo in the middle is safe
  await QRCode.toCanvas(qrCanvas, url, { width: qrSize, margin: 1, errorCorrectionLevel: 'H' })

  const logo = await loadImage('/asartun-logo-192.png')

  const W = 1080
  const H = 1440
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const font = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)

  // top band with logo and name
  ctx.fillStyle = GREEN
  ctx.fillRect(0, 0, W, 190)
  if (logo) ctx.drawImage(logo, 90, 35, 120, 120)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `bold 70px ${font}`
  ctx.fillText('Asartun Directory', logo ? W / 2 + 60 : W / 2, 95)

  ctx.fillStyle = '#111827'
  ctx.font = `bold 60px ${font}`
  ctx.fillText('Kebbi', W / 2, 320)

  // QR with a frame and the logo in the middle
  const qx = (W - qrSize) / 2
  const qy = 430
  ctx.strokeStyle = GREEN
  ctx.lineWidth = 10
  ctx.strokeRect(qx - 30, qy - 30, qrSize + 60, qrSize + 60)
  ctx.drawImage(qrCanvas, qx, qy, qrSize, qrSize)
  if (logo) {
    const box = 170
    const cx = W / 2
    const cy = qy + qrSize / 2
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(cx, cy, box / 2 + 12, 0, Math.PI * 2)
    ctx.fill()
    ctx.drawImage(logo, cx - box / 2, cy - box / 2, box, box)
  }

  ctx.fillStyle = GREEN
  ctx.font = `bold 56px ${font}`
  ctx.fillText(scanText, W / 2, 1255)
  ctx.fillStyle = '#4b5563'
  ctx.font = `38px ${font}`
  ctx.fillText(url.replace(/^https?:\/\//, ''), W / 2, 1340)
  return canvas
}

function AppQr() {
  const { t } = useLanguage()
  const [preview, setPreview] = useState('')
  const [error, setError] = useState(false)
  const [copied, setCopied] = useState(false)
  const posterRef = useRef(null)
  const url = siteUrl()

  useEffect(() => {
    let cancelled = false
    drawPoster(url, t('qrScan'))
      .then((canvas) => {
        if (cancelled) return
        posterRef.current = canvas
        setPreview(canvas.toDataURL('image/png'))
      })
      .catch((err) => {
        console.error('App QR error:', err)
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [url, t])

  const download = () => {
    const canvas = posterRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) return
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'asartun-directory-qr.png'
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    }, 'image/png')
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard blocked - the link is also shown below
    }
  }

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${t('appShareMessage')}\n${url}`)}`
  const btn =
    'inline-flex items-center justify-center gap-2 px-4 py-3 font-semibold rounded-xl border-2 active:scale-95'

  return (
    <section className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
      <h2 className="font-semibold text-gray-900">{t('appQrTitle')}</h2>
      <p className="text-sm text-gray-600">{t('appQrHelp')}</p>

      {error && <p className="text-sm text-red-600">{t('qrError')}</p>}
      {!error && !preview && <p className="text-sm text-gray-500">{t('loading')}</p>}
      {preview && (
        <img
          src={preview}
          alt={t('appQrTitle')}
          className="w-full max-w-xs mx-auto rounded-lg border border-gray-200 bg-white"
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={download}
          disabled={!preview}
          className={`${btn} border-primary-600 bg-primary-600 text-white disabled:opacity-50`}
        >
          <span aria-hidden="true">⬇️</span>
          {t('qrDownload')}
        </button>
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
      <p className="text-xs text-gray-500 break-all text-center">{url}</p>
    </section>
  )
}

export default AppQr
