"use client"

import type { ChatMessage } from "@/lib/types"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Loader2, SendHorizonal } from "lucide-react"
import { useEffect, useRef, useState } from "react"

export function ChatSection({
  messages,
  onSend,
  isStreaming = false,
}: {
  messages: ChatMessage[]
  onSend: (content: string) => void
  isStreaming?: boolean
}) {
  const [draft, setDraft] = useState("")
  const bottomRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom on new messages or stream updates
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed || isStreaming) return
    onSend(trimmed)
    setDraft("")
  }

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col">
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto pb-4">
        {messages.length === 0 && (
          <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
            Ask anything about the repository architecture, dependencies, or code quality.
          </div>
        )}
        {messages.map((msg) => {
          const isEmptyAssistant =
            msg.role === "assistant" && !msg.content && isStreaming
          return (
            <div
              key={msg.id}
              className={cn(
                "animate-fade-up flex",
                msg.role === "user" ? "justify-end" : "justify-start",
              )}
            >
              <div
                className={cn(
                  "max-w-[80%] rounded-lg px-4 py-2.5 text-sm leading-relaxed",
                  msg.role === "user"
                    ? "bg-brand text-brand-foreground"
                    : "border border-border bg-card text-card-foreground",
                )}
              >
                {isEmptyAssistant ? (
                  <span className="flex items-center gap-1 py-0.5">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground" />
                  </span>
                ) : (
                  msg.content
                )}
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-border bg-background pt-4"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask about the architecture, dependencies, or structure..."
          disabled={isStreaming}
          className="h-10 flex-1 rounded-md border border-border bg-card px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        />
        <Button type="submit" size="icon" disabled={!draft.trim() || isStreaming}>
          {isStreaming ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <SendHorizonal className="h-4 w-4" />
          )}
          <span className="sr-only">Send message</span>
        </Button>
      </form>
    </div>
  )
}
