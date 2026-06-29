export type RiskFlag = {
  id: string
  severity: "high" | "medium" | "low"
  text: string
}

export type GraphNode = {
  id: string
  // React Flow position
  position: { x: number; y: number }
  data: { label: string; kind: "root" | "dir" | "file" }
}

export type GraphEdge = {
  id: string
  source: string
  target: string
}

export type GraphData = {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export type AnalysisResult = {
  analysisId: string
  repoId: string
  owner: string
  name: string
  summary: string
  techStack: string[]
  riskFlags: RiskFlag[]
  // Stringified GraphData ({ nodes, edges }) for React Flow
  graphJson: string
  createdAt: number
}

export type ChatMessage = {
  id: string
  role: "user" | "assistant"
  content: string
  createdAt: number
}

// Lightweight record for the Projects list view
export type ProjectSummary = {
  analysisId: string
  repoId: string
  owner: string
  name: string
  techStack: string[]
  createdAt: number
}
