import { NextRequest, NextResponse } from "next/server"
import { generateText } from "ai"
import { groq } from "@ai-sdk/groq"
import { analyzeRepo } from "@/lib/github"
import { saveAnalysis, saveProjectIndex, getAnalysisByRepoId } from "@/lib/db"

// Replace the deterministic summary with an LLM-written narrative,
// grounded in the metrics we extracted from GitHub. Falls back to the
// deterministic summary if the model call fails.
async function generateNarrativeSummary(result: {
  owner: string
  name: string
  techStack: string[]
  riskFlags: { severity: string; text: string }[]
  summary: string
}): Promise<string> {
  try {
    const { text } = await generateText({
      model: groq("llama-3.3-70b-versatile"),
      system:
        "You are a senior software architect. Write a concise, factual 2-3 sentence overview of a GitHub repository for an engineering audience. No marketing language, no bullet points, no headings.",
      prompt: `Repository: ${result.owner}/${result.name}
Detected tech stack: ${result.techStack.join(", ") || "unknown"}
Risk flags: ${result.riskFlags.map((f) => `[${f.severity}] ${f.text}`).join("; ") || "none"}
Raw metrics: ${result.summary}

Write the overview now.`,
    })
    const trimmed = text.trim()
    return trimmed || result.summary
  } catch (err: any) {
    console.error("[analyze] LLM summary failed, using deterministic:", err?.message ?? err)
    return result.summary
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const repoUrl: string = body?.repoUrl ?? ""

    // Validate URL shape
    const match = repoUrl
      .trim()
      .match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/)
    if (!match) {
      return NextResponse.json(
        { error: "Invalid GitHub URL. Expected https://github.com/owner/repo" },
        { status: 400 }
      )
    }

    const [, owner, repo] = match
    const repoId = `${owner}-${repo}`

    // Return cached analysis if it exists (and ensure it's in the projects index)
    const cached = await getAnalysisByRepoId(repoId)
    if (cached) {
      await saveProjectIndex(cached)
      return NextResponse.json(cached)
    }

    // Fetch + analyse via GitHub REST API
    const result = await analyzeRepo(owner, repo)

    // Enhance the summary with an LLM narrative (grounded in extracted data)
    result.summary = await generateNarrativeSummary(result)

    // Persist to DynamoDB
    await saveAnalysis(result)

    return NextResponse.json(result)
  } catch (err: any) {
    console.error("[analyze] error:", err?.message ?? err)
    return NextResponse.json(
      { error: err?.message ?? "Failed to analyze repository." },
      { status: 500 }
    )
  }
}
