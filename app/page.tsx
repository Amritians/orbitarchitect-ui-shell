"use client"

import { Sidebar, type SectionId } from "@/components/sidebar"
import { OverviewSection } from "@/components/overview-section"
import { ArchitectureSection } from "@/components/architecture-section"
import { DependenciesSection } from "@/components/dependencies-section"
import { ChatSection } from "@/components/chat-section"
import { Button } from "@/components/ui/button"
import type { AnalysisResult, ChatMessage } from "@/lib/types"
import { AlertCircle, GitBranch, Loader2, Search } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { nanoid } from "nanoid"

type Status = "empty" | "loading" | "error" | "loaded"

const LAST_ANALYSIS_KEY = "orbit:lastAnalysisId"

const SECTION_TITLES: Record<SectionId, string> = {
  overview: "Overview",
  architecture: "Architecture",
  dependencies: "Dependencies",
  chat: "AI Chat",
}

export default function Page() {
  const [activeSection, setActiveSection] = useState<SectionId>("overview")
  const [repoUrl, setRepoUrl] = useState("")
  const [status, setStatus] = useState<Status>("empty")
  const [errorMessage, setErrorMessage] = useState("")
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isChatStreaming, setIsChatStreaming] = useState(false)
  const restoredRef = useRef(false)

  // Restore the last analysis + chat history after a page refresh.
  useEffect(() => {
    if (restoredRef.current) return
    restoredRef.current = true

    const lastId =
      typeof window !== "undefined"
        ? window.localStorage.getItem(LAST_ANALYSIS_KEY)
        : null
    if (!lastId) return

    setStatus("loading")
    ;(async () => {
      try {
        const res = await fetch(`/api/analysis/${lastId}`)
        if (!res.ok) {
          window.localStorage.removeItem(LAST_ANALYSIS_KEY)
          setStatus("empty")
          return
        }
        const data = await res.json()
        setAnalysis(data.analysis as AnalysisResult)
        setMessages((data.messages ?? []) as ChatMessage[])
        setRepoUrl(`https://github.com/${data.analysis.owner}/${data.analysis.name}`)
        setStatus("loaded")
      } catch {
        setStatus("empty")
      }
    })()
  }, [])

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = repoUrl.trim()

    if (!/^https?:\/\/github\.com\/[^/]+\/[^/]+/.test(trimmed)) {
      setStatus("error")
      setErrorMessage(
        "That doesn't look like a valid GitHub repository URL. Try https://github.com/owner/repo"
      )
      return
    }

    setStatus("loading")
    setErrorMessage("")
    setMessages([])

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoUrl: trimmed }),
      })

      const data = await res.json()

      if (!res.ok) {
        setStatus("error")
        setErrorMessage(data?.error ?? "Analysis failed. Please try again.")
        return
      }

      setAnalysis(data as AnalysisResult)
      setStatus("loaded")
      setActiveSection("overview")
      if (typeof window !== "undefined") {
        window.localStorage.setItem(LAST_ANALYSIS_KEY, data.analysisId)
      }
    } catch (err: any) {
      setStatus("error")
      setErrorMessage(err?.message ?? "Network error. Please try again.")
    }
  }

  async function handleSend(content: string) {
    if (!analysis || isChatStreaming) return

    const now = Date.now()
    const userMsg: ChatMessage = {
      id: nanoid(),
      role: "user",
      content,
      createdAt: now,
    }

    // Placeholder assistant message that will be filled by the stream
    const assistantId = nanoid()
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      createdAt: now + 1,
    }

    setMessages((prev) => [...prev, userMsg, assistantMsg])
    setIsChatStreaming(true)

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          analysisId: analysis.analysisId,
          message: content,
        }),
      })

      if (!res.ok || !res.body) {
        const errData = await res.json().catch(() => ({}))
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: errData?.error ?? "Something went wrong." }
              : m
          )
        )
        return
      }

      // Parse AI SDK v6 UIMessageStream SSE format
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let accumulated = ""
      let buffer = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split("\n")
        buffer = lines.pop() ?? ""

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed.startsWith("data:")) continue
          const data = trimmed.slice(5).trim()
          if (data === "[DONE]") break
          try {
            const parsed = JSON.parse(data)
            // AI SDK v6: { type: "text-delta", delta: "..." }
            if (parsed?.type === "text-delta" && typeof parsed.delta === "string") {
              accumulated += parsed.delta
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: accumulated } : m
                )
              )
            } else if (parsed?.type === "error" && parsed.errorText) {
              // Surface server-side stream errors (e.g. AI Gateway issues)
              accumulated = parsed.errorText
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: accumulated } : m
                )
              )
            }
          } catch {
            // skip malformed SSE chunks
          }
        }
      }
    } catch (err: any) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: "Network error. Please try again." }
            : m
        )
      )
    } finally {
      setIsChatStreaming(false)
    }
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      <Sidebar active={activeSection} onSelect={setActiveSection} />

      <main className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-border px-6">
          <form
            onSubmit={handleAnalyze}
            className="flex w-full max-w-2xl items-center gap-2"
          >
            <div className="relative flex-1">
              <GitBranch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/owner/repo"
                className="h-10 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <Button type="submit" disabled={status === "loading"}>
              {status === "loading" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              Analyze Repository
            </Button>
          </form>
        </div>

        {/* Content area */}
        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {status === "empty" && (
            <div className="animate-fade-up flex h-full flex-col items-center justify-center gap-3 text-center text-muted-foreground">
              <GitBranch className="h-10 w-10" />
              <p className="text-base font-medium text-foreground">
                Paste a GitHub URL to get started
              </p>
              <p className="max-w-sm text-sm leading-relaxed">
                OrbitArchitect will analyze the repository and generate an
                architecture map, risk insights, and an AI assistant grounded
                in the codebase.
              </p>
            </div>
          )}

          {status === "loading" && (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--color-brand)]" />
              <p className="text-sm">Analyzing repository...</p>
            </div>
          )}

          {status === "error" && (
            <div className="animate-fade-up flex flex-col gap-4">
              <div
                role="alert"
                className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-foreground">
                    Analysis failed
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {errorMessage}
                  </span>
                </div>
              </div>
            </div>
          )}

          {status === "loaded" && analysis && (
            <div className="flex h-full flex-col">
              <h1 className="animate-fade-up mb-6 shrink-0 text-lg font-semibold tracking-tight text-foreground">
                {SECTION_TITLES[activeSection]}
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  {analysis.owner}/{analysis.name}
                </span>
              </h1>

              <div key={activeSection} className="animate-fade-in min-h-0 flex-1">
                {activeSection === "overview" && (
                  <OverviewSection analysis={analysis} />
                )}
                {activeSection === "architecture" && (
                  <ArchitectureSection graphJson={analysis.graphJson} />
                )}
                {activeSection === "dependencies" && (
                  <DependenciesSection analysis={analysis} />
                )}
                {activeSection === "chat" && (
                  <ChatSection
                    messages={messages}
                    onSend={handleSend}
                    isStreaming={isChatStreaming}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
