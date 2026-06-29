import { NextResponse } from "next/server"
import { listAnalyses } from "@/lib/db"

export async function GET() {
  try {
    const projects = await listAnalyses()
    return NextResponse.json({ projects })
  } catch (err: any) {
    console.error("[projects] list failed:", err?.message ?? err)
    return NextResponse.json(
      { error: "Failed to load projects." },
      { status: 500 }
    )
  }
}
