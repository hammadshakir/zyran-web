import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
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

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      userIdRef.current = data.session?.user?.id ?? null
      setSession(data.session)
      await loadProfile(data.session?.user)
      if (active) setLoading(false)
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
      loading,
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
  }, [session, profile, loading, loadProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
