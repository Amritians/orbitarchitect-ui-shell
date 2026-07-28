<div align="center">

# 🛰️ OrbitArchitect

**Paste a GitHub URL. Get an architecture map, a risk report, and an AI that actually knows the codebase.**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![DynamoDB](https://img.shields.io/badge/DynamoDB-AWS-4053D6?logo=amazondynamodb&logoColor=white)](https://aws.amazon.com/dynamodb/)
[![License](https://img.shields.io/badge/license-MIT-lightgrey)](#license)

[Live Demo](#) · [Report a Bug](#) · [Request a Feature](#)

</div>

---

## What is OrbitArchitect?

OrbitArchitect ingests any public GitHub repository and turns it into something you can actually *see and talk to*:

- 🗺️ **An interactive architecture map** — a real dependency tree rendered as a graph, not a wall of folder names
- ⚠️ **Automated risk insights** — missing lockfiles, stale forks, issue backlogs, and other structural red flags, surfaced instantly
- 💬 **A grounded AI chat** — ask questions about the repo and get answers based on what's actually in it, not a generic LLM guess

No cloning, no setup, no digging through 40 nested folders to understand what a project does. Paste a URL, get an orbit.

---

## ✨ Features

| | |
|---|---|
| 🕸️ **Architecture Graph** | Auto-laid-out, zoomable dependency tree (via React Flow + Dagre) with distinct styling for root, directory, and file nodes |
| 🚦 **Risk Flags** | Severity-tagged findings — missing lockfiles, large open-issue backlogs, fork divergence, and more |
| 🤖 **AI Chat, Grounded in Source** | Every answer is scoped to the analyzed repo's real tech stack, structure, and risk profile — with full conversation history |
| 🧠 **Auto-Generated Summaries** | An LLM writes a concise, factual overview of each repo from real extracted metrics — no filler, no marketing copy |
| 🔍 **Tech Stack Detection** | Automatically identifies frameworks, ORMs, testing tools, and languages straight from `package.json` and GitHub's language stats |
| ⚡ **Instant Recall** | Previously analyzed repos are cached — revisit any project instantly without re-analyzing |
| 🔐 **Google Sign-In** | One-click auth, no separate account to manage |

---

## 🛠️ Built With

**Frontend**
- [Next.js 16](https://nextjs.org) (App Router) + [React 19](https://react.dev) + [TypeScript](https://www.typescriptlang.org)
- [Tailwind CSS 4](https://tailwindcss.com) with a custom oklch-based theme (light/dark aware)
- [@xyflow/react](https://reactflow.dev) + [Dagre](https://github.com/dagrejs/dagre) for the architecture graph layout
- [shadcn/ui](https://ui.shadcn.com) + [Base UI](https://base-ui.com) primitives
- [lucide-react](https://lucide.dev) icons

**Backend / Infra**
- Next.js Route Handlers (Node runtime) for `/api/analyze` and `/api/chat`
- [Vercel AI SDK](https://sdk.vercel.ai) (`ai`) with pluggable providers — [Groq](https://groq.com), [Anthropic](https://www.anthropic.com), and [xAI](https://x.ai) adapters wired in
- [Amazon DynamoDB](https://aws.amazon.com/dynamodb/) — single-table design for analyses, repo lookups, and chat history
- [NextAuth](https://authjs.dev) (Google provider)
- GitHub REST API for repo metadata, languages, and dependency extraction
- Deployed on [Vercel](https://vercel.com)

---

## 🏗️ How It Works

1. **Paste a GitHub URL** on the dashboard.
2. OrbitArchitect calls the **GitHub REST API** to pull repo metadata, language breakdown, `package.json`, and structural signals (lockfile presence, fork status, open issue count).
3. Tech stack and risk flags are derived deterministically, then an **LLM writes a factual narrative summary** grounded in those extracted metrics.
4. The result is **cached in DynamoDB** — keyed by repo, so re-visiting a project is instant.
5. The **architecture graph** is laid out client-side with Dagre so it always renders cleanly regardless of repo size.
6. Open the **AI Chat** tab to ask anything — every response is grounded in that repo's real summary, tech stack, and risk flags, with conversation history persisted per analysis.

---

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- [pnpm](https://pnpm.io)
- An AWS account with a DynamoDB table (or update `lib/db.ts` for your own provider)
- API keys for at least one AI provider (Groq recommended for speed)

### Installation

```bash
git clone https://github.com/<your-org>/orbitarchitect-ui-shell.git
cd orbitarchitect-ui-shell
pnpm install
```

### Environment Variables

Create a `.env.local`:

```bash
# AI provider (chat + summary generation)
GROQ_API_KEY=

# GitHub (optional — raises API rate limits)
GITHUB_TOKEN=

# Auth
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
AUTH_SECRET=

# DynamoDB
AWS_REGION=
AWS_ROLE_ARN=
DYNAMODB_TABLE_NAME=
```

### Run locally

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 📁 Project Structure

```
├── app/
│   ├── api/
│   │   ├── analyze/route.ts    # Repo ingestion + LLM summary generation
│   │   └── chat/route.ts       # Grounded chat, streamed via AI SDK
│   ├── dashboard/               # Main analysis workspace
│   └── page.tsx                 # Landing page
├── components/
│   ├── architecture-section.tsx # React Flow graph + Dagre layout
│   ├── overview-section.tsx     # Summary + tech stack display
│   └── sidebar.tsx
├── lib/
│   ├── db.ts                    # DynamoDB single-table access layer
│   ├── github.ts                # GitHub API + tech stack / risk detection
│   └── types.ts
└── README.md
```

---

## 🗺️ Roadmap

- [ ] Support for private repositories (OAuth scope expansion)
- [ ] Multi-language dependency graphing (beyond `package.json`)
- [ ] Exportable architecture diagrams (SVG/PNG)
- [ ] Team workspaces for shared analyses

---

## 🤝 Contributing

Contributions are welcome. Please open an issue first to discuss what you'd like to change.

1. Fork the repo
2. Create your feature branch (`git checkout -b feature/amazing-thing`)
3. Commit your changes (`git commit -m 'Add amazing thing'`)
4. Push to the branch (`git push origin feature/amazing-thing`)
5. Open a Pull Request

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for details.

---

<div align="center">
Built with <a href="https://v0.app">v0</a>
</div>
