import { NextResponse } from "next/server";
import { getSql, hashOwnerToken, ownerFromRequest } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Reading history is not configured yet." }, { status: 503 });
  }

  const owner = ownerFromRequest(request);
  if (owner.isNew) return NextResponse.json({ readings: [] });

  try {
    const sql = getSql();
    const readings = await sql`
      SELECT id, question, topic, cards, interpretation, ai_mode, created_at
      FROM readings
      WHERE owner_token_hash = ${hashOwnerToken(owner.token)}
      ORDER BY created_at DESC
      LIMIT 50
    `;
    return NextResponse.json({ readings });
  } catch (error) {
    console.error("Arcana history lookup failed:", error);
    return NextResponse.json({ error: "Unable to load reading history." }, { status: 500 });
  }
}
