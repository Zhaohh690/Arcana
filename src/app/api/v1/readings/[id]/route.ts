import { NextResponse } from "next/server";
import { z } from "zod";
import { getSql, hashOwnerToken, ownerFromRequest } from "@/lib/db";

export const runtime = "nodejs";

const idSchema = z.string().uuid();

export async function GET(request: Request, context: { params: { id: string } }) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Reading history is not configured yet." }, { status: 503 });
  }
  const parsedId = idSchema.safeParse(context.params.id);
  if (!parsedId.success) return NextResponse.json({ error: "Reading not found." }, { status: 404 });

  const owner = ownerFromRequest(request);
  if (owner.isNew) return NextResponse.json({ error: "Reading not found." }, { status: 404 });

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT r.id, r.question, r.topic, r.cards, r.interpretation, r.ai_mode, r.created_at,
        COALESCE(
          json_agg(json_build_object(
            'id', f.id,
            'question', f.question,
            'answer', f.answer,
            'created_at', f.created_at
          ) ORDER BY f.created_at ASC) FILTER (WHERE f.id IS NOT NULL),
          '[]'::json
        ) AS followups
      FROM readings r
      LEFT JOIN followups f ON f.reading_id = r.id
      WHERE r.id = ${parsedId.data}::uuid
        AND r.owner_token_hash = ${hashOwnerToken(owner.token)}
      GROUP BY r.id
      LIMIT 1
    `;
    if (!rows.length) return NextResponse.json({ error: "Reading not found." }, { status: 404 });
    return NextResponse.json({ reading: rows[0] }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    console.error("Arcana reading lookup failed:", error);
    return NextResponse.json({ error: "Unable to load this reading." }, { status: 500 });
  }
}
