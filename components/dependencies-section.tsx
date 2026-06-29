import type { AnalysisResult } from "@/lib/types"
import { cn } from "@/lib/utils"
import { AlertTriangle } from "lucide-react"

const SEVERITY_STYLES: Record<string, string> = {
  high: "text-destructive",
  medium: "text-warning",
  low: "text-muted-foreground",
}

const SEVERITY_LABELS: Record<string, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
}

export function DependenciesSection({
  analysis,
}: {
  analysis: AnalysisResult
}) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-3">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Risk Flags
        </h2>
        <span className="text-xs text-muted-foreground">
          {analysis.riskFlags.length} issues found
        </span>
      </div>

      <ul className="stagger flex flex-col gap-2">
        {analysis.riskFlags.map((flag) => (
          <li
            key={flag.id}
            className="flex items-start gap-3 rounded-lg border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-sm"
          >
            <AlertTriangle
              className={cn("mt-0.5 h-4 w-4 shrink-0", SEVERITY_STYLES[flag.severity])}
            />
            <div className="flex flex-1 flex-col gap-1">
              <span className="text-sm leading-relaxed text-foreground">
                {flag.text}
              </span>
              <span
                className={cn(
                  "text-xs font-medium",
                  SEVERITY_STYLES[flag.severity],
                )}
              >
                {SEVERITY_LABELS[flag.severity]} severity
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
