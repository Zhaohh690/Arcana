import { randomInt, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { interpretReading } from "@/lib/ai/interpretation";
import { attachOwnerCookie, getSql, hashOwnerToken, ownerFromRequest } from "@/lib/db";

export const runtime = "nodejs";

const inputSchema = z.object({
  question: z.string().trim().max(600).default(""),
  topic: z.enum(["Personal growth", "Love", "Career", "Decision"]).default("Personal growth"),
  language: z.enum(["zh", "en"]).default("zh")
});

const major = [
  ["The Fool", ["beginnings", "trust", "possibility"]], ["The Magician", ["initiative", "focus", "creation"]],
  ["The High Priestess", ["intuition", "stillness", "inner wisdom"]], ["The Empress", ["nurturing", "abundance", "creativity"]],
  ["The Emperor", ["structure", "stability", "leadership"]], ["The Hierophant", ["tradition", "learning", "values"]],
  ["The Lovers", ["connection", "choice", "alignment"]], ["The Chariot", ["willpower", "direction", "momentum"]],
  ["Strength", ["courage", "patience", "compassion"]], ["The Hermit", ["reflection", "solitude", "guidance"]],
  ["Wheel of Fortune", ["cycles", "change", "timing"]], ["Justice", ["truth", "balance", "accountability"]],
  ["The Hanged Man", ["pause", "surrender", "new perspective"]], ["Death", ["ending", "transition", "renewal"]],
  ["Temperance", ["moderation", "integration", "harmony"]], ["The Devil", ["attachment", "patterns", "awareness"]],
  ["The Tower", ["disruption", "revelation", "release"]], ["The Star", ["hope", "healing", "inspiration"]],
  ["The Moon", ["uncertainty", "dreams", "intuition"]], ["The Sun", ["joy", "clarity", "vitality"]],
  ["Judgement", ["awakening", "reckoning", "renewal"]], ["The World", ["completion", "wholeness", "achievement"]]
] as const;
const ranks = ["Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Page", "Knight", "Queen", "King"];
const suits = [{ key: "Wands", words: ["inspiration", "energy", "ambition"] }, { key: "Cups", words: ["emotion", "connection", "intuition"] }, { key: "Swords", words: ["thought", "truth", "communication"] }, { key: "Pentacles", words: ["resources", "work", "stability"] }];
const deck = [
  ...major.map((c, i) => ({ id: "MAJ-" + String(i).padStart(2,"0"), name: c[0], keywords: [...c[1]] })),
  ...suits.flatMap(suit => ranks.map((rank, i) => ({ id: suit.key.slice(0,3).toUpperCase() + "-" + String(i+1).padStart(2,"0"), name: rank + " of " + suit.key, keywords: [...suit.words] })))
];

export async function GET(request: Request) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ readings: [], persistence: "not_configured" });
  }

  const owner = ownerFromRequest(request);
  if (owner.isNew) return NextResponse.json({ readings: [], persistence: "ready" }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });

  try {
    const sql = getSql();
    const readings = await sql`
      SELECT id, question, topic, cards, interpretation, ai_mode, created_at
      FROM readings
      WHERE owner_token_hash = ${hashOwnerToken(owner.token)}
      ORDER BY created_at DESC
      LIMIT 50
    `;
    return NextResponse.json({ readings, persistence: "ready" }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    console.error("Arcana history lookup failed:", error);
    return NextResponse.json({ error: "Unable to load reading history." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check your question and topic." }, { status: 400 });

  const pool = [...deck];
  const positions = ["Past", "Present", "Future"];
  const cards = positions.map(position => {
    const index = randomInt(pool.length);
    const [card] = pool.splice(index, 1);
    return { ...card, position, orientation: randomInt(2) === 0 ? "upright" : "reversed" };
  });

  let interpretation = null;
  let ai_mode: "live" | "unconfigured" | "fallback" = "unconfigured";
  const aiConfigured = Boolean(process.env.AI_BASE_URL && process.env.AI_API_KEY && process.env.AI_MODEL);
  if (aiConfigured) {
    try {
      interpretation = await interpretReading({
        question: parsed.data.question,
        topic: parsed.data.topic,
        language: parsed.data.language,
        cards
      });
      ai_mode = interpretation ? "live" : "fallback";
    } catch (error) {
      console.error("Arcana interpretation failed:", error);
      ai_mode = "fallback";
    }
  }

  const readingId = randomUUID();
  let persistence: "saved" | "not_configured" | "unavailable" = "not_configured";
  let owner: ReturnType<typeof ownerFromRequest> | null = null;

  if (process.env.DATABASE_URL) {
    owner = ownerFromRequest(request);
    try {
      const sql = getSql();
      await sql`
        INSERT INTO readings (
          id, owner_token_hash, question, topic, cards, interpretation, ai_mode
        ) VALUES (
          ${readingId}::uuid,
          ${hashOwnerToken(owner.token)},
          ${parsed.data.question},
          ${parsed.data.topic},
          ${JSON.stringify(cards)}::jsonb,
          ${interpretation ? JSON.stringify(interpretation) : null}::jsonb,
          ${ai_mode}
        )
      `;
      persistence = "saved";
    } catch (error) {
      console.error("Arcana reading persistence failed:", error);
      persistence = "unavailable";
    }
  }

  const response = NextResponse.json({
    reading_id: readingId,
    question: parsed.data.question,
    topic: parsed.data.topic,
    cards,
    interpretation,
    ai_mode,
    persistence,
    message: interpretation ? "Your reading is ready." : "Your cards are drawn. AI interpretation is not available yet."
  });
  return owner && persistence === "saved"
    ? attachOwnerCookie(response, owner.token, owner.isNew)
    : response;
}
