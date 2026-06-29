"use client"

import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  Network,
  ShieldAlert,
  MessageSquare,
  Orbit,
} from "lucide-react"

export type SectionId = "overview" | "architecture" | "dependencies" | "chat"

const NAV_ITEMS: { id: SectionId; label: string; icon: typeof Orbit }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "architecture", label: "Architecture", icon: Network },
  { id: "dependencies", label: "Dependencies", icon: ShieldAlert },
  { id: "chat", label: "AI Chat", icon: MessageSquare },
]

export function Sidebar({
  active,
  onSelect,
}: {
  active: SectionId
  onSelect: (id: SectionId) => void
}) {
  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-border bg-sidebar">
      <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-brand">
          <Orbit className="h-5 w-5 text-brand-foreground" />
        </div>
        <span className="text-base font-semibold tracking-tight text-foreground">
          OrbitArchitect
        </span>
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = active === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={cn(
                "group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:translate-x-0.5 hover:bg-accent/60 hover:text-foreground",
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <span
                className={cn(
                  "absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-brand transition-all duration-200",
                  isActive ? "opacity-100" : "opacity-0",
                )}
              />
              <Icon
                className={cn(
                  "h-4 w-4 transition-colors",
                  isActive ? "text-brand" : "group-hover:text-foreground",
                )}
              />
              {item.label}
            </button>
          )
        })}
      </nav>

      <div className="border-t border-border p-4">
        <p className="text-xs leading-relaxed text-muted-foreground">
          v1.0 — backed by DynamoDB
        </p>
      </div>
    </aside>
  )
}
