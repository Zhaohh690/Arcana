import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "arcana",
    version: "0.1.0",
    ai_configured: Boolean(process.env.AI_BASE_URL && process.env.AI_API_KEY && process.env.AI_MODEL),
    database_configured: Boolean(process.env.DATABASE_URL)
  });
}
