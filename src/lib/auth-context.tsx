'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { User, Session } from '@supabase/supabase-js'
import type { Database, UserRole } from '@/lib/supabase/types'

type Profile = Database['public']['Tables']['profiles']['Row']

interface AuthContextValue {
  user: User | null
  session: Session | null
  profile: Profile | null
  role: UserRole | null
  loading: boolean
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  session: null,
  profile: null,
  role: null,
  loading: true,
  signOut: async () => {},
  refreshProfile: async () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabase = createClient()
  const router = useRouter()
  const pathname = usePathname()
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [previewRole, setPreviewRole] = useState<UserRole | null>(null)

  async function fetchProfile(userId: string) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    setProfile(data)
  }

  async function refreshProfile() {
    if (user) await fetchProfile(user.id)
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      const activeUser = session?.user ?? null
      setUser(activeUser)

      const isDemo = activeUser?.email === 'sheikh9soha@gmail.com' || activeUser?.email === 'test@gmail.com'
      if (isDemo) {
        const match = document.cookie.match(/(?:^|; )niro_preview_role=([^;]*)/)
        if (match) {
          setPreviewRole(match[1] as UserRole)
        }
      }

      if (activeUser) {
        fetchProfile(activeUser.id).then((res) => {
          // If this user turned out to be admin, clear any stale preview cookie
          if (profile?.role === 'admin') {
            document.cookie = 'niro_preview_role=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;'
            setPreviewRole(null)
          }
        }).finally(() => setLoading(false))
      } else {
        setLoading(false)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session)
        const activeUser = session?.user ?? null
        setUser(activeUser)

        const isDemo = activeUser?.email === 'sheikh9soha@gmail.com' || activeUser?.email === 'test@gmail.com'
        if (isDemo) {
          const match = document.cookie.match(/(?:^|; )niro_preview_role=([^;]*)/)
          if (match) {
            setPreviewRole(match[1] as UserRole)
          }
        } else {
          // Clear preview cookie for non-demo users (including real admin)
          document.cookie = 'niro_preview_role=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;'
          setPreviewRole(null)
        }

        if (activeUser) {
          await fetchProfile(activeUser.id)
        } else {
          setProfile(null)
          if (pathname && !['/login', '/signup'].includes(pathname) && pathname !== '/') {
            router.push('/login')
            router.refresh()
          }
        }
        setLoading(false)
      }
    )

    return () => subscription.unsubscribe()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function signOut() {
    document.cookie = 'niro_preview_role=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;'
    await supabase.auth.signOut()
    setProfile(null)
    setUser(null)
    setSession(null)
    setPreviewRole(null)
    router.push('/login')
    router.refresh()
  }

  // Admin role is NEVER overridden by the demo preview cookie
  const realRole = profile?.role ?? null
  const activeRole = realRole === 'admin'
    ? 'admin'
    : (user?.email === 'sheikh9soha@gmail.com' || user?.email === 'test@gmail.com')
      ? (previewRole ?? realRole)
      : realRole

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        role: activeRole,
        loading,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
