import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import CartDrawer from './CartDrawer'
import WhatsAppButton from './WhatsAppButton'
import PageLoader from './PageLoader'
import { isSupabaseConfigured } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import useOrderStatusNotifications from '../hooks/useOrderStatusNotifications'

export default function StoreLayout() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  useOrderStatusNotifications(user?.id)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  return (
    <>
      {!isSupabaseConfigured && (
        <div className="config-banner">
          Supabase is not connected — add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to your <code>.env</code> file.
        </div>
      )}
      <Navbar />
      <main>
        <Suspense fallback={<PageLoader full />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <CartDrawer />
      <WhatsAppButton />
    </>
  )
}
