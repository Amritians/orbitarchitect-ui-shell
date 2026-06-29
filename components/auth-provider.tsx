"use client"

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"

export type DevUser = {
  name: string
  email: string
  avatarColor: string
}

type AuthContextValue = {
  user: DevUser | null
  ready: boolean
  signIn: () => DevUser
  signOut: () => void
}

const STORAGE_KEY = "orbit:dev-user"

// Mock developer identity used for the demo sign-in.
const DEMO_USER: DevUser = {
  name: "Dev Explorer",
  email: "dev@orbitarchitect.app",
  avatarColor: "oklch(0.62 0.19 256)",
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DevUser | null>(null)
  const [ready, setReady] = useState(false)

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) setUser(JSON.parse(raw) as DevUser)
    } catch {
      // ignore malformed storage
    }
    setReady(true)
  }, [])

  function signIn(): DevUser {
    setUser(DEMO_USER)
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEMO_USER))
    } catch {
      // ignore storage failures
    }
    return DEMO_USER
  }

  function signOut() {
    setUser(null)
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
  }

  return (
    <AuthContext.Provider value={{ user, ready, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider")
  return ctx
}
