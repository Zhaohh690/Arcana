import { NextResponse } from "next/server";

const major = [
  "The Fool","The Magician","The High Priestess","The Empress","The Emperor","The Hierophant","The Lovers","The Chariot","Strength","The Hermit","Wheel of Fortune","Justice","The Hanged Man","Death","Temperance","The Devil","The Tower","The Star","The Moon","The Sun","Judgement","The World"
];
const ranks = ["Ace","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Page","Knight","Queen","King"];
const suits = ["Wands","Cups","Swords","Pentacles"];
const cards = [
  ...major.map((name, i) => ({ id: "MAJ-" + String(i).padStart(2,"0"), name, arcana: "major" })),
  ...suits.flatMap(suit => ranks.map((rank, i) => ({ id: suit.slice(0,3).toUpperCase() + "-" + String(i+1).padStart(2,"0"), name: rank + " of " + suit, arcana: "minor", suit })))
];

export async function GET() {
  return NextResponse.json({ count: cards.length, cards });
}
