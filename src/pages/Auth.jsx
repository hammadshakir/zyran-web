import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Eye, EyeOff, MailCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import BottleArt from '../components/BottleArt'
import { ADMIN_EMAIL } from '../lib/config'
import { errorMessage } from '../lib/format'

export default function Auth({ mode }) {
  const isLogin = mode === 'login'
  const { user, signIn, signUp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ full_name: '', email: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  const [sentTo, setSentTo] = useState(null)

  const from = location.state?.from
  const fromPath = from ? `${from.pathname}${from.search || ''}` : null

  useEffect(() => {
    if (!user) return
    const isAdminEmail = user.email?.toLowerCase() === ADMIN_EMAIL
    navigate(fromPath || (isAdminEmail ? '/admin' : '/'), { replace: true })
  }, [user, fromPath, navigate])

  useEffect(() => {
    setSentTo(null)
  }, [mode])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    const email = form.email.trim().toLowerCase()

    if (!isLogin && form.password.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }

    setBusy(true)
    if (isLogin) {
      const { error } = await signIn(email, form.password)
      setBusy(false)
      if (error) {
        toast.error(error.message === 'Email not confirmed' ? 'Please confirm your email first — check your inbox.' : errorMessage(error))
        return
      }
      toast.success('Welcome back')
    } else {
      const { data, error } = await signUp(email, form.password, form.full_name.trim())
      setBusy(false)
      if (error) {
        toast.error(errorMessage(error))
        return
      }
      if (!data.session) setSentTo(email) // email confirmation is enabled
      else toast.success('Account created')
    }
  }

  return (
    <div className="auth">
      <div className="auth__art">
        <div className="orb orb-3" style={{ left: '30%', top: '30%' }} />
        <BottleArt color="#8a5a2f" label="IZAURA" />
        <p className="auth__quote">“A fragrance is the most intimate thing you can wear.”</p>
      </div>

      <div className="auth__form">
        <motion.div className="auth__box" key={mode} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
          {sentTo ? (
            <div className="center">
              <div className="success__icon"><MailCheck size={38} /></div>
              <h1>Check your inbox</h1>
              <p className="muted">
                We sent a confirmation link to <b className="gold">{sentTo}</b>. Open it to activate your account, then sign in.
              </p>
              <Link to="/login" className="btn btn-gold" style={{ marginTop: 28 }}>Go to sign in</Link>
            </div>
          ) : (
            <>
              <span className="eyebrow">{isLogin ? 'Welcome back' : 'Join Izaura'}</span>
              <h1>{isLogin ? 'Sign in' : 'Create account'}</h1>
              <p className="muted">
                {isLogin ? 'New here? ' : 'Already have an account? '}
                <Link className="link" to={isLogin ? '/signup' : '/login'} state={location.state}>
                  {isLogin ? 'Create an account' : 'Sign in'}
                </Link>
              </p>

              <form onSubmit={submit}>
                {!isLogin && (
                  <div className="field">
                    <label className="label" htmlFor="full_name">Full name</label>
                    <input id="full_name" className="input" required maxLength={120} value={form.full_name} onChange={set('full_name')} autoComplete="name" />
                  </div>
                )}
                <div className="field">
                  <label className="label" htmlFor="email">Email</label>
                  <input id="email" className="input" type="email" required value={form.email} onChange={set('email')} autoComplete="email" />
                </div>
                <div className="field">
                  <label className="label" htmlFor="password">Password</label>
                  <div className="pw-wrap">
                    <input
                      id="password"
                      className="input"
                      type={showPw ? 'text' : 'password'}
                      required
                      minLength={isLogin ? undefined : 8}
                      value={form.password}
                      onChange={set('password')}
                      autoComplete={isLogin ? 'current-password' : 'new-password'}
                    />
                    <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? 'Hide password' : 'Show password'}>
                      {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {!isLogin && <span className="hint">At least 8 characters</span>}
                </div>
                {isLogin && (
                  <Link to="/forgot-password" className="link" style={{ fontSize: 13, justifySelf: 'end' }}>Forgot password?</Link>
                )}
                <button className="btn btn-gold btn-block" disabled={busy}>
                  {busy && <span className="spinner spinner-sm" />}
                  {isLogin ? 'Sign in' : 'Create account'}
                </button>
              </form>
            </>
          )}
        </motion.div>
      </div>
    </div>
  )
}
