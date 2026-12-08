/**
 * Make photos small before uploading (saves our people's data and money).
 * Location: src/utils/image.js
 *
 * A 4 MB phone photo becomes about 150-300 KB.
 */

const MAX_ORIGINAL_BYTES = 15 * 1024 * 1024 // refuse files bigger than 15 MB

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('NOT_AN_IMAGE'))
    }
    img.src = url
  })
}

/**
 * Returns a JPEG Blob, at most maxSize pixels wide or tall.
 * Throws Error('NOT_AN_IMAGE') or Error('TOO_BIG') for bad files.
 */
export async function compressImage(file, maxSize = 1280, quality = 0.8) {
  if (!file || !file.type.startsWith('image/')) throw new Error('NOT_AN_IMAGE')
  if (file.size > MAX_ORIGINAL_BYTES) throw new Error('TOO_BIG')

  const img = await loadImage(file)
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
  const width = Math.round(img.width * scale)
  const height = Math.round(img.height * scale)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff' // transparent PNGs get a white background
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(img, 0, 0, width, height)

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
  if (!blob) throw new Error('NOT_AN_IMAGE')
  return blob
}
