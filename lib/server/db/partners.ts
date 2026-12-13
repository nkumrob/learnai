import "server-only";
import { getDb } from "./client";
import { ensureSchema } from "./schema";

export const PARTNER_INTERESTS = {
  partnership: "Partnering with LearnAI",
  training: "AI training for our organization",
  other: "Something else",
} as const;

export type PartnerInterest = keyof typeof PARTNER_INTERESTS;

export interface PartnerRequest {
  id: string;
  name: string;
  email: string;
  organization: string;
  interest: PartnerInterest;
  message: string;
  createdAt: string;
}

export async function createPartnerRequest(
  input: Omit<PartnerRequest, "id" | "createdAt">,
): Promise<PartnerRequest> {
  await ensureSchema();
  const row: PartnerRequest = {
    ...input,
    email: input.email.trim().toLowerCase(),
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  await getDb().execute({
    sql: `INSERT INTO partner_requests (id, name, email, organization, interest, message, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [
      row.id,
      row.name,
      row.email,
      row.organization,
      row.interest,
      row.message,
      row.createdAt,
    ],
  });
  return row;
}

/** Requests from this email in the last hour — a simple spam brake. */
export async function countRecentPartnerRequests(email: string): Promise<number> {
  await ensureSchema();
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const res = await getDb().execute({
    sql: `SELECT COUNT(*) AS n FROM partner_requests WHERE email = ? AND created_at > ?`,
    args: [email.trim().toLowerCase(), since],
  });
  return Number((res.rows[0] as Record<string, unknown> | undefined)?.n ?? 0);
}
