import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/format'

export default function ForgotPassword() {
  const { sendPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    const { error } = await sendPasswordReset(email.trim().toLowerCase())
    setBusy(false)
    if (error) return toast.error(errorMessage(error))
    setSent(true)
  }

  return (
    <div className="success">
      <motion.div className="auth__box" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} style={{ textAlign: 'left' }}>
        <span className="eyebrow">Account</span>
        <h1>Reset password</h1>
        {sent ? (
          <>
            <p className="muted">If an account exists for <b className="gold">{email}</b>, a reset link is on its way. Check your inbox.</p>
            <Link to="/login" className="btn btn-gold" style={{ marginTop: 26 }}>Back to sign in</Link>
          </>
        ) : (
          <>
            <p className="muted">Enter your email and we'll send you a link to choose a new password.</p>
            <form onSubmit={submit}>
              <div className="field">
                <label className="label" htmlFor="email">Email</label>
                <input id="email" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              </div>
              <button className="btn btn-gold btn-block" disabled={busy}>
                {busy && <span className="spinner spinner-sm" />} Send reset link
              </button>
              <Link to="/login" className="link" style={{ fontSize: 13 }}>Back to sign in</Link>
            </form>
          </>
        )}
      </motion.div>
    </div>
  )
}
