'use client'

import { useEffect, useRef, useState } from 'react'
import reviewsService from '../utils/reviewsService.js'

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_PHOTO_BYTES = 10 * 1024 * 1024
const inputClass = 'w-full rounded-2xl border border-[#3A2117]/15 bg-[#FFFEFC] px-4 py-3 text-sm text-[#281912] outline-none focus:border-[#6B4228]'
const labelClass = 'mb-2 block text-xs font-semibold text-[#4C3A31]'

export default function CustomerReviewForm({ productId, user, handleSubmitReview }) {
  const accountName = user?.uid
    ? (user.displayName || [user.firstName, user.lastName].filter(Boolean).join(' ') || '')
    : ''
  const accountEmail = user?.uid ? (user.email || '') : ''
  const [form, setForm] = useState({ name: accountName, email: accountEmail, rating: 5, comment: '' })
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const fileInput = useRef(null)
  const uploadedPhoto = useRef('')
  const submittingRef = useRef(false)

  // Authentication/profile data can arrive after the page first renders.
  useEffect(() => {
    setForm((prev) => ({ ...prev, name: accountName, email: accountEmail }))
  }, [user?.uid, accountName, accountEmail])

  useEffect(() => {
    if (!photo) {
      setPreview('')
      return
    }
    const url = URL.createObjectURL(photo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }))

  const clearPhoto = () => {
    setPhoto(null)
    setPhotoError('')
    uploadedPhoto.current = ''
    if (fileInput.current) fileInput.current.value = ''
  }

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setPhoto(null)
    uploadedPhoto.current = ''
    setPhotoError('')
    if (!PHOTO_TYPES.includes(file.type) || file.size === 0 || file.size > MAX_PHOTO_BYTES) {
      event.target.value = ''
      setPhotoError('Please choose a valid JPG, PNG or WebP image up to 10 MB.')
      return
    }
    setPhoto(file)
  }

  const submitReview = async (event) => {
    event.preventDefault()
    if (submittingRef.current || photoError) return
    const name = form.name.trim()
    const email = form.email.trim()
    const comment = form.comment.trim()
    if (!name || !email || !comment || !productId) {
      window.alert('Please complete all review fields.')
      return
    }
    submittingRef.current = true
    setSubmitting(true)
    try {
      // The existing service uploads to the already allowed XCDN 'reviews' folder.
      // Retain the URL if the Firestore submission fails, so retrying does not re-upload.
      if (photo && !uploadedPhoto.current) {
        uploadedPhoto.current = await reviewsService.uploadReviewImage(photo)
      }
      const success = await handleSubmitReview({
        productId,
        name,
        email,
        rating: Number(form.rating) || 5,
        comment,
        createdAt: new Date().toISOString(),
        isActive: false,
        ...(user?.uid ? { userId: user.uid } : {}),
        // The existing homepage and admin dashboard already prioritize productImage.
        ...(photo && uploadedPhoto.current ? { productImage: uploadedPhoto.current } : {}),
      })
      if (success) {
        setForm({ name: accountName, email: accountEmail, rating: 5, comment: '' })
        clearPhoto()
      }
    } catch (error) {
      console.error('Review submission or photo upload failed:', error)
      window.alert('Unable to submit your review. Please try again or remove the photo.')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <div className="mt-7 rounded-2xl border border-[#3A2117]/10 bg-[#F7F4EF] p-5 sm:p-6">
      <div className="mb-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8A654D]">Your Experience</p>
        <h4 className="mt-1 text-lg font-semibold text-[#281912]">Write a Review</h4>
      </div>
      <form onSubmit={submitReview}>
        <fieldset disabled={submitting} className="min-w-0 space-y-5">
          <div>
            <label htmlFor="customer-review-name" className={labelClass}>Your Name</label>
            <input id="customer-review-name" type="text" value={form.name} onChange={(e) => setField('name', e.target.value)} required autoComplete="name" placeholder="Enter your name" className={inputClass} />
          </div>
          <div>
            <label htmlFor="customer-review-email" className={labelClass}>Your Email</label>
            <input id="customer-review-email" type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} required autoComplete="email" placeholder="you@example.com" className={inputClass} />
          </div>
          <div>
            <p className={labelClass}>Your Rating</p>
            <div className="flex items-center gap-1" role="group" aria-label="Your rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button key={star} type="button" onClick={() => setField('rating', star)} className="rounded-md p-0.5 transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-[#6B4228]" aria-label={`${star} star${star === 1 ? '' : 's'}`} aria-pressed={form.rating === star}>
                  <svg viewBox="0 0 24 24" className={`h-7 w-7 transition-colors ${star <= form.rating ? 'fill-current text-[#6B4228]' : 'fill-transparent text-[#3A2117]/20'}`} stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <path d="M12 17.27l-5.18 3.04 1.4-5.81-4.52-3.92 5.95-.5L12 4.5l2.35 5.58 5.95.5-4.52 3.92 1.4 5.81L12 17.27z" />
                  </svg>
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="customer-review-comment" className={labelClass}>Your Review</label>
            <textarea id="customer-review-comment" value={form.comment} onChange={(e) => setField('comment', e.target.value)} rows={4} required placeholder="Share your experience with this product..." className={`${inputClass} resize-none leading-6 placeholder:text-[#9A8B82] focus:ring-4 focus:ring-[#6B4228]/[0.07]`} />
          </div>
          <div>
            <label htmlFor="customer-review-photo" className={labelClass}>Add a Photo (Optional)</label>
            <input id="customer-review-photo" ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} aria-describedby="customer-review-photo-help" className="block w-full rounded-2xl border border-[#3A2117]/15 bg-[#FFFEFC] p-3 text-sm text-[#281912] file:mr-3 file:rounded-full file:border-0 file:bg-[#3A2117] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white" />
            <p id="customer-review-photo-help" className="mt-2 text-xs leading-5 text-[#8A7569]">JPG, PNG or WebP, up to 10 MB. Your photo will appear with your review after approval. Without a photo, the product image will be shown.</p>
            {preview && <img src={preview} alt="Selected review photo preview" className="mt-3 h-28 w-28 rounded-xl border border-[#3A2117]/15 bg-white object-contain" />}
            {(photo || photoError) && (
              <button type="button" onClick={clearPhoto} className="mt-2 text-xs font-semibold text-[#6B4228] underline underline-offset-2">{photo ? 'Remove photo' : 'Continue without a photo'}</button>
            )}
            {photoError && <p role="alert" className="mt-2 text-xs text-red-700">{photoError}</p>}
          </div>
          <button type="submit" disabled={submitting || Boolean(photoError) || !form.name.trim() || !form.email.trim() || !form.comment.trim()} className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#3A2117] px-7 py-2.5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#4A2B1F] hover:shadow-[0_10px_24px_rgba(58,33,23,0.18)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:shadow-none">
            {submitting ? 'Submitting Review...' : 'Submit Review'}
          </button>
        </fieldset>
      </form>
    </div>
  )
}
