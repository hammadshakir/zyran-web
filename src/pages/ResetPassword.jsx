import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import PageLoader from '../components/PageLoader'
import { errorMessage } from '../lib/format'

export default function ResetPassword() {
  const { user, loading, updatePassword } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)

  if (loading) return <PageLoader full />

  const submit = async (e) => {
    e.preventDefault()
    if (password.length < 8) return toast.error('Password must be at least 8 characters')
    if (password !== confirm) return toast.error('Passwords do not match')
    setBusy(true)
    const { error } = await updatePassword(password)
    setBusy(false)
    if (error) return toast.error(errorMessage(error))
    toast.success('Password updated')
    navigate('/', { replace: true })
  }

  return (
    <div className="success">
      <motion.div className="auth__box" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} style={{ textAlign: 'left' }}>
        <span className="eyebrow">Account</span>
        <h1>New password</h1>
        {!user ? (
          <>
            <p className="muted">This reset link is invalid or has expired. Please request a new one.</p>
            <Link to="/forgot-password" className="btn btn-gold" style={{ marginTop: 26 }}>Request new link</Link>
          </>
        ) : (
          <form onSubmit={submit}>
            <div className="field">
              <label className="label" htmlFor="pw">New password</label>
              <input id="pw" className="input" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
            </div>
            <div className="field">
              <label className="label" htmlFor="pw2">Confirm password</label>
              <input id="pw2" className="input" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
            </div>
            <button className="btn btn-gold btn-block" disabled={busy}>
              {busy && <span className="spinner spinner-sm" />} Update password
            </button>
          </form>
        )}
      </motion.div>
    </div>
  )
}
