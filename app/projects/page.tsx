"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import type { ProjectSummary } from "@/lib/types"
import {
  Network,
  GitBranch,
  Plus,
  LogOut,
  ArrowRight,
  Loader2,
  FolderGit2,
} from "lucide-react"

function timeAgo(ts: number): string {
  const diff = Date.now() - ts
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

export default function ProjectsPage() {
  const router = useRouter()
  const { user, ready, signOut } = useAuth()
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [repoUrl, setRepoUrl] = useState("")
  const [formError, setFormError] = useState("")

  // Route guard: bounce to landing if not signed in
  useEffect(() => {
    if (ready && !user) router.replace("/")
  }, [ready, user, router])

  // Load past projects
  useEffect(() => {
    if (!ready || !user) return
    ;(async () => {
      try {
        const res = await fetch("/api/projects")
        const data = await res.json()
        if (res.ok) setProjects((data.projects ?? []) as ProjectSummary[])
      } catch {
        // ignore – show empty state
      } finally {
        setLoading(false)
      }
    })()
  }, [ready, user])

  function handleAddRepo(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = repoUrl.trim()
    if (!/^https?:\/\/github\.com\/[^/]+\/[^/]+/.test(trimmed)) {
      setFormError("Enter a valid GitHub repo URL, e.g. https://github.com/owner/repo")
      return
    }
    router.push(`/dashboard?repo=${encodeURIComponent(trimmed)}`)
  }

  if (!ready || !user) {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-border px-6 py-4">
        <div className="flex items-center gap-2">
          <Network className="h-5 w-5 text-brand" />
          <span className="text-sm font-semibold tracking-tight">
            OrbitArchitect
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold text-brand-foreground"
              style={{ background: user.avatarColor }}
              aria-hidden="true"
            >
              {user.name.charAt(0)}
            </span>
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {user.name}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              signOut()
              router.replace("/")
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-10">
        {/* Add repo */}
        <div className="animate-fade-up">
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Analyze a new repository or revisit a previous one.
          </p>

          <form
            onSubmit={handleAddRepo}
            className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <GitBranch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={repoUrl}
                onChange={(e) => {
                  setRepoUrl(e.target.value)
                  setFormError("")
                }}
                placeholder="https://github.com/owner/repo"
                className="h-11 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand px-5 text-sm font-medium text-brand-foreground transition-all hover:-translate-y-0.5 hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Analyze
            </button>
          </form>
          {formError && (
            <p className="mt-2 text-xs text-destructive">{formError}</p>
          )}
        </div>

        {/* Project list */}
        <div className="mt-10">
          <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-muted-foreground">
            Recent
          </h2>

          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading projects...
            </div>
          ) : projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-16 text-center text-muted-foreground">
              <FolderGit2 className="h-8 w-8" />
              <p className="text-sm font-medium text-foreground">
                No projects yet
              </p>
              <p className="max-w-sm text-sm">
                Paste a GitHub URL above to run your first analysis.
              </p>
            </div>
          ) : (
            <div className="stagger grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((p) => (
                <button
                  key={p.analysisId}
                  type="button"
                  onClick={() => router.push(`/dashboard?id=${p.analysisId}`)}
                  className="group flex flex-col gap-3 rounded-xl border border-border bg-card p-5 text-left transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-secondary">
                      <FolderGit2 className="h-4 w-4 text-brand" />
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                  </div>
                  <div>
                    <h3 className="truncate text-sm font-semibold">
                      {p.owner}/{p.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {timeAgo(p.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {p.techStack.slice(0, 3).map((t) => (
                      <span
                        key={t}
                        className="rounded-full border border-border bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
