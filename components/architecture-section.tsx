import { Network } from "lucide-react"

export function ArchitectureSection() {
  return (
    <div className="flex h-full flex-col">
      <div
        id="architecture-graph"
        className="relative flex h-full w-full flex-1 items-center justify-center overflow-hidden rounded-lg border border-border bg-card"
      >
        {/* React Flow will be mounted here. Placeholder shown until then. */}
        <div className="pointer-events-none flex flex-col items-center gap-3 text-center text-muted-foreground">
          <Network className="h-8 w-8" />
          <p className="text-sm">Architecture graph canvas</p>
          <p className="max-w-xs text-xs leading-relaxed">
            This container is reserved for the React Flow graph render.
          </p>
        </div>
      </div>
    </div>
  )
}
