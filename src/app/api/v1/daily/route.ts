import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { attachOwnerCookie, ownerFromRequest } from "@/lib/db";

export const runtime = "nodejs";

const major = [
  "The Fool","The Magician","The High Priestess","The Empress","The Emperor","The Hierophant",
  "The Lovers","The Chariot","Strength","The Hermit","Wheel of Fortune","Justice",
  "The Hanged Man","Death","Temperance","The Devil","The Tower","The Star","The Moon",
  "The Sun","Judgement","The World"
];
const ranks = ["Ace","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Page","Knight","Queen","King"];
const suits = ["Wands","Cups","Swords","Pentacles"];
const deck = [
  ...major.map((name, index) => ({ id: "MAJ-" + String(index).padStart(2, "0"), name })),
  ...suits.flatMap(suit => ranks.map((rank, index) => ({
    id: suit.slice(0, 3).toUpperCase() + "-" + String(index + 1).padStart(2, "0"),
    name: rank + " of " + suit
  })))
];

const reflections: Record<string, string[]> = {
  zh: ["今天，什么值得你投入更多觉察？", "今天有什么旧习惯可以尝试松开？", "今天你可以采取哪一个小行动？"],
  en: ["What deserves more of your attention today?", "What old pattern could you gently release today?", "What small action can you take today?"]
};

export async function GET(request: Request) {
  const owner = ownerFromRequest(request);
  const url = new URL(request.url);
  const language = url.searchParams.get("language") === "en" ? "en" : "zh";
  const timezone = url.searchParams.get("timezone") || "UTC";
  let date: string;
  try {
    date = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  } catch {
    return NextResponse.json({ error: "Invalid timezone." }, { status: 400 });
  }
  const digest = createHash("sha256").update(owner.token + ":" + date).digest();
  const cardIndex = digest.readUInt32BE(0) % deck.length;
  const card = deck[cardIndex];
  const orientation = digest[4] % 2 === 0 ? "upright" : "reversed";
  const reflectionIndex = digest[5] % reflections[language].length;
  const response = NextResponse.json({
    date, timezone, card: { ...card, orientation },
    reflection: reflections[language][reflectionIndex],
    message: language === "en"
      ? "Your personal card for today. Take it as a prompt for reflection, not a prediction."
      : "这是你今天的专属提示牌。请把它当作自我反思的线索，而不是对未来的确定预言。"
  }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  return attachOwnerCookie(response, owner.token, owner.isNew);
}
