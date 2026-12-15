'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Camera, CheckCircle2, ImagePlus, LockKeyhole, Mail, Star, UserRound, X, Loader2 } from 'lucide-react'
import reviewsService from '../utils/reviewsService.js'

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_PHOTO_BYTES = 10 * 1024 * 1024
const inputClass = 'w-full rounded-xl border border-[#E5D9CF] bg-[#FFFEFC] py-3.5 pl-11 pr-4 text-sm text-[#281912] outline-none transition placeholder:text-[#A19185] focus:border-[#A97750] focus:ring-4 focus:ring-[#A97750]/10'
const ratingLabels = ['Very poor', 'Poor', 'Average', 'Very good', 'Excellent']
const labelClass = 'mb-2 block text-[13px] font-semibold text-[#4C3A31]'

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
  const [hoverRating, setHoverRating] = useState(0)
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

  const activeRating = hoverRating || form.rating

  return (
    <section className="mt-7 overflow-hidden rounded-[26px] border border-[#E8DCD2] bg-[#FFFCF8] shadow-[0_12px_38px_rgba(58,33,23,0.06)]">
      <div className="relative overflow-hidden border-b border-[#E8DCD2] bg-gradient-to-br from-[#F7F0E7] via-[#FBF7F1] to-[#EFE2D5] px-5 py-6 sm:px-8 sm:py-7">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-24 h-64 w-64 rounded-full border-[32px] border-white/30" />
        <div className="relative flex items-center gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-[#C9A688]/40 bg-[#FFFCF8] text-[#8C603F] shadow-sm sm:h-14 sm:w-14">
            <Star size={25} strokeWidth={1.6} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.23em] text-[#986C49]">Your experience matters</p>
            <h4 className="mt-1 text-xl font-semibold tracking-tight text-[#3A2117] sm:text-2xl">Write a review</h4>
            <p className="mt-1.5 text-xs leading-5 text-[#786356] sm:text-sm">A little feedback goes a long way. Tell us what you loved.</p>
          </div>
        </div>
      </div>

      <form onSubmit={submitReview} className="p-5 sm:p-8">
        <fieldset disabled={submitting} className="min-w-0 space-y-6 disabled:opacity-75">
          {user?.uid && (accountName || accountEmail) && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#E7D8C8] bg-[#F8F2E9] px-3.5 py-3 text-xs leading-5 text-[#70533F]">
              <CheckCircle2 size={17} strokeWidth={1.8} className="mt-0.5 shrink-0 text-[#8C603F]" />
              <span>We've filled in your account details for you.</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor="customer-review-name" className={labelClass}>Your name</label>
              <div className="relative">
                <UserRound size={17} strokeWidth={1.7} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A0836D]" />
                <input id="customer-review-name" type="text" value={form.name} onChange={(e) => setField('name', e.target.value)} required autoComplete="name" placeholder="Enter your name" className={inputClass} />
              </div>
            </div>
            <div className="min-w-0">
              <label htmlFor="customer-review-email" className={labelClass}>Your email</label>
              <div className="relative">
                <Mail size={17} strokeWidth={1.7} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A0836D]" />
                <input id="customer-review-email" type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} required autoComplete="email" placeholder="you@example.com" className={inputClass} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E8DCD2] bg-[#F8F3ED] px-4 py-4 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:px-5">
            <div>
              <p id="customer-review-rating-label" className="text-sm font-semibold text-[#4C3A31]">How was your experience?</p>
              <p className="mt-1 text-xs text-[#8A7569]">Select your star rating</p>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 sm:mt-0">
              <div className="flex items-center gap-0.5" role="group" aria-labelledby="customer-review-rating-label" onMouseLeave={() => setHoverRating(0)}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} type="button" onClick={() => setField('rating', star)} onMouseEnter={() => setHoverRating(star)} onFocus={() => setHoverRating(star)} onBlur={() => setHoverRating(0)} className="grid h-10 w-10 place-items-center rounded-lg transition hover:scale-110 focus-visible:outline focus-visible:outline-[#A97750]" aria-label={`${star} star${star === 1 ? '' : 's'}`} aria-pressed={form.rating === star}>
                    <Star size={27} strokeWidth={1.5} aria-hidden="true" className={`transition-colors ${star <= activeRating ? 'fill-[#B77A3F] text-[#B77A3F]' : 'fill-transparent text-[#CBB8A8]'}`} />
                  </button>
                ))}
              </div>
              <span className="min-w-[76px] rounded-full bg-[#EEDFCF] px-3 py-1.5 text-center text-[11px] font-semibold text-[#805334]">{ratingLabels[activeRating - 1]}</span>
            </div>
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <label htmlFor="customer-review-comment" className="text-[13px] font-semibold text-[#4C3A31]">Your review</label>
              <span className="text-[11px] text-[#9A8B82]">Share your thoughts in your own words</span>
            </div>
            <textarea id="customer-review-comment" value={form.comment} onChange={(e) => setField('comment', e.target.value)} rows={4} required placeholder="How does your new lamp look in your space? Tell us about the quality, lighting or your favourite details..." className="block w-full resize-y rounded-2xl border border-[#E5D9CF] bg-[#FFFEFC] px-4 py-3.5 text-sm leading-6 text-[#281912] outline-none transition placeholder:text-[#A19185] focus:border-[#A97750] focus:ring-4 focus:ring-[#A97750]/10" />
          </div>

          <div>
            <div className="mb-2.5 flex items-center gap-2">
              <label htmlFor="customer-review-photo" className="text-[13px] font-semibold text-[#4C3A31]">Add a photo</label>
              <span className="rounded-full border border-[#E5D9CF] px-2.5 py-0.5 text-[10px] font-medium text-[#8A7569]">Optional</span>
            </div>
            <input id="customer-review-photo" ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} aria-describedby="customer-review-photo-help" className="sr-only" tabIndex={-1} />
            {photo ? (
              <div className="flex flex-col gap-4 rounded-2xl border border-[#E5D9CF] bg-[#F8F3ED] p-3.5 sm:flex-row sm:items-center sm:p-4">
                {preview && <img src={preview} alt="Selected review photo preview" className="h-28 w-28 shrink-0 rounded-xl border border-[#E5D9CF] bg-white object-contain" />}
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#70533F]"><CheckCircle2 size={15} /> Photo ready to upload</p>
                  <p className="mt-1.5 truncate text-sm font-medium text-[#3A2117]" title={photo.name}>{photo.name}</p>
                  <p className="mt-1 text-xs text-[#8A7569]">{(photo.size / (1024 * 1024)).toFixed(2)} MB</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={() => fileInput.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8C2AE] bg-white px-3 py-2 text-xs font-semibold text-[#6B4228] transition hover:bg-[#F4E9DC]"><Camera size={14} /> Change photo</button>
                    <button type="button" onClick={clearPhoto} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#8A5140] transition hover:bg-[#F1E3DB]"><X size={15} /> Remove</button>
                  </div>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => fileInput.current?.click()} aria-describedby="customer-review-photo-help" className="group flex w-full flex-col items-center gap-3 rounded-2xl border border-dashed border-[#CDB39C] bg-[#FAF6F0] px-5 py-6 text-center transition hover:border-[#A97750] hover:bg-[#F5EBDF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#A97750] sm:flex-row sm:px-5 sm:text-left">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[#E8DCD2] bg-white text-[#A06F49] shadow-sm transition group-hover:scale-105"><ImagePlus size={24} strokeWidth={1.5} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-[#4C3A31]">Show us your Lamp &amp; Glow moment</span>
                  <span className="mt-1 block text-xs leading-5 text-[#8A7569]">Add a picture of your product in your home.</span>
                </span>
                <span className="rounded-full border border-[#D8C2AE] bg-[#FFFEFC] px-4 py-2 text-xs font-semibold text-[#6B4228]">Choose photo</span>
              </button>
            )}
            <p id="customer-review-photo-help" className="mt-2.5 text-[11px] leading-5 text-[#8A7569]">JPG, PNG or WebP · Max 10 MB. If you skip this step, we'll display the product image with your approved review.</p>
            {photoError && (
              <div role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-5 text-red-800">
                <p>{photoError}</p>
                <button type="button" onClick={clearPhoto} className="mt-1 font-semibold underline underline-offset-2">Continue without a photo</button>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4 border-t border-[#E8DCD2] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex max-w-xs items-start gap-2 text-[11px] leading-5 text-[#8A7569]">
              <LockKeyhole size={15} strokeWidth={1.7} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>Your email is not displayed on the review card. Reviews are checked before publication.</span>
            </div>
            <button type="submit" disabled={submitting || Boolean(photoError) || !form.name.trim() || !form.email.trim() || !form.comment.trim()} className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-3 rounded-full bg-[#3A2117] px-7 py-3 text-sm font-semibold text-white shadow-[0_5px_15px_rgba(58,33,23,0.15)] transition hover:-translate-y-0.5 hover:bg-[#563525] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A97750] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none">
              {submitting ? <><Loader2 size={17} className="animate-spin" aria-hidden="true" /> Submitting review...</> : <>Submit review <ArrowRight size={17} strokeWidth={1.8} aria-hidden="true" /></>}
            </button>
          </div>
        </fieldset>
      </form>
    </section>
  )
}
