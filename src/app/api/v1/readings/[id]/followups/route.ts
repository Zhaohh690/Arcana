import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { answerFollowup } from "@/lib/ai/interpretation";
import { getSql, hashOwnerToken, ownerFromRequest } from "@/lib/db";

export const runtime = "nodejs";

const inputSchema = z.object({
  question: z.string().trim().min(1).max(600),
  language: z.enum(["zh", "en"]).default("zh")
});

export async function POST(request: Request, context: { params: { id: string } }) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Follow-up conversations require database configuration." }, { status: 503 });
  }
  const id = z.string().uuid().safeParse(context.params.id);
  if (!id.success) return NextResponse.json({ error: "Reading not found." }, { status: 404 });

  const input = inputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Please enter a follow-up question (up to 600 characters)." }, { status: 400 });

  const owner = ownerFromRequest(request);
  if (owner.isNew) return NextResponse.json({ error: "Reading not found." }, { status: 404 });

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT id, question, topic, cards, interpretation
      FROM readings
      WHERE id = ${id.data}::uuid
        AND owner_token_hash = ${hashOwnerToken(owner.token)}
      LIMIT 1
    `;
    if (!rows.length) return NextResponse.json({ error: "Reading not found." }, { status: 404 });

    const reading = rows[0] as {
      id: string; question: string; topic: string;
      cards: Array<{ id: string; name: string; position: string; orientation: string; keywords: string[] }>;
      interpretation: unknown;
    };

    const recent = await sql`
      SELECT
        COUNT(*) FILTER (WHERE f.reading_id = ${reading.id}::uuid)::int AS reading_count,
        COUNT(*)::int AS owner_count
      FROM followups f
      INNER JOIN readings r ON r.id = f.reading_id
      WHERE r.owner_token_hash = ${hashOwnerToken(owner.token)}
        AND f.created_at > NOW() - INTERVAL '1 hour'
    `;
    if (Number(recent[0]?.reading_count || 0) >= 8 || Number(recent[0]?.owner_count || 0) >= 20) {
      return NextResponse.json({ error: "Follow-up rate limit reached. Please try again later." }, { status: 429 });
    }

    const previousRows = await sql`
      SELECT question, answer
      FROM followups
      WHERE reading_id = ${reading.id}::uuid
      ORDER BY created_at DESC
      LIMIT 5
    `;
    const previousFollowups = [...previousRows].reverse().map(row => ({
      question: String(row.question),
      answer: row.answer
    }));

    const answer = await answerFollowup({
      question: reading.question,
      topic: reading.topic,
      language: input.data.language,
      cards: reading.cards,
      interpretation: reading.interpretation,
      previousFollowups,
      followupQuestion: input.data.question
    });
    if (!answer) return NextResponse.json({ error: "AI interpretation is not configured yet." }, { status: 503 });

    const followupId = randomUUID();
    const inserted = await sql`
      INSERT INTO followups (id, reading_id, question, answer)
      VALUES (
        ${followupId}::uuid,
        ${reading.id}::uuid,
        ${input.data.question},
        ${JSON.stringify(answer)}::jsonb
      )
      RETURNING id, reading_id, question, answer, created_at
    `;
    return NextResponse.json({ followup: inserted[0] }, { status: 201, headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    console.error("Arcana follow-up failed:", error);
    return NextResponse.json({ error: "Unable to answer this follow-up right now." }, { status: 500 });
  }
}
