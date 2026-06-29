export type RiskFlag = {
  id: string
  severity: "high" | "medium" | "low"
  text: string
}

export type AnalysisResult = {
  analysisId: string
  repoId: string
  owner: string
  name: string
  summary: string
  techStack: string[]
  riskFlags: RiskFlag[]
  createdAt: number
}

export type ChatMessage = {
  id: string
  role: "user" | "assistant"
  content: string
  createdAt: number
}
