import { NextRequest, NextResponse } from "next/server"
import { getAnalysisById, getChatMessages } from "@/lib/db"

// GET /api/analysis/[id]
// Restores a previously-run analysis together with its full chat history,
// so the UI can rehydrate after a page refresh.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const analysis = await getAnalysisById(id)
    if (!analysis) {
      return NextResponse.json({ error: "Analysis not found." }, { status: 404 })
    }

    const messages = await getChatMessages(id)

    return NextResponse.json({ analysis, messages })
  } catch (err: any) {
    console.error("[analysis/:id] error:", err?.message ?? err)
    return NextResponse.json(
      { error: err?.message ?? "Failed to load analysis." },
      { status: 500 }
    )
  }
}
