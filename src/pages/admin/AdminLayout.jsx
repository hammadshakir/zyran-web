import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ExternalLink, LayoutDashboard, LogOut, Menu, Package, ShoppingCart } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import PageLoader from '../../components/PageLoader'

const LINKS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/products', label: 'Products', icon: Package },
]

export default function AdminLayout() {
  const { user, signOut } = useAuth()
  const location = useLocation()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setOpen(false)
    window.scrollTo(0, 0)
  }, [location.pathname])

  useEffect(() => {
    document.title = 'Admin — Zyran Fragrances'
    return () => {
      document.title = 'Zyran Fragrances — Luxury Perfumes'
    }
  }, [])

  return (
    <div className="admin">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Link to="/admin" className="brand">
          <span className="brand__mark">ZYRAN</span>
          <span className="brand__sub">Admin</span>
        </Link>
        {LINKS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
            <Icon size={18} /> {label}
          </NavLink>
        ))}
        <div className="sidebar__foot">
          <div className="sidebar__user">{user?.email}</div>
          <Link to="/" className="side-link"><ExternalLink size={18} /> View store</Link>
          <button className="side-link" onClick={signOut}><LogOut size={18} /> Sign out</button>
        </div>
      </aside>

      <AnimatePresence>
        {open && <motion.div className="overlay" onClick={() => setOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />}
      </AnimatePresence>

      <div className="admin__main">
        <div className="admin__top">
          <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
          <span className="brand__mark" style={{ fontSize: 20 }}>ZYRAN</span>
          <Link to="/" className="icon-btn" aria-label="View store"><ExternalLink size={18} /></Link>
        </div>
        <div className="admin__content">
          <Suspense fallback={<PageLoader />}>
            <motion.div key={location.pathname} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
              <Outlet />
            </motion.div>
          </Suspense>
        </div>
      </div>
    </div>
  )
}
