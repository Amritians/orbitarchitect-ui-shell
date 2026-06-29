import { NextRequest, NextResponse } from "next/server"
import { analyzeRepo } from "@/lib/github"
import { saveAnalysis, getAnalysisByRepoId } from "@/lib/db"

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

    // Return cached analysis if it exists
    const cached = await getAnalysisByRepoId(repoId)
    if (cached) {
      return NextResponse.json(cached)
    }

    // Fetch + analyse via GitHub REST API
    const result = await analyzeRepo(owner, repo)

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
