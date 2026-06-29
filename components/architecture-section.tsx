"use client"

import { useMemo } from "react"
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Position,
  type Node,
  type Edge,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { Network } from "lucide-react"
import type { GraphData } from "@/lib/types"

const KIND_STYLES: Record<string, { bg: string; border: string }> = {
  root: { bg: "var(--color-brand)", border: "var(--color-brand)" },
  dir: { bg: "var(--color-card)", border: "var(--color-border)" },
  file: { bg: "var(--color-muted)", border: "var(--color-border)" },
}

function toFlow(graph: GraphData): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = graph.nodes.map((n) => {
    const style = KIND_STYLES[n.data.kind] ?? KIND_STYLES.dir
    const isRoot = n.data.kind === "root"
    return {
      id: n.id,
      position: n.position,
      data: { label: n.data.label },
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      style: {
        background: style.bg,
        color: isRoot ? "var(--color-brand-foreground)" : "var(--color-foreground)",
        border: `1px solid ${style.border}`,
        borderRadius: 8,
        fontSize: 12,
        fontWeight: isRoot ? 600 : 500,
        padding: "6px 12px",
        width: 180,
      },
    }
  })

  const edges: Edge[] = graph.edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    type: "smoothstep",
    animated: false,
    style: { stroke: "var(--color-border)", strokeWidth: 1.5 },
  }))

  return { nodes, edges }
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
    <div className="flex h-full flex-col">
      <div
        id="architecture-graph"
        className="relative h-full w-full flex-1 overflow-hidden rounded-lg border border-border bg-card"
      >
        {flow ? (
          <ReactFlow
            nodes={flow.nodes}
            edges={flow.edges}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            proOptions={{ hideAttribution: true }}
            minZoom={0.2}
            maxZoom={1.5}
          >
            <Background color="var(--color-border)" gap={20} />
            <Controls className="!border-border !bg-card" />
            <MiniMap
              pannable
              zoomable
              maskColor="color-mix(in oklch, var(--color-background) 70%, transparent)"
              style={{
                background: "var(--color-card)",
                border: "1px solid var(--color-border)",
              }}
              nodeColor="var(--color-brand)"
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
