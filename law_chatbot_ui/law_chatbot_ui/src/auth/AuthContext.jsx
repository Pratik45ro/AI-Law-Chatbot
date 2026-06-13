import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { createUser, ensureSocialUser, getCurrentUserId, getUserById, setCurrentUserId, verifyUser, deleteUserById, deleteAllUserData } from '../utils/db'
import { auth as fbAuth, provider as googleProvider, signInWithPopup, firebaseEnabled } from '../lib/firebase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const id = getCurrentUserId()
    if (id) {
      const u = getUserById(id)
      setUser(u ? { id: u.id, email: u.email } : null)
    }
    setLoading(false)
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    async login(email, password) {
      const verified = await verifyUser({ email, password })
      if (!verified) throw new Error('Invalid email or password')
      setCurrentUserId(verified.id)
      setUser(verified)
      return verified
    },
    async register(email, password) {
      const created = await createUser({ email, password })
      setCurrentUserId(created.id)
      setUser(created)
      return created
    },
    async loginWithGoogle() {
      if (!firebaseEnabled) throw new Error('Google sign-in is not configured')
      const res = await signInWithPopup(fbAuth, googleProvider)
      const credUser = res.user
      const mapped = ensureSocialUser({
        email: credUser.email,
        provider: 'google',
        providerUid: credUser.uid,
        name: credUser.displayName,
      })
      setCurrentUserId(mapped.id)
      setUser({ id: mapped.id, email: mapped.email })
      return mapped
    },
    logout() {
      setCurrentUserId(null)
      setUser(null)
    },
    async deleteAccount() {
      if (!user?.id) return
      // Remove user and their scoped data, then logout
      deleteAllUserData(user.id)
      deleteUserById(user.id)
      setCurrentUserId(null)
      setUser(null)
    }
  }), [user, loading])

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}


