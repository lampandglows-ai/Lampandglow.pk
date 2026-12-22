// Browser-only Meta Pixel. No customer identity, form fields or payment details.
export const META_PIXEL_ID = '1050622851422066'
export const MARKETING_CONSENT_KEY = 'lg-meta-marketing-consent'
let consent = null
let initialized = false
let granted = false
let lastPath = null
const onceKeys = new Set()
const purchaseKeys = new Set()

export function readMarketingConsent() {
  if (typeof window === 'undefined') return null
  if (consent !== null) return consent
  try {
    const saved = window.localStorage.getItem(MARKETING_CONSENT_KEY)
    consent = saved === 'yes' || saved === 'no' ? saved : null
  } catch {}
  return consent
}

// Synchronize opt-outs from another open storefront tab without writing storage.
export function syncMarketingPreference(value) {
  consent = value === 'yes' || value === 'no' ? value : null
  if (consent === 'no') pauseMetaPixel()
  return consent
}

export function setMarketingConsent(value) {
  consent = value === 'yes' ? 'yes' : 'no'
  try { window.localStorage.setItem(MARKETING_CONSENT_KEY, consent) } catch {}
  if (consent === 'no') pauseMetaPixel()
  return consent
}

export function isMarketingRoute(pathname) {
  return pathname === '/' || /^\/(products|collections|blogs|blog|reels|reviews|cart|checkout|about|contact|wishlist)(\/|$)/.test(pathname || '')
}

export function pauseMetaPixel() {
  try {
    if (initialized && granted && typeof window.fbq === 'function') {
      window.fbq('consent', 'revoke')
    }
  } catch {}
  granted = false
  lastPath = null
  onceKeys.clear()
}

function ensurePixel() {
  // Pakistan storefront: marketing is enabled by default, unless a visitor opts out.
  // The stored value records only an explicit visitor choice, not assumed consent.
  if (typeof window === 'undefined' || readMarketingConsent() === 'no' ||
      !isMarketingRoute(window.location.pathname)) return false
  if (!initialized) {
    if (!window.fbq) {
      const fbq = function () {
        if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments)
        else fbq.queue.push(arguments)
      }
      window.fbq = fbq
      if (!window._fbq) window._fbq = fbq
      fbq.push = fbq
      fbq.loaded = true
      fbq.version = '2.0'
      fbq.queue = []
      // Explicit pageviews below handle Next.js client navigation.
      fbq.disablePushState = true
      const script = document.createElement('script')
      script.async = true
      script.src = 'https://connect.facebook.net/en_US/fbevents.js'
      document.head.appendChild(script)
    }
    window.fbq('set', 'autoConfig', false, META_PIXEL_ID)
    window.fbq('init', META_PIXEL_ID)
    initialized = true
    granted = true
  } else if (!granted) {
    window.fbq('consent', 'grant')
    granted = true
  }
  return true
}

export function trackPageView() {
  try {
    if (!ensurePixel()) return false
    const path = window.location.pathname
    if (lastPath !== path) {
      lastPath = path
      onceKeys.clear()
      window.fbq('trackSingle', META_PIXEL_ID, 'PageView')
    }
    return true
  } catch { return false }
}

export function trackMetaEvent(name, params = {}, options = {}) {
  try {
    if (!trackPageView()) return false
    const keys = name === 'Purchase' ? purchaseKeys : onceKeys
    if (options.key && keys.has(options.key)) return false
    if (options.eventId) {
      window.fbq('trackSingle', META_PIXEL_ID, name, params, { eventID: options.eventId })
    } else {
      window.fbq('trackSingle', META_PIXEL_ID, name, params)
    }
    if (options.key) keys.add(options.key)
    return true
  } catch { return false }
}

// Use actual product IDs, not variant/cart IDs, for catalog matching.
export function commerceParams(items, total) {
  const contents = (Array.isArray(items) ? items : []).flatMap(item => {
    const id = item?.productId ?? item?.product?.id
    const quantity = Number(item?.quantity ?? 1)
    const price = Number(item?.unitPrice ?? item?.product?.price)
    if (id == null || !Number.isFinite(quantity) || quantity <= 0 ||
        !Number.isFinite(price) || price < 0) return []
    return [{ id: String(id), quantity, item_price: price }]
  })
  const subtotal = contents.reduce((sum, item) => sum + item.quantity * item.item_price, 0)
  const amount = total == null ? subtotal : Number(total)
  return {
    content_type: 'product',
    content_ids: [...new Set(contents.map(item => item.id))],
    contents,
    num_items: contents.reduce((sum, item) => sum + item.quantity, 0),
    value: Number.isFinite(amount) && amount >= 0 ? amount : subtotal,
    currency: 'PKR',
  }
}

export function productParams(product, unitPrice) {
  return commerceParams([{ product, quantity: 1, unitPrice }])
}
