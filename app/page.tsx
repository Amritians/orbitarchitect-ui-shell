"use client"

import { Sidebar, type SectionId } from "@/components/sidebar"
import { OverviewSection } from "@/components/overview-section"
import { ArchitectureSection } from "@/components/architecture-section"
import { DependenciesSection } from "@/components/dependencies-section"
import { ChatSection } from "@/components/chat-section"
import { Button } from "@/components/ui/button"
import {
  MOCK_ANALYSIS,
  MOCK_CHAT,
  type AnalysisResult,
  type ChatMessage,
} from "@/lib/mock-data"
import { AlertCircle, GitBranch, Loader2, Search } from "lucide-react"
import { useState } from "react"

type Status = "empty" | "loading" | "error" | "loaded"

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

  function handleAnalyze(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = repoUrl.trim()

    if (!/^https?:\/\/github\.com\/[^/]+\/[^/]+/.test(trimmed)) {
      setStatus("error")
      setErrorMessage(
        "That doesn't look like a valid GitHub repository URL. Try https://github.com/owner/repo.",
      )
      return
    }

    setStatus("loading")
    setErrorMessage("")

    // Mock async analysis
    window.setTimeout(() => {
      setAnalysis(MOCK_ANALYSIS)
      setMessages(MOCK_CHAT)
      setStatus("loaded")
      setActiveSection("overview")
    }, 1800)
  }

  function handleSend(content: string) {
    const now = Date.now()
    setMessages((prev) => [
      ...prev,
      { id: `u-${now}`, role: "user", content },
      {
        id: `a-${now}`,
        role: "assistant",
        content:
          "Based on the analyzed structure, this part of the codebase is wired through the core server runtime. (This is a placeholder response — the live assistant is grounded in the repository analysis.)",
      },
    ])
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
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-muted-foreground">
              <GitBranch className="h-10 w-10" />
              <p className="text-base font-medium text-foreground">
                Paste a GitHub URL to get started
              </p>
              <p className="max-w-sm text-sm leading-relaxed">
                OrbitArchitect will analyze the repository and generate an
                architecture map, risk insights, and an AI assistant.
              </p>
            </div>
          )}

          {status === "loading" && (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-brand" />
              <p className="text-sm">Analyzing repository...</p>
            </div>
          )}

          {status === "error" && (
            <div className="flex flex-col gap-4">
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
              <h1 className="mb-6 shrink-0 text-lg font-semibold tracking-tight text-foreground">
                {SECTION_TITLES[activeSection]}
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  {analysis.owner}/{analysis.name}
                </span>
              </h1>

              <div className="min-h-0 flex-1">
                {activeSection === "overview" && (
                  <OverviewSection analysis={analysis} />
                )}
                {activeSection === "architecture" && <ArchitectureSection />}
                {activeSection === "dependencies" && (
                  <DependenciesSection analysis={analysis} />
                )}
                {activeSection === "chat" && (
                  <ChatSection messages={messages} onSend={handleSend} />
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
