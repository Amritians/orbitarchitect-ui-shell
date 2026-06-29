import { NextRequest } from "next/server"
import { streamText, consumeStream } from "ai"
import { getAnalysisById, saveChatMessage, getChatMessages } from "@/lib/db"
import type { ChatMessage } from "@/lib/types"
import { nanoid } from "nanoid"

export const maxDuration = 30

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const analysisId: string = body?.analysisId ?? ""
    const content: string = body?.message ?? ""

    if (!analysisId || !content.trim()) {
      return new Response(
        JSON.stringify({ error: "analysisId and message are required." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      )
    }

    // Load analysis for system prompt grounding
    const analysis = await getAnalysisById(analysisId)
    if (!analysis) {
      return new Response(
        JSON.stringify({ error: "Analysis not found." }),
        { status: 404, headers: { "Content-Type": "application/json" } }
      )
    }

    // Persist the incoming user message
    const userMessage: ChatMessage = {
      id: nanoid(),
      role: "user",
      content,
      createdAt: Date.now(),
    }
    await saveChatMessage(analysisId, userMessage)

    // Load prior messages for conversation context (last 20)
    const history = await getChatMessages(analysisId)
    const priorMessages = history
      .slice(-20)
      .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }))

    const systemPrompt = `You are OrbitArchitect AI, an expert software architect assistant. You are analysing the GitHub repository "${analysis.owner}/${analysis.name}".

Repository summary: ${analysis.summary}

Tech stack: ${analysis.techStack.join(", ")}

Risk flags:
${analysis.riskFlags.map((f) => `- [${f.severity.toUpperCase()}] ${f.text}`).join("\n")}

Answer questions about this repository's architecture, dependencies, and code quality. Be concise and precise. If you don't know something specific about the codebase, say so rather than guessing.`

    const result = streamText({
      model: "anthropic/claude-sonnet-4.6",
      system: systemPrompt,
      messages: [...priorMessages, { role: "user", content }],
      abortSignal: req.signal,
      onFinish: async ({ text }) => {
        const assistantMessage: ChatMessage = {
          id: nanoid(),
          role: "assistant",
          content: text,
          createdAt: Date.now(),
        }
        await saveChatMessage(analysisId, assistantMessage)
      },
    })

    return result.toUIMessageStreamResponse({
      consumeSseStream: consumeStream,
    })
  } catch (err: any) {
    console.error("[chat] error:", err?.message ?? err)
    return new Response(
      JSON.stringify({ error: err?.message ?? "Chat request failed." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    )
  }
}
