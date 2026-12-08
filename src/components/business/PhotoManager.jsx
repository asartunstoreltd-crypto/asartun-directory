/**
 * Photo Manager - add and delete photos of ONE business (owner screen)
 * Location: src/components/business/PhotoManager.jsx
 *
 * Photos are made small in the browser, saved in the "business-photos"
 * bucket as <business id>/<random>.jpg, and listed in business_photos.
 * The database enforces: max 5 photos, only the owner may upload.
 */
import React, { useRef, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useLanguage } from '../../i18n'
import { compressImage } from '../../utils/image'

const BUCKET = 'business-photos'
export const MAX_PHOTOS = 5

function randomName() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

// Find the file path inside the bucket from its public link
function pathFromUrl(url) {
  const marker = `/${BUCKET}/`
  const i = url.indexOf(marker)
  return i === -1 ? null : url.slice(i + marker.length)
}

function PhotoManager({ businessId, photos, onChange }) {
  const { t } = useLanguage()
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const sorted = [...photos].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
  const slotsLeft = MAX_PHOTOS - sorted.length

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files || [])
    event.target.value = '' // lets the person pick the same file again later
    if (files.length === 0) return

    setMessage('')
    if (slotsLeft <= 0) {
      setMessage(t('photoLimit'))
      return
    }

    setBusy(true)
    let nextOrder = sorted.length ? Math.max(...sorted.map((p) => p.sort_order ?? 0)) + 1 : 0

    try {
      for (const file of files.slice(0, slotsLeft)) {
        // 1) make it small
        const blob = await compressImage(file)

        // 2) upload it
        const path = `${businessId}/${randomName()}.jpg`
        const { error: upErr } = await supabase.storage
          .from(BUCKET)
          .upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false })
        if (upErr) throw upErr

        // 3) save its link in the database
        const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
        const { error: rowErr } = await supabase.from('business_photos').insert({
          business_id: businessId,
          image_url: data.publicUrl,
          sort_order: nextOrder++,
        })
        if (rowErr) {
          await supabase.storage.from(BUCKET).remove([path]) // tidy up
          throw rowErr
        }
      }
      if (files.length > slotsLeft) setMessage(t('photoLimit'))
      await onChange()
    } catch (err) {
      console.error('Photo upload error:', err)
      if (err.message === 'NOT_AN_IMAGE') setMessage(t('photoNotImage'))
      else if (err.message === 'TOO_BIG') setMessage(t('photoTooBig'))
      else setMessage(t('photoUploadFailed'))
      await onChange() // show any photos that did upload
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (photo) => {
    if (!window.confirm(t('confirmDeletePhoto'))) return
    setBusy(true)
    setMessage('')
    try {
      const { error } = await supabase.from('business_photos').delete().eq('id', photo.id)
      if (error) throw error
      const path = pathFromUrl(photo.image_url)
      if (path) await supabase.storage.from(BUCKET).remove([path]) // best effort
      await onChange()
    } catch (err) {
      console.error('Photo delete error:', err)
      setMessage(t('errorOccurred'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="bg-white rounded-2xl border border-gray-200 p-4 space-y-4">
      <div>
        <h2 className="text-lg font-bold text-gray-900">{t('businessPhotos')}</h2>
        <p className="text-sm text-gray-500 mt-1">{t('photosHelp')}</p>
      </div>

      {sorted.length > 0 && (
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {sorted.map((photo) => (
            <li key={photo.id} className="relative rounded-xl overflow-hidden bg-gray-100 aspect-square">
              <img src={photo.image_url} alt="" className="w-full h-full object-cover" loading="lazy" />
              <button
                type="button"
                onClick={() => handleDelete(photo)}
                disabled={busy}
                aria-label={t('deletePhoto')}
                className="absolute top-2 right-2 w-10 h-10 rounded-full bg-red-600 text-white text-lg font-bold shadow disabled:opacity-50"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      {slotsLeft > 0 && (
        <div>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFiles}
            disabled={busy}
            className="sr-only"
            id="photo-input"
          />
          <label
            htmlFor="photo-input"
            className={`flex items-center justify-center gap-2 px-6 py-4 rounded-xl border-2 border-dashed border-primary-500 text-primary-700 font-semibold text-lg cursor-pointer hover:bg-primary-50 ${
              busy ? 'opacity-50 pointer-events-none' : ''
            }`}
          >
            <span aria-hidden="true">📷</span>
            {busy ? t('uploading') : `${t('uploadPhotos')} (${sorted.length}/${MAX_PHOTOS})`}
          </label>
        </div>
      )}

      {message && (
        <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">
          {message}
        </div>
      )}
    </section>
  )
}

export default PhotoManager
