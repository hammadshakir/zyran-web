import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { authLink, isRecoveryLink } from '../lib/authLink'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

// Opened from an email link? Sign the visitor in with its one-time token.
// Runs once per page load (outside React, so StrictMode can't use the token twice).
const openEmailLink = async () => {
  if (!authLink.tokenHash) return { failed: authLink.failed }
  try {
    const { error } = await supabase.auth.verifyOtp({ token_hash: authLink.tokenHash, type: authLink.type || 'email' })
    return { failed: Boolean(error) }
  } catch {
    return { failed: true }
  }
}
const emailLink = openEmailLink()

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [openingLink, setOpeningLink] = useState(Boolean(authLink.tokenHash))
  const navigate = useNavigate()
  const navigateRef = useRef(navigate)
  navigateRef.current = navigate
  const userIdRef = useRef(undefined)

  const loadProfile = useCallback(async (user) => {
    if (!user) {
      setProfile(null)
      return
    }
    const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle()
    setProfile(data || null)
  }, [])

  useEffect(() => {
    let active = true

    emailLink.then(async ({ failed }) => {
      const { data } = await supabase.auth.getSession()
      if (!active) return
      if (failed) {
        toast.error('This link is invalid or has expired. Please request a new one.', { id: 'email-link', duration: 6000 })
        navigateRef.current(isRecoveryLink ? '/forgot-password' : '/login', { replace: true })
      } else if (isRecoveryLink && window.location.pathname !== '/reset-password') {
        // Supabase falls back to the home page when the redirect URL isn't allowed.
        navigateRef.current('/reset-password', { replace: true })
      }
      userIdRef.current = data.session?.user?.id ?? null
      setSession(data.session)
      await loadProfile(data.session?.user)
      if (active) {
        setLoading(false)
        setOpeningLink(false)
      }
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      const nextId = nextSession?.user?.id ?? null
      // Only reload the profile when the signed-in user actually changes
      // (token refreshes fire this too and must not flash a loader).
      if (nextId === userIdRef.current) return
      userIdRef.current = nextId
      // Don't await Supabase calls inside this callback (can deadlock) — defer it.
      setLoading(true)
      setTimeout(async () => {
        await loadProfile(nextSession?.user)
        if (active) setLoading(false)
      }, 0)
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [loadProfile])

  const value = useMemo(() => {
    const user = session?.user ?? null
    return {
      session,
      user,
      profile,
      loading: loading || openingLink,
      isAdmin: profile?.role === 'admin',
      refreshProfile: () => loadProfile(user),
      signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
      signUp: (email, password, fullName) =>
        supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName }, emailRedirectTo: `${window.location.origin}/login` },
        }),
      signOut: () => supabase.auth.signOut(),
      sendPasswordReset: (email) =>
        supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` }),
      updatePassword: (password) => supabase.auth.updateUser({ password }),
    }
  }, [session, profile, loading, openingLink, loadProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
