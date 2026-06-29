import type { AnalysisResult, GraphData, GraphNode, GraphEdge, RiskFlag } from "./types"
import { nanoid } from "nanoid"

const BASE = "https://api.github.com"

// Optional: attach a token for higher rate limits
const HEADERS: Record<string, string> = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  ...(process.env.GITHUB_TOKEN
    ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
    : {}),
}

async function ghFetch(path: string) {
  const res = await fetch(`${BASE}${path}`, { headers: HEADERS })
  if (!res.ok) {
    throw new Error(`GitHub API ${path} → ${res.status} ${res.statusText}`)
  }
  return res.json()
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function detectTechStack(
  pkg: Record<string, unknown> | null,
  languages: Record<string, number>
): string[] {
  const stack = new Set<string>()

  // Top languages from the repo
  for (const lang of Object.keys(languages).slice(0, 6)) {
    stack.add(lang)
  }

  if (!pkg) return [...stack]

  const allDeps: Record<string, string> = {
    ...((pkg.dependencies as Record<string, string>) ?? {}),
    ...((pkg.devDependencies as Record<string, string>) ?? {}),
  }

  const matchers: [RegExp, string][] = [
    [/^next$/, "Next.js"],
    [/^react(-dom)?$/, "React"],
    [/^vue$/, "Vue"],
    [/^svelte$/, "Svelte"],
    [/^nuxt$/, "Nuxt"],
    [/^express$/, "Express"],
    [/^fastify$/, "Fastify"],
    [/^prisma$/, "Prisma"],
    [/^drizzle-orm$/, "Drizzle"],
    [/^typeorm$/, "TypeORM"],
    [/^mongoose$/, "Mongoose"],
    [/^tailwindcss$/, "Tailwind CSS"],
    [/^@mui\//, "Material UI"],
    [/^@chakra-ui\//, "Chakra UI"],
    [/^vitest$/, "Vitest"],
    [/^jest$/, "Jest"],
    [/^playwright$/, "Playwright"],
    [/^graphql$/, "GraphQL"],
    [/^@trpc\//, "tRPC"],
    [/^zod$/, "Zod"],
    [/^axios$/, "Axios"],
    [/^stripe$/, "Stripe"],
  ]

  for (const [pattern, label] of matchers) {
    if (Object.keys(allDeps).some((d) => pattern.test(d))) {
      stack.add(label)
    }
  }

  return [...stack].slice(0, 12)
}

function detectRiskFlags(
  pkg: Record<string, unknown> | null,
  tree: string[],
  repoMeta: { hasLockfile: boolean; openIssues: number; isFork: boolean }
): RiskFlag[] {
  const flags: RiskFlag[] = []

  if (!repoMeta.hasLockfile) {
    flags.push({
      id: nanoid(6),
      severity: "high",
      text: "No lockfile detected (package-lock.json / pnpm-lock.yaml / yarn.lock). Builds are non-deterministic.",
    })
  }

  if (repoMeta.openIssues > 500) {
    flags.push({
      id: nanoid(6),
      severity: "medium",
      text: `${repoMeta.openIssues.toLocaleString()} open issues — high issue backlog may indicate maintenance debt.`,
    })
  }

  if (repoMeta.isFork) {
    flags.push({
      id: nanoid(6),
      severity: "low",
      text: "Repository is a fork. Upstream divergence risk if not regularly synced.",
    })
  }

  if (pkg) {
    const deps = (pkg.dependencies as Record<string, string>) ?? {}
    const devDeps = (pkg.devDependencies as Record<string, string>) ?? {}
    const allDeps = { ...deps, ...devDeps }
    const depCount = Object.keys(allDeps).length

    if (depCount > 80) {
      flags.push({
        id: nanoid(6),
        severity: "medium",
        text: `${depCount} total dependencies — large dependency surface increases supply-chain attack risk.`,
      })
    }

    const wildcardDeps = Object.entries(allDeps).filter(([, v]) =>
      v.startsWith("*")
    )
    if (wildcardDeps.length > 0) {
      flags.push({
        id: nanoid(6),
        severity: "high",
        text: `${wildcardDeps.length} dependency/dependencies pinned to "*" — unpredictable version resolution.`,
      })
    }
  }

  const hasTests = tree.some(
    (f) =>
      f.includes("__tests__") ||
      f.includes(".test.") ||
      f.includes(".spec.") ||
      f.includes("/tests/")
  )
  if (!hasTests) {
    flags.push({
      id: nanoid(6),
      severity: "medium",
      text: "No test files detected in the repository tree.",
    })
  }

  const hasCI = tree.some(
    (f) =>
      f.includes(".github/workflows") ||
      f.includes(".circleci") ||
      f.includes(".gitlab-ci")
  )
  if (!hasCI) {
    flags.push({
      id: nanoid(6),
      severity: "low",
      text: "No CI configuration found (.github/workflows, .circleci, .gitlab-ci).",
    })
  }

  return flags.slice(0, 8)
}

// ── Architecture graph ──────────────────────────────────────────────────────
//
// Builds a 2-level directory tree from the repo file paths:
//   root → top-level dirs/files → notable second-level dirs
// Positions are computed with a simple layered layout so React Flow can render
// it immediately without an external layout engine.

const IGNORE_DIRS = new Set([
  "node_modules",
  ".git",
  ".github",
  ".next",
  "dist",
  "build",
  "coverage",
  ".turbo",
])

function buildGraph(repoName: string, tree: string[]): GraphData {
  const nodes: GraphNode[] = []
  const edges: GraphEdge[] = []

  const ROOT = "root"
  nodes.push({
    id: ROOT,
    position: { x: 0, y: 0 },
    data: { label: repoName, kind: "root" },
  })

  // Group paths by their top-level segment
  const topLevel = new Map<string, { isDir: boolean; children: Set<string> }>()
  for (const path of tree) {
    const parts = path.split("/")
    const head = parts[0]
    if (IGNORE_DIRS.has(head)) continue
    const isDir = parts.length > 1
    if (!topLevel.has(head)) {
      topLevel.set(head, { isDir, children: new Set() })
    }
    const entry = topLevel.get(head)!
    if (isDir) {
      entry.isDir = true
      if (parts.length > 1 && parts[1]) entry.children.add(parts[1])
    }
  }

  // Cap to keep the graph readable
  const tops = [...topLevel.entries()]
    .sort((a, b) => {
      // Directories first, then alphabetical
      if (a[1].isDir !== b[1].isDir) return a[1].isDir ? -1 : 1
      return a[0].localeCompare(b[0])
    })
    .slice(0, 14)

  const COL_GAP = 260
  const ROW_GAP = 80
  const topStartY = -((tops.length - 1) * ROW_GAP) / 2

  tops.forEach(([name, info], i) => {
    const id = `top:${name}`
    const y = topStartY + i * ROW_GAP
    nodes.push({
      id,
      position: { x: COL_GAP, y },
      data: { label: name, kind: info.isDir ? "dir" : "file" },
    })
    edges.push({ id: `e:${ROOT}->${id}`, source: ROOT, target: id })

    // Add up to 5 second-level children for directories
    const children = [...info.children].sort().slice(0, 5)
    const childStartY = y - ((children.length - 1) * (ROW_GAP * 0.55)) / 2
    children.forEach((child, j) => {
      const childId = `${id}/${child}`
      nodes.push({
        id: childId,
        position: { x: COL_GAP * 2, y: childStartY + j * (ROW_GAP * 0.55) },
        data: { label: child, kind: "dir" },
      })
      edges.push({ id: `e:${id}->${childId}`, source: id, target: childId })
    })
  })

  return { nodes, edges }
}

// ── Main export ───────────────────────────────────────────────────────────────

export async function analyzeRepo(
  owner: string,
  repo: string
): Promise<AnalysisResult> {
  // Parallel fetch: repo meta + languages + file tree
  const [repoMeta, languages, treeData] = await Promise.all([
    ghFetch(`/repos/${owner}/${repo}`),
    ghFetch(`/repos/${owner}/${repo}/languages`),
    ghFetch(`/repos/${owner}/${repo}/git/trees/HEAD?recursive=1`),
  ])

  const tree: string[] = (
    (treeData.tree as { path: string; type: string }[]) ?? []
  )
    .filter((n) => n.type === "blob")
    .map((n) => n.path)

  // Try to fetch package.json (may not exist)
  let pkg: Record<string, unknown> | null = null
  try {
    const pkgRes = await fetch(
      `${BASE}/repos/${owner}/${repo}/contents/package.json`,
      { headers: HEADERS }
    )
    if (pkgRes.ok) {
      const pkgData = await pkgRes.json()
      const decoded = Buffer.from(pkgData.content, "base64").toString("utf-8")
      pkg = JSON.parse(decoded)
    }
  } catch {
    // Not a Node.js project — continue without it
  }

  const hasLockfile = tree.some((f) =>
    ["package-lock.json", "pnpm-lock.yaml", "yarn.lock", "bun.lockb"].includes(
      f
    )
  )

  const techStack = detectTechStack(pkg, languages as Record<string, number>)
  const riskFlags = detectRiskFlags(pkg, tree, {
    hasLockfile,
    openIssues: repoMeta.open_issues_count ?? 0,
    isFork: repoMeta.fork ?? false,
  })

  const repoId = `${owner}-${repo}`
  const description: string =
    repoMeta.description ||
    `A ${Object.keys(languages as object)[0] ?? "software"} repository by ${owner}.`

  const topLangs = Object.keys(languages as object)
    .slice(0, 3)
    .join(", ")

  const summary = `${repoMeta.full_name} is ${description} The primary languages are ${topLangs}. It has ${(repoMeta.stargazers_count ?? 0).toLocaleString()} stars and ${(repoMeta.forks_count ?? 0).toLocaleString()} forks. The repository contains ${tree.length.toLocaleString()} files across ${techStack.length} detected technologies.`

  const graph = buildGraph(repo, tree)

  return {
    analysisId: nanoid(),
    repoId,
    owner,
    name: repo,
    summary,
    techStack,
    riskFlags,
    graphJson: JSON.stringify(graph),
    createdAt: Date.now(),
  }
}
