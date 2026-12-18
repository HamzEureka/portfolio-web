import { createHash, timingSafeEqual } from "node:crypto";

/** Constant-time check of the shared secret sent by the API after a save. Both sides are hashed so the lengths always match. */
export function isAuthorizedRevalidate(provided: string | null, expected: string | undefined): boolean {
  if (!expected || expected.length < 16 || !provided) return false;
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(provided), h(expected));
}
