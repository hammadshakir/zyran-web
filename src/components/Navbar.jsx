import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { LayoutDashboard, LogOut, Menu, Package, ShoppingBag, User, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop' },
  { to: '/shop?gender=Men', label: 'For Him' },
  { to: '/shop?gender=Women', label: 'For Her' },
]

export default function Navbar() {
  const { user, isAdmin, signOut } = useAuth()
  const { count, openCart } = useCart()
  const location = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const userRef = useRef(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
    setUserOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    const onClick = (e) => userRef.current && !userRef.current.contains(e.target) && setUserOpen(false)
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const isActive = (link) => {
    const [path, query] = link.to.split('?')
    if (link.end) return location.pathname === path
    if (query) return location.pathname === path && location.search === `?${query}`
    return location.pathname.startsWith(path) && !location.search.includes('gender=')
  }

  return (
    <>
      <header className={`nav ${scrolled ? 'nav--scrolled' : ''}`}>
        <div className="container nav__inner">
          <nav className="nav__links" aria-label="Main">
            {LINKS.map((l) => (
              <Link key={l.to} to={l.to} className={`nav__link ${isActive(l) ? 'active' : ''}`}>
                {l.label}
              </Link>
            ))}
          </nav>
          <button className="icon-btn nav__burger" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>

          <Link to="/" className="brand" aria-label="Zyran Fragrances home">
            <span className="brand__mark">ZYRAN</span>
            <span className="brand__sub">Fragrances</span>
          </Link>

          <div className="nav__actions">
            {isAdmin && (
              <Link to="/admin" className="icon-btn" title="Admin panel" aria-label="Admin panel">
                <LayoutDashboard size={19} />
              </Link>
            )}

            {user ? (
              <div style={{ position: 'relative' }} ref={userRef}>
                <button className="icon-btn" onClick={() => setUserOpen((v) => !v)} aria-label="Account menu">
                  <User size={19} />
                </button>
                <AnimatePresence>
                  {userOpen && (
                    <motion.div
                      className="dropdown"
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div className="dropdown__head">{user.email}</div>
                      <Link to="/account/orders"><Package size={16} /> My orders</Link>
                      {isAdmin && <Link to="/admin"><LayoutDashboard size={16} /> Admin panel</Link>}
                      <button onClick={signOut}><LogOut size={16} /> Sign out</button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link to="/login" className="icon-btn" aria-label="Sign in">
                <User size={19} />
              </Link>
            )}

            <button className="icon-btn" onClick={openCart} aria-label={`Open bag (${count} items)`}>
              <ShoppingBag size={19} />
              {count > 0 && <span className="cart-count">{count}</span>}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button className="icon-btn close" onClick={() => setMenuOpen(false)} aria-label="Close menu">
              <X size={22} />
            </button>
            {LINKS.map((l, i) => (
              <motion.div key={l.to} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i + 0.1 }}>
                <NavLink to={l.to}>{l.label}</NavLink>
              </motion.div>
            ))}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }} style={{ marginTop: 30, display: 'grid', gap: 12 }}>
              {user ? (
                <>
                  <Link to="/account/orders" className="btn btn-ghost">My orders</Link>
                  {isAdmin && <Link to="/admin" className="btn btn-ghost">Admin panel</Link>}
                  <button className="btn btn-ghost" onClick={signOut}>Sign out</button>
                </>
              ) : (
                <Link to="/login" className="btn btn-gold">Sign in</Link>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
