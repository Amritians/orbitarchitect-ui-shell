import { DynamoDBClient } from "@aws-sdk/client-dynamodb"
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb"
import { awsCredentialsProvider } from "@vercel/functions/oidc"
import type { AnalysisResult, ChatMessage, ProjectSummary } from "./types"

// ── Client ────────────────────────────────────────────────────────────────────
//
// The Amazon DynamoDB integration injects env vars prefixed with `AWS_DYNAMODB_`.
// Fall back to the unprefixed names so this also works if vars are set manually.

const REGION = process.env.AWS_DYNAMODB_AWS_REGION ?? process.env.AWS_REGION
const ROLE_ARN = process.env.AWS_DYNAMODB_AWS_ROLE_ARN ?? process.env.AWS_ROLE_ARN
const TABLE =
  process.env.AWS_DYNAMODB_DYNAMODB_TABLE_NAME ?? process.env.DYNAMODB_TABLE_NAME

const rawClient = new DynamoDBClient({
  region: REGION,
  credentials: awsCredentialsProvider({
    roleArn: ROLE_ARN!,
    clientConfig: { region: REGION },
  }),
})

const db = DynamoDBDocumentClient.from(rawClient, {
  marshallOptions: { removeUndefinedValues: true },
})

// ── Single-table key design ───────────────────────────────────────────────────
//
//  Analysis record  │  PK = "ANALYSIS#<analysisId>"   SK = "META"
//  Repo lookup      │  PK = "REPO#<repoId>"           SK = "META"
//  Chat message     │  PK = "ANALYSIS#<analysisId>"   SK = "MSG#<ts_padded>#<id>"
//
// Querying PK = ANALYSIS#<id> AND begins_with(SK, "MSG#") returns all
// messages for a session sorted by creation time — cheap and keyspace-safe.

const analysisPK = (id: string) => `ANALYSIS#${id}`
const repoPK = (repoId: string) => `REPO#${repoId}`
const META = "META"
const msgSK = (createdAt: number, id: string) =>
  `MSG#${String(createdAt).padStart(16, "0")}#${id}`

// Projects index: a single partition holding one lightweight row per analysis,
// sorted by recency so the Projects page can list everything in one query.
const PROJECTS_PK = "PROJECTS"
const projectSK = (createdAt: number, id: string) =>
  `${String(createdAt).padStart(16, "0")}#${id}`

// ── Analyses ──────────────────────────────────────────────────────────────────

export async function saveAnalysis(a: AnalysisResult): Promise<void> {
  // Write main analysis record
  await db.send(
    new PutCommand({
      TableName: TABLE,
      Item: { PK: analysisPK(a.analysisId), SK: META, ...a },
    })
  )
  // Write repo → analysisId index record
  await db.send(
    new PutCommand({
      TableName: TABLE,
      Item: {
        PK: repoPK(a.repoId),
        SK: META,
        analysisId: a.analysisId,
        createdAt: a.createdAt,
      },
    })
  )
  // Write projects-list index record (lightweight summary)
  await saveProjectIndex(a)
}

// Idempotent upsert of the projects-list index row. Safe to call on cache
// hits so previously analyzed repos still appear on the Projects page.
export async function saveProjectIndex(a: AnalysisResult): Promise<void> {
  await db.send(
    new PutCommand({
      TableName: TABLE,
      Item: {
        PK: PROJECTS_PK,
        SK: projectSK(a.createdAt, a.analysisId),
        analysisId: a.analysisId,
        repoId: a.repoId,
        owner: a.owner,
        name: a.name,
        techStack: a.techStack,
        createdAt: a.createdAt,
      },
    })
  )
}

export async function listAnalyses(): Promise<ProjectSummary[]> {
  const result = await db.send(
    new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: "PK = :pk",
      ExpressionAttributeValues: { ":pk": PROJECTS_PK },
      ScanIndexForward: false, // newest first
    })
  )
  return ((result.Items ?? []) as any[]).map(
    ({ PK: _pk, SK: _sk, ...item }) => item as ProjectSummary
  )
}

export async function getAnalysisById(
  analysisId: string
): Promise<AnalysisResult | null> {
  const result = await db.send(
    new GetCommand({
      TableName: TABLE,
      Key: { PK: analysisPK(analysisId), SK: META },
    })
  )
  if (!result.Item) return null
  const { PK: _pk, SK: _sk, ...item } = result.Item
  return item as AnalysisResult
}

export async function getAnalysisByRepoId(
  repoId: string
): Promise<AnalysisResult | null> {
  const lookup = await db.send(
    new GetCommand({
      TableName: TABLE,
      Key: { PK: repoPK(repoId), SK: META },
    })
  )
  if (!lookup.Item?.analysisId) return null
  return getAnalysisById(lookup.Item.analysisId as string)
}

// ── Chat messages ─────────────────────────────────────────────────────────────

export async function saveChatMessage(
  analysisId: string,
  message: ChatMessage
): Promise<void> {
  await db.send(
    new PutCommand({
      TableName: TABLE,
      Item: {
        PK: analysisPK(analysisId),
        SK: msgSK(message.createdAt, message.id),
        ...message,
      },
    })
  )
}

export async function getChatMessages(
  analysisId: string
): Promise<ChatMessage[]> {
  const result = await db.send(
    new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
      ExpressionAttributeValues: {
        ":pk": analysisPK(analysisId),
        ":prefix": "MSG#",
      },
    })
  )
  return ((result.Items ?? []) as any[]).map(
    ({ PK: _pk, SK: _sk, ...item }) => item as ChatMessage
  )
}
