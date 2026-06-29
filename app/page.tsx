"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ParticleField } from "@/components/particle-field"
import { useAuth } from "@/components/auth-provider"
import { Network, GitBranch, MessageSquareText, ShieldAlert } from "lucide-react"

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z"
      />
    </svg>
  )
}

const FEATURES = [
  {
    icon: Network,
    title: "Architecture Maps",
    text: "Interactive graphs of how a repository fits together.",
  },
  {
    icon: ShieldAlert,
    title: "Risk Insights",
    text: "Surface dependency and structural risks automatically.",
  },
  {
    icon: MessageSquareText,
    title: "Grounded AI Chat",
    text: "Ask questions answered from the actual codebase.",
  },
]

export default function LandingPage() {
  const router = useRouter()
  const { user, ready, signIn } = useAuth()
  const [signingIn, setSigningIn] = useState(false)

  // If already signed in, skip the landing page
  useEffect(() => {
    if (ready && user) router.replace("/projects")
  }, [ready, user, router])

  function handleSignIn() {
    setSigningIn(true)
    signIn()
    router.push("/projects")
  }

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-background text-foreground">
      {/* Animated background */}
      <div className="absolute inset-0">
        <ParticleField />
        {/* Radial vignette to keep text legible */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,var(--color-background)_85%)]" />
      </div>

      {/* Top bar */}
      <header className="relative z-10 flex items-center gap-2 px-6 py-5">
        <Network className="h-5 w-5 text-brand" />
        <span className="text-sm font-semibold tracking-tight">
          OrbitArchitect
        </span>
      </header>

      {/* Hero */}
      <section className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="animate-fade-up flex flex-col items-center">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
            <GitBranch className="h-3.5 w-3.5 text-brand" />
            Understand any codebase in orbit
          </span>

          <h1 className="max-w-3xl text-balance text-4xl font-semibold tracking-tight sm:text-5xl md:text-6xl">
            Map, analyze, and converse with any GitHub repository
          </h1>

          <p className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            OrbitArchitect ingests a repository and generates an interactive
            architecture map, dependency risk analysis, and an AI assistant
            grounded in the real source.
          </p>

          {/* Sign in */}
          <button
            type="button"
            onClick={handleSignIn}
            disabled={signingIn}
            className="mt-9 inline-flex items-center gap-3 rounded-full border border-border bg-card px-6 py-3 text-sm font-medium text-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-md disabled:opacity-60"
          >
            <GoogleIcon />
            {signingIn ? "Signing in..." : "Sign in with Google"}
          </button>
          <p className="mt-3 text-xs text-muted-foreground">
            Demo mode — no real Google account required.
          </p>
        </div>

        {/* Feature row */}
        <div className="stagger mt-16 grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon
            return (
              <div
                key={f.title}
                className="rounded-xl border border-border bg-card/70 p-5 text-left backdrop-blur transition-colors hover:border-brand/40"
              >
                <Icon className="h-5 w-5 text-brand" />
                <h3 className="mt-3 text-sm font-semibold">{f.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {f.text}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      <footer className="relative z-10 px-6 py-6 text-center text-xs text-muted-foreground">
        Built for exploring software architecture.
      </footer>
    </main>
  )
}
