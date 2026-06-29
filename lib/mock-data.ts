export type ChatMessage = {
  id: string
  role: "user" | "assistant"
  content: string
}

export type AnalysisResult = {
  repoId: string
  analysisId: string
  owner: string
  name: string
  summary: string
  techStack: string[]
  riskFlags: { id: string; severity: "high" | "medium" | "low"; text: string }[]
}

export const MOCK_ANALYSIS: AnalysisResult = {
  repoId: "vercel-next.js",
  analysisId: "a1b2c3d4-0001",
  owner: "vercel",
  name: "next.js",
  summary:
    "Next.js is a React framework that enables server-side rendering, static site generation, and a hybrid app model out of the box. The codebase is organized around a core compiler (Rust/SWC), a Node.js server runtime, and a rich set of client packages. Routing, data fetching, and bundling are tightly integrated to deliver a zero-config developer experience.",
  techStack: [
    "TypeScript",
    "React",
    "Rust",
    "Node.js",
    "Webpack",
    "SWC",
    "Turbopack",
    "Jest",
  ],
  riskFlags: [
    {
      id: "r1",
      severity: "high",
      text: "Circular dependency detected between packages/next/server and packages/next/shared.",
    },
    {
      id: "r2",
      severity: "medium",
      text: "12 direct dependencies are more than 2 major versions behind their latest release.",
    },
    {
      id: "r3",
      severity: "medium",
      text: "No lockfile integrity check found in CI pipeline configuration.",
    },
    {
      id: "r4",
      severity: "low",
      text: "Several modules in examples/ are missing explicit TypeScript return types.",
    },
    {
      id: "r5",
      severity: "low",
      text: "Test coverage for packages/font is below the 60% project threshold.",
    },
  ],
}

export const MOCK_CHAT: ChatMessage[] = [
  {
    id: "m1",
    role: "assistant",
    content:
      "I've finished analyzing this repository. Ask me anything about its architecture, dependencies, or structure.",
  },
  {
    id: "m2",
    role: "user",
    content: "What is the most critical risk you found?",
  },
  {
    id: "m3",
    role: "assistant",
    content:
      "The most critical issue is a circular dependency between the server and shared packages. This can lead to unpredictable module initialization order and makes the server runtime harder to tree-shake. I'd recommend extracting the shared interfaces into a dedicated package.",
  },
]
