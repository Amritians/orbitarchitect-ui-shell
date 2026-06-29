"use client"

import { useMemo } from "react"
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Handle,
  Position,
  type Node,
  type Edge,
  type NodeProps,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import dagre from "@dagrejs/dagre"
import { Network, FolderTree, FileCode, Boxes } from "lucide-react"
import type { GraphData } from "@/lib/types"

const NODE_W = 168
const NODE_H = 42

// Left-to-right tree layout via dagre. Computed client-side so the graph
// always looks well-spaced regardless of the positions stored at analyze time.
function layout(
  nodes: Node[],
  edges: Edge[]
): Node[] {
  const g = new dagre.graphlib.Graph()
  g.setDefaultEdgeLabel(() => ({}))
  g.setGraph({ rankdir: "TB", nodesep: 14, ranksep: 150, marginx: 16, marginy: 16 })

  nodes.forEach((n) => g.setNode(n.id, { width: NODE_W, height: NODE_H }))
  edges.forEach((e) => g.setEdge(e.source, e.target))
  dagre.layout(g)

  return nodes.map((n) => {
    const { x, y } = g.node(n.id)
    return { ...n, position: { x: x - NODE_W / 2, y: y - NODE_H / 2 } }
  })
}

type OrbitNodeData = {
  label: string
  kind: "root" | "dir" | "file"
}

const KIND_META: Record<
  OrbitNodeData["kind"],
  { icon: typeof Boxes; accent: string; bg: string; text: string }
> = {
  root: {
    icon: Boxes,
    accent: "var(--color-brand)",
    bg: "var(--color-brand)",
    text: "var(--color-brand-foreground)",
  },
  dir: {
    icon: FolderTree,
    accent: "var(--color-brand)",
    bg: "var(--color-card)",
    text: "var(--color-foreground)",
  },
  file: {
    icon: FileCode,
    accent: "var(--color-warning)",
    bg: "var(--color-muted)",
    text: "var(--color-foreground)",
  },
}

// Custom node: icon chip + label, accent bar, connection handles.
function OrbitNode({ data }: NodeProps) {
  const d = data as OrbitNodeData
  const meta = KIND_META[d.kind] ?? KIND_META.dir
  const Icon = meta.icon
  const isRoot = d.kind === "root"

  return (
    <div
      className="group flex items-center gap-2.5 rounded-lg border px-3 py-2 shadow-sm transition-all duration-150 hover:scale-[1.03] hover:shadow-md"
      style={{
        background: meta.bg,
        color: meta.text,
        borderColor: isRoot ? meta.accent : "var(--color-border)",
        width: NODE_W,
        boxShadow: isRoot
          ? "0 0 0 1px color-mix(in oklch, var(--color-brand) 40%, transparent)"
          : undefined,
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={{ background: meta.accent, width: 7, height: 7, border: "none" }}
      />
      <span
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
        style={{
          background: isRoot
            ? "color-mix(in oklch, var(--color-brand-foreground) 18%, transparent)"
            : "color-mix(in oklch, " + meta.accent + " 14%, transparent)",
          color: isRoot ? meta.text : meta.accent,
        }}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span
        className="truncate text-[13px]"
        style={{ fontWeight: isRoot ? 600 : 500 }}
        title={d.label}
      >
        {d.label}
      </span>
      <Handle
        type="source"
        position={Position.Bottom}
        style={{ background: meta.accent, width: 7, height: 7, border: "none" }}
      />
    </div>
  )
}

const nodeTypes = { orbit: OrbitNode }

function toFlow(graph: GraphData): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = graph.nodes.map((n) => ({
    id: n.id,
    position: n.position,
    type: "orbit",
    data: { label: n.data.label, kind: n.data.kind },
  }))

  const edges: Edge[] = graph.edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    type: "smoothstep",
    animated: true,
    style: {
      stroke: "color-mix(in oklch, var(--color-brand) 55%, transparent)",
      strokeWidth: 1.5,
    },
  }))

  return { nodes: layout(nodes, edges), edges }
}

function LegendItem({
  kind,
  label,
}: {
  kind: OrbitNodeData["kind"]
  label: string
}) {
  const meta = KIND_META[kind]
  const Icon = meta.icon
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <span
        className="flex h-5 w-5 items-center justify-center rounded"
        style={{
          background: "color-mix(in oklch, " + meta.accent + " 14%, transparent)",
          color: meta.accent,
        }}
      >
        <Icon className="h-3 w-3" />
      </span>
      {label}
    </div>
  )
}

export function ArchitectureSection({ graphJson }: { graphJson?: string }) {
  const flow = useMemo(() => {
    if (!graphJson) return null
    try {
      const graph = JSON.parse(graphJson) as GraphData
      if (!graph?.nodes?.length) return null
      return toFlow(graph)
    } catch {
      return null
    }
  }, [graphJson])

  return (
    <div className="flex h-full flex-col gap-3">
      {flow && (
        <div className="flex shrink-0 flex-wrap items-center gap-4 rounded-lg border border-border bg-card px-4 py-2.5">
          <span className="text-xs font-medium text-foreground">
            {flow.nodes.length} modules · {flow.edges.length} connections
          </span>
          <div className="h-4 w-px bg-border" />
          <LegendItem kind="root" label="Repository" />
          <LegendItem kind="dir" label="Directory" />
          <LegendItem kind="file" label="File" />
        </div>
      )}

      <div
        id="architecture-graph"
        className="animate-scale-in relative h-full w-full flex-1 overflow-hidden rounded-lg border border-border bg-card"
      >
        {flow ? (
          <ReactFlow
            nodes={flow.nodes}
            edges={flow.edges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.12 }}
            proOptions={{ hideAttribution: true }}
            minZoom={0.2}
            maxZoom={1.75}
            defaultEdgeOptions={{ type: "smoothstep" }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              color="color-mix(in oklch, var(--color-foreground) 12%, transparent)"
              gap={22}
              size={1.5}
            />
            <Controls
              showInteractive={false}
              className="!rounded-lg !border !border-border !bg-card !shadow-sm"
            />
            <MiniMap
              pannable
              zoomable
              maskColor="color-mix(in oklch, var(--color-background) 72%, transparent)"
              style={{
                background: "var(--color-card)",
                border: "1px solid var(--color-border)",
                borderRadius: 8,
              }}
              nodeColor={(n) => {
                const kind = (n.data as OrbitNodeData)?.kind
                return kind === "root"
                  ? "var(--color-brand)"
                  : kind === "file"
                    ? "var(--color-warning)"
                    : "var(--color-muted-foreground)"
              }}
              nodeStrokeWidth={0}
              nodeBorderRadius={4}
            />
          </ReactFlow>
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <div className="pointer-events-none flex flex-col items-center gap-3 text-center text-muted-foreground">
              <Network className="h-8 w-8" />
              <p className="text-sm">No architecture graph available</p>
              <p className="max-w-xs text-xs leading-relaxed">
                The repository structure could not be mapped.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
