import { createHash, randomBytes } from "crypto";

export const inviteDays = 7;

export function createToken() {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function getInviteExpiry() {
  return new Date(Date.now() + inviteDays * 24 * 60 * 60 * 1000);
}
