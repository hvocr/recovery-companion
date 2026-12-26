import { useEffect, useState } from 'react'
import type { User } from 'firebase/auth'
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth, firebaseConfigured } from '../lib/firebase'

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!auth) {
      setLoading(false)
      return
    }
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u)
      setLoading(false)
    })
    return () => unsub()
  }, [])

  async function signIn(email: string, password: string) {
    if (!auth) throw new Error('Firebase is not configured. Add keys to .env.local.')
    await signInWithEmailAndPassword(auth, email, password)
  }

  async function signUp(email: string, password: string) {
    if (!auth) throw new Error('Firebase is not configured. Add keys to .env.local.')
    await createUserWithEmailAndPassword(auth, email, password)
  }

  async function signOutUser() {
    if (auth) await signOut(auth)
  }

  return { user, loading, signIn, signUp, signOut: signOutUser, firebaseConfigured }
}
