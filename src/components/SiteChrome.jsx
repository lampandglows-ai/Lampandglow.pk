'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import AnnouncementBar from './AnnouncementBar'
import Header from './Header'
import Footer from './Footer'
import WebsitePopup from './WebsitePopup'
import RecentPurchasePopup from './RecentPurchasePopup'
import ProgressLoader from './ProgressLoader'
import { useAppState } from '@/context/AppStateContext'
import CartAddedToast from './CartAddedToast'
import { slugify } from '../utils/slugify.js'
import { MARKETING_CONSENT_KEY, readMarketingConsent, setMarketingConsent, syncMarketingPreference, isMarketingRoute, pauseMetaPixel, trackPageView, trackMetaEvent, commerceParams, productParams } from '../utils/metaPixel.js'
export default function SiteChrome({ children }) {
  const pathname = usePathname()
  const app = useAppState()
  const isAdminRoute = pathname.startsWith('/admin')
  const isHomeHero = pathname === '/'
  const marketingRoute = isMarketingRoute(pathname)
  const [marketing, setMarketing] = useState(undefined)

  useEffect(() => {
    setMarketing(readMarketingConsent() ?? 'default')
    const syncPreference = (event) => {
      if (event.key === MARKETING_CONSENT_KEY || event.key === null) {
        setMarketing(syncMarketingPreference(event.newValue) ?? 'default')
      }
    }
    window.addEventListener('storage', syncPreference)
    return () => window.removeEventListener('storage', syncPreference)
  }, [])

  const chooseMarketing = (choice) => {
    setMarketing(setMarketingConsent(choice))
  }

  const marketingEnabled = marketing !== undefined && marketing !== 'no'

  useEffect(() => {
    if (marketingEnabled && marketingRoute) trackPageView()
    else pauseMetaPixel()
  }, [pathname, marketingEnabled, marketingRoute])

  const currentProduct = pathname.startsWith('/products/')
    ? app.products.find((product) => '/products/' + slugify(product.name) === pathname)
    : null

  useEffect(() => {
    if (!marketingEnabled || !currentProduct) return
    trackMetaEvent('ViewContent', productParams(currentProduct), { key: 'view:' + currentProduct.id })
  }, [pathname, marketingEnabled, currentProduct])

  useEffect(() => {
    if (!marketingEnabled || pathname !== '/checkout' || !app.cart.length) return
    trackMetaEvent('InitiateCheckout', commerceParams(app.cart, app.cartTotal), { key: 'checkout' })
  }, [pathname, marketingEnabled, app.cart, app.cartTotal])

  useEffect(() => {
    if (isAdminRoute) return

    const scrollToTop = () => {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: 'auto',
      })
    }

    // Run once immediately after route render.
    scrollToTop()

    // Run once more on the next frame so browser/Next scroll
    // restoration cannot leave the new page at the old position.
    const frame = window.requestAnimationFrame(scrollToTop)

    return () => {
      window.cancelAnimationFrame(frame)
    }
  }, [pathname, isAdminRoute])



  if (isAdminRoute) {
    return (
      <>
        {app.loading && <ProgressLoader progress={app.loadingProgress} />}
        {children}
      </>
    )
  }

  return (
    <div className={
      app.theme === 'dark'
        ? 'min-h-screen bg-[#1F1F1F] text-stone-100 flex flex-col'
        : isHomeHero
          ? 'min-h-screen hero-gradient-bg text-[#222222] flex flex-col'
          : 'min-h-screen bg-[#FAFAF8] text-[#222222] flex flex-col'
    }>
      {app.loading && <ProgressLoader progress={app.loadingProgress} />}
      <AnnouncementBar />
      <Header
        ref={app.headerRef}
        activeSection={app.activeSection}
        cartItemsCount={app.cartItemsCount}
        categories={app.dynamicCategories}
        handleNavigate={app.handleNavigate}
        mobileNavOpen={app.mobileNavOpen}
        navigateToWishlist={app.navigateToWishlist}
        products={app.products}
        searchQuery={app.searchQuery}
        setMobileNavOpen={app.setMobileNavOpen}
        setSearchQuery={app.setSearchQuery}
        theme={app.theme}
        toggleTheme={app.toggleTheme}
        transparentOverlay={isHomeHero}
        wishlistItemsCount={app.wishlist.length}
      />
      {app.cartNotification && (
        <CartAddedToast
          key={
            app.cartNotification.key
          }
          notification={
            app.cartNotification
          }
          onClose={
            app.dismissCartNotification
          }
          theme={app.theme}
          headerHeight={
            app.headerHeight
          }
        />
      )}
      <main className="flex-1" style={{ paddingTop: `${app.headerHeight}px` }}>
        {children}
      </main>
      <WebsitePopup />
      <RecentPurchasePopup products={app.products} />
      <Footer theme={app.theme} />
      {marketing !== undefined && (
        <div className=" hidden bg-[#FAFAF8] px-4 py-3 text-center text-xs leading-5 text-[#5C483B]">
          <p>We use Meta advertising cookies to measure shopping activity and improve ads. Shopping works either way.</p>
          <button
            type="button"
            onClick={() => chooseMarketing(marketingEnabled ? 'no' : 'yes')}
            className="mt-1 font-semibold text-[#6B4228] underline underline-offset-2"
          >
            {marketingEnabled ? 'Turn off Meta marketing cookies' : 'Turn on Meta marketing cookies'}
          </button>
        </div>
      )}
    </div>
  )
}
