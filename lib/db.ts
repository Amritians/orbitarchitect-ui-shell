import { DynamoDBClient } from "@aws-sdk/client-dynamodb"
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  QueryCommand,
  ScanCommand,
} from "@aws-sdk/lib-dynamodb"
import { awsCredentialsProvider } from "@vercel/functions/oidc"
import type { AnalysisResult, ChatMessage } from "./types"

const TABLE = process.env.DYNAMODB_TABLE_NAME!
const PK = process.env.DYNAMODB_TABLE_PARTITION_KEY || "analysisId"

const client = new DynamoDBClient({
  region: process.env.AWS_REGION,
  credentials: awsCredentialsProvider({
    roleArn: process.env.AWS_ROLE_ARN!,
    clientConfig: { region: process.env.AWS_REGION },
  }),
})

const db = DynamoDBDocumentClient.from(client, {
  marshallOptions: { removeUndefinedValues: true },
})

// ── Analyses ──────────────────────────────────────────────────────────────────

export async function saveAnalysis(analysis: AnalysisResult): Promise<void> {
  await db.send(
    new PutCommand({
      TableName: TABLE,
      Item: {
        [PK]: analysis.analysisId,
        // store repoId as a top-level attribute for the lookup scan below
        repoId: analysis.repoId,
        ...analysis,
      },
    })
  )
}

export async function getAnalysisById(
  analysisId: string
): Promise<AnalysisResult | null> {
  const result = await db.send(
    new GetCommand({
      TableName: TABLE,
      Key: { [PK]: analysisId },
    })
  )
  return (result.Item as AnalysisResult) ?? null
}

/**
 * Scan for an existing analysis by repoId.
 * Cheap for now (single-table, small dataset). Add a GSI on repoId if the
 * table grows large.
 */
export async function getAnalysisByRepoId(
  repoId: string
): Promise<AnalysisResult | null> {
  const result = await db.send(
    new ScanCommand({
      TableName: TABLE,
      FilterExpression: "repoId = :rid AND attribute_not_exists(#sk)",
      ExpressionAttributeNames: { "#sk": "messageId" },
      ExpressionAttributeValues: { ":rid": repoId },
      Limit: 1,
    })
  )
  const items = result.Items ?? []
  return items.length > 0 ? (items[0] as AnalysisResult) : null
}

// ── Chat messages ─────────────────────────────────────────────────────────────

/**
 * Chat messages are stored in the same table.
 * Each item's PK is `msg#<analysisId>#<messageId>` so they sort together
 * but never collide with the analysis item.
 */
export async function saveChatMessage(
  analysisId: string,
  message: ChatMessage
): Promise<void> {
  await db.send(
    new PutCommand({
      TableName: TABLE,
      Item: {
        [PK]: `msg#${analysisId}#${message.id}`,
        repoId: `msg#${analysisId}`,
        messageId: message.id,
        analysisId,
        ...message,
      },
    })
  )
}

export async function getChatMessages(
  analysisId: string
): Promise<ChatMessage[]> {
  // Scan for all message items belonging to this analysis
  const result = await db.send(
    new ScanCommand({
      TableName: TABLE,
      FilterExpression: "analysisId = :aid AND attribute_exists(messageId)",
      ExpressionAttributeValues: { ":aid": analysisId },
    })
  )
  const items = (result.Items ?? []) as ChatMessage[]
  return items.sort((a, b) => a.createdAt - b.createdAt)
}
