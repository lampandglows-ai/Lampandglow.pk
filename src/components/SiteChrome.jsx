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
import { readMarketingConsent, setMarketingConsent, isMarketingRoute, pauseMetaPixel, trackPageView, trackMetaEvent, commerceParams, productParams } from '../utils/metaPixel.js'
export default function SiteChrome({ children }) {
  const pathname = usePathname()
  const app = useAppState()
  const isAdminRoute = pathname.startsWith('/admin')
  const isHomeHero = pathname === '/'
  const marketingRoute = isMarketingRoute(pathname)
  const [marketing, setMarketing] = useState(undefined)
  const [editingMarketing, setEditingMarketing] = useState(false)

  useEffect(() => {
    setMarketing(readMarketingConsent())
  }, [])

  const chooseMarketing = (choice) => {
    setMarketing(setMarketingConsent(choice))
    setEditingMarketing(false)
  }

  useEffect(() => {
    if (marketing === 'yes' && marketingRoute) trackPageView()
    else pauseMetaPixel()
  }, [pathname, marketing, marketingRoute])

  const currentProduct = pathname.startsWith('/products/')
    ? app.products.find((product) => '/products/' + slugify(product.name) === pathname)
    : null

  useEffect(() => {
    if (marketing !== 'yes' || !currentProduct) return
    trackMetaEvent('ViewContent', productParams(currentProduct), { key: 'view:' + currentProduct.id })
  }, [pathname, marketing, currentProduct])

  useEffect(() => {
    if (marketing !== 'yes' || pathname !== '/checkout' || !app.cart.length) return
    trackMetaEvent('InitiateCheckout', commerceParams(app.cart, app.cartTotal), { key: 'checkout' })
  }, [pathname, marketing, app.cart, app.cartTotal])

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
      {marketingRoute && marketing !== undefined && (
        <div className="bg-[#FAFAF8] px-4 py-2 text-center">
          <button type="button" onClick={() => setEditingMarketing(true)} className="text-xs text-[#6B4228] underline underline-offset-2">
            Marketing cookie preferences
          </button>
        </div>
      )}
      {marketingRoute && (marketing === null || editingMarketing) && (
        <aside aria-label="Marketing cookie preferences" className="fixed bottom-4 left-4 right-4 z-[100] max-w-md rounded-xl border border-[#E5D8CF] bg-[#FFFCF8] p-4 text-[#3A2117] shadow-lg sm:right-auto">
          <p className="text-sm font-semibold">Marketing cookies</p>
          <p className="mt-1 text-xs leading-5">Allow Meta advertising cookies to measure shopping activity and improve ads. Shopping works either way.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="rounded-lg border border-[#A9917D] px-3 py-2 text-xs font-semibold" onClick={() => chooseMarketing('no')}>Decline</button>
            <button type="button" className="rounded-lg bg-[#3A2117] px-3 py-2 text-xs font-semibold text-white" onClick={() => chooseMarketing('yes')}>Allow marketing</button>
          </div>
        </aside>
      )}
    </div>
  )
}
