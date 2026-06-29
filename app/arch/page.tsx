"use client"

import { useCallback, useMemo } from "react"
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  type Node,
  type Edge,
  Position,
} from "@xyflow/react"
import dagre from "@dagrejs/dagre"
import "@xyflow/react/dist/style.css"
import Link from "next/link"
import { ArrowLeft, GitBranch } from "lucide-react"

// ── Node kinds ────────────────────────────────────────────────────────────────

type Kind =
  | "browser"
  | "page"
  | "route"
  | "lib"
  | "external"
  | "db"
  | "component"
  | "group-label"

const KIND_STYLE: Record<
  Kind,
  { bg: string; border: string; text: string; dot: string; label: string }
> = {
  browser:   { bg: "#1e293b", border: "#6366f1", text: "#e2e8f0", dot: "#6366f1",  label: "Client" },
  page:      { bg: "#1e293b", border: "#3b82f6", text: "#e2e8f0", dot: "#3b82f6",  label: "Page" },
  route:     { bg: "#1e293b", border: "#06b6d4", text: "#e2e8f0", dot: "#06b6d4",  label: "Route" },
  lib:       { bg: "#1e293b", border: "#8b5cf6", text: "#e2e8f0", dot: "#8b5cf6",  label: "Lib" },
  external:  { bg: "#1e293b", border: "#f59e0b", text: "#e2e8f0", dot: "#f59e0b",  label: "External" },
  db:        { bg: "#1e293b", border: "#10b981", text: "#e2e8f0", dot: "#10b981",  label: "Database" },
  component: { bg: "#1e293b", border: "#ec4899", text: "#e2e8f0", dot: "#ec4899",  label: "Component" },
  "group-label": { bg: "transparent", border: "transparent", text: "#64748b", dot: "transparent", label: "" },
}

// ── Custom node renderer ──────────────────────────────────────────────────────

function SystemNode({ data }: { data: { label: string; sub?: string; kind: Kind } }) {
  const style = KIND_STYLE[data.kind]
  if (data.kind === "group-label") {
    return (
      <div className="pointer-events-none select-none text-xs font-semibold uppercase tracking-widest"
        style={{ color: style.text }}>
        {data.label}
      </div>
    )
  }
  return (
    <div
      className="flex min-w-[148px] items-center gap-2.5 rounded-lg border px-3 py-2 text-sm shadow-lg backdrop-blur-sm"
      style={{
        background: style.bg,
        borderColor: style.border,
        color: style.text,
        boxShadow: `0 0 0 1px ${style.border}22, 0 4px 16px #0008`,
      }}
    >
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ background: style.dot, boxShadow: `0 0 6px ${style.dot}` }}
      />
      <span className="flex flex-col leading-tight">
        <span className="font-medium">{data.label}</span>
        {data.sub && (
          <span className="text-[10px]" style={{ color: "#94a3b8" }}>
            {data.sub}
          </span>
        )}
      </span>
    </div>
  )
}

const nodeTypes = { system: SystemNode }

// ── Graph data ────────────────────────────────────────────────────────────────
//
// Every node and edge derived from the actual codebase:
//   app/page.tsx · app/projects/page.tsx · app/dashboard/page.tsx
//   app/api/analyze/route.ts · app/api/chat/route.ts
//   app/api/analysis/[id]/route.ts · app/api/projects/route.ts
//   lib/github.ts · lib/db.ts
//   components/particle-field.tsx · components/architecture-section.tsx
//   components/auth-provider.tsx · components/chat-section.tsx
//   components/overview-section.tsx · components/dependencies-section.tsx
//   components/sidebar.tsx
//   External: GitHub REST API · Groq llama-3.3-70b · Amazon DynamoDB

const RAW_NODES: Omit<Node, "position">[] = [
  // Browser / Client entry points
  { id: "browser",       type: "system", data: { label: "Browser", sub: "User agent", kind: "browser" } },

  // Pages
  { id: "page-landing",  type: "system", data: { label: "/ Landing",       sub: "app/page.tsx",            kind: "page" } },
  { id: "page-projects", type: "system", data: { label: "/projects",        sub: "app/projects/page.tsx",   kind: "page" } },
  { id: "page-dash",     type: "system", data: { label: "/dashboard",       sub: "app/dashboard/page.tsx",  kind: "page" } },

  // Components
  { id: "c-particle",    type: "system", data: { label: "ParticleField",    sub: "Canvas animation",        kind: "component" } },
  { id: "c-auth",        type: "system", data: { label: "AuthProvider",     sub: "localStorage session",    kind: "component" } },
  { id: "c-sidebar",     type: "system", data: { label: "Sidebar",          sub: "Tab navigation",          kind: "component" } },
  { id: "c-overview",    type: "system", data: { label: "OverviewSection",  sub: "Summary + tech stack",    kind: "component" } },
  { id: "c-arch",        type: "system", data: { label: "ArchitectureSection", sub: "React Flow + Dagre",   kind: "component" } },
  { id: "c-deps",        type: "system", data: { label: "DependenciesSection", sub: "Risk flags",           kind: "component" } },
  { id: "c-chat",        type: "system", data: { label: "ChatSection",      sub: "Streaming UI",            kind: "component" } },

  // API Routes
  { id: "r-analyze",     type: "system", data: { label: "POST /api/analyze",      sub: "URL → full analysis",       kind: "route" } },
  { id: "r-chat",        type: "system", data: { label: "POST /api/chat",          sub: "Streaming AI reply",        kind: "route" } },
  { id: "r-analysis-id", type: "system", data: { label: "GET /api/analysis/[id]", sub: "Restore session",           kind: "route" } },
  { id: "r-projects",    type: "system", data: { label: "GET /api/projects",       sub: "List past analyses",        kind: "route" } },

  // Libs
  { id: "lib-github",    type: "system", data: { label: "lib/github.ts",    sub: "Fetch + extract + buildGraph", kind: "lib" } },
  { id: "lib-db",        type: "system", data: { label: "lib/db.ts",        sub: "DynamoDB client + queries",    kind: "lib" } },

  // External services
  { id: "ext-github",    type: "system", data: { label: "GitHub REST API",  sub: "api.github.com v3",       kind: "external" } },
  { id: "ext-groq",      type: "system", data: { label: "Groq API",         sub: "llama-3.3-70b-versatile", kind: "external" } },

  // Database
  { id: "db-dynamo",     type: "system", data: { label: "Amazon DynamoDB",  sub: "Single-table · PK+SK",    kind: "db" } },
]

const RAW_EDGES: Omit<Edge, "id">[] = [
  // Browser → pages
  { source: "browser",       target: "page-landing",    label: "GET /" },
  { source: "browser",       target: "page-projects",   label: "GET /projects" },
  { source: "browser",       target: "page-dash",       label: "GET /dashboard" },

  // Auth flows through all pages
  { source: "c-auth",        target: "page-landing",    label: "session guard" },
  { source: "c-auth",        target: "page-projects",   label: "session guard" },
  { source: "c-auth",        target: "page-dash",       label: "session guard" },

  // Landing page → particle bg
  { source: "page-landing",  target: "c-particle",      label: "renders" },

  // Projects page → analyze route
  { source: "page-projects", target: "r-analyze",       label: "POST repo URL" },
  { source: "page-projects", target: "r-projects",      label: "GET on mount" },

  // Dashboard → sections
  { source: "page-dash",     target: "c-sidebar",       label: "renders" },
  { source: "page-dash",     target: "c-overview",      label: "tab: Overview" },
  { source: "page-dash",     target: "c-arch",          label: "tab: Architecture" },
  { source: "page-dash",     target: "c-deps",          label: "tab: Dependencies" },
  { source: "page-dash",     target: "c-chat",          label: "tab: Chat" },
  { source: "page-dash",     target: "r-analyze",       label: "?repo= auto-analyze" },
  { source: "page-dash",     target: "r-analysis-id",   label: "?id= restore" },

  // Chat component → chat route
  { source: "c-chat",        target: "r-chat",          label: "POST message" },

  // Analyze route → libs + services
  { source: "r-analyze",     target: "lib-github",      label: "analyzeRepo()" },
  { source: "r-analyze",     target: "ext-groq",        label: "generateText()" },
  { source: "r-analyze",     target: "lib-db",          label: "saveAnalysis()" },

  // Chat route → db + groq
  { source: "r-chat",        target: "lib-db",          label: "getAnalysisById() saveChatMessage()" },
  { source: "r-chat",        target: "ext-groq",        label: "streamText()" },

  // Restore route
  { source: "r-analysis-id", target: "lib-db",          label: "getAnalysisById() getChatMessages()" },

  // Projects list route
  { source: "r-projects",    target: "lib-db",          label: "listAnalyses()" },

  // lib/github → GitHub API
  { source: "lib-github",    target: "ext-github",      label: "REST: meta, tree, langs, pkg" },

  // lib/db → DynamoDB
  { source: "lib-db",        target: "db-dynamo",       label: "PutItem / GetItem / Query" },
]

// ── Dagre layout ──────────────────────────────────────────────────────────────

const NODE_W = 180
const NODE_H = 52

function applyLayout(nodes: Omit<Node, "position">[], edges: Omit<Edge, "id">[]): Node[] {
  const g = new dagre.graphlib.Graph()
  g.setDefaultEdgeLabel(() => ({}))
  g.setGraph({ rankdir: "LR", nodesep: 32, ranksep: 110, marginx: 24, marginy: 24 })

  nodes.forEach((n) => g.setNode(n.id, { width: NODE_W, height: NODE_H }))
  edges.forEach((e, i) => g.setEdge(e.source, e.target, {}, `e${i}`))
  dagre.layout(g)

  return nodes.map((n) => {
    const pos = g.node(n.id)
    return { ...n, position: { x: pos.x - NODE_W / 2, y: pos.y - NODE_H / 2 } } as Node
  })
}

function buildEdges(raw: Omit<Edge, "id">[]): Edge[] {
  return raw.map((e, i) => ({
    ...e,
    id: `e-${i}`,
    type: "smoothstep",
    animated: false,
    labelStyle: { fill: "#94a3b8", fontSize: 9 },
    labelBgStyle: { fill: "#0f172a", fillOpacity: 0.85 },
    labelBgPadding: [4, 2] as [number, number],
    style: { stroke: "#334155", strokeWidth: 1.5 },
  }))
}

// ── FitView on mount ──────────────────────────────────────────────────────────

function FitOnMount() {
  const { fitView } = useReactFlow()
  const fit = useCallback(() => { fitView({ padding: 0.1, duration: 600 }) }, [fitView])
  // Run after paint
  if (typeof window !== "undefined") {
    setTimeout(fit, 80)
  }
  return null
}

// ── Legend ────────────────────────────────────────────────────────────────────

const LEGEND_ITEMS: { kind: Kind; label: string }[] = [
  { kind: "browser",   label: "Client" },
  { kind: "page",      label: "Page / Route" },
  { kind: "component", label: "Component" },
  { kind: "route",     label: "API Route" },
  { kind: "lib",       label: "Library" },
  { kind: "external",  label: "External Service" },
  { kind: "db",        label: "Database" },
]

// ── Main page ─────────────────────────────────────────────────────────────────

export default function ArchPage() {
  const nodes = useMemo(() => applyLayout(RAW_NODES, RAW_EDGES), [])
  const edges = useMemo(() => buildEdges(RAW_EDGES), [])

  return (
    <div className="flex h-screen flex-col bg-[#0a0f1e]">
      {/* Header */}
      <header className="flex shrink-0 items-center justify-between border-b border-white/8 bg-[#0d1424]/90 px-5 py-3 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
          <span className="h-4 w-px bg-white/10" />
          <GitBranch className="h-4 w-4 text-brand" />
          <span className="text-sm font-semibold text-slate-100">
            OrbitArchitect — System Architecture
          </span>
          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-400">
            {RAW_NODES.length} nodes · {RAW_EDGES.length} edges
          </span>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3">
          {LEGEND_ITEMS.map(({ kind, label }) => (
            <div key={kind} className="flex items-center gap-1.5">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{
                  background: KIND_STYLE[kind].dot,
                  boxShadow: `0 0 5px ${KIND_STYLE[kind].dot}`,
                }}
              />
              <span className="text-[10px] text-slate-500">{label}</span>
            </div>
          ))}
        </div>
      </header>

      {/* Canvas */}
      <div className="min-h-0 flex-1">
        <ReactFlowProvider>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.1 }}
            minZoom={0.2}
            maxZoom={2}
            proOptions={{ hideAttribution: true }}
            className="bg-[#0a0f1e]"
          >
            <FitOnMount />
            <Background
              variant={BackgroundVariant.Dots}
              gap={24}
              size={1}
              color="#1e293b"
            />
            <Controls
              className="!border-white/10 !bg-[#0d1424]"
              showInteractive={false}
            />
            <MiniMap
              nodeColor={(n) => {
                const kind = (n.data as { kind: Kind }).kind
                return KIND_STYLE[kind]?.dot ?? "#334155"
              }}
              maskColor="rgba(10,15,30,0.85)"
              style={{
                background: "#0d1424",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 8,
              }}
            />
          </ReactFlow>
        </ReactFlowProvider>
      </div>
    </div>
  )
}
