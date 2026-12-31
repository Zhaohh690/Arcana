import { createHash, randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not configured");
  return neon(url);
}

export function ownerFromRequest(request: Request) {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\\s*)arcana_owner=([a-f0-9]{64})(?:;|$)/);
  if (match) return { token: match[1], isNew: false };

  return { token: randomBytes(32).toString("hex"), isNew: true };
}

export function hashOwnerToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function attachOwnerCookie(response: Response, token: string, isNew: boolean) {
  if (!isNew) return response;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append(
    "Set-Cookie",
    `arcana_owner=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${secure}`
  );
  return response;
}
