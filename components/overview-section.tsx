import type { AnalysisResult } from "@/lib/types"
import { FileText } from "lucide-react"

export function OverviewSection({ analysis }: { analysis: AnalysisResult }) {
  return (
    <div className="stagger mx-auto flex max-w-3xl flex-col gap-6">
      <div className="rounded-lg border border-border bg-card p-6 transition-colors hover:border-brand/40">
        <div className="mb-3 flex items-center gap-2 text-muted-foreground">
          <FileText className="h-4 w-4" />
          <h2 className="text-sm font-medium uppercase tracking-wide">
            Summary
          </h2>
        </div>
        <p className="text-pretty text-sm leading-relaxed text-foreground">
          {analysis.summary}
        </p>
      </div>

      <div className="rounded-lg border border-border bg-card p-6 transition-colors hover:border-brand/40">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Tech Stack
        </h2>
        <div className="flex flex-wrap gap-2">
          {analysis.techStack.map((tech) => (
            <span
              key={tech}
              className="rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground transition-all hover:-translate-y-0.5 hover:border-brand/50 hover:text-foreground"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
