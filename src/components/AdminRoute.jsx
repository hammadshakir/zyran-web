import { Link, Navigate, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import PageLoader from './PageLoader'

/**
 * UI guard only — the real protection is Row Level Security in Supabase,
 * so even a tampered browser cannot read or change admin data.
 */
export default function AdminRoute({ children }) {
  const { user, isAdmin, loading, signOut } = useAuth()
  const location = useLocation()

  if (loading) return <PageLoader full />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />

  if (!isAdmin) {
    return (
      <div className="success">
        <div>
          <div className="success__icon">
            <ShieldAlert size={38} />
          </div>
          <h1 style={{ fontSize: 52 }}>Admins only</h1>
          <p className="muted" style={{ margin: '14px auto 30px', maxWidth: 420 }}>
            You are signed in as {user.email}. The admin panel is only available to the store administrator account.
          </p>
          <div className="hero__cta" style={{ justifyContent: 'center' }}>
            <Link to="/" className="btn btn-gold">Back to store</Link>
            <button className="btn btn-ghost" onClick={signOut}>Switch account</button>
          </div>
        </div>
      </div>
    )
  }

  return children
}
