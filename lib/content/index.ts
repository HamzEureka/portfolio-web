import { loadContent } from "./remote";
import { MemoryStore, type ContentStore } from "./store";
import type { Lang, LText } from "./types";

export * from "./types";
export * from "./store";

/** Server-side address of the API. `CONTENT_API_URL` wins; the public base is the fallback so one variable is enough on small setups. */
const apiBase = () => process.env.CONTENT_API_URL || process.env.NEXT_PUBLIC_API_BASE;

/**
 * The site content as a read-only store (every write goes to the API from the admin, never from here).
 * Public pages use the cached read; admin pages pass `fresh` to see what was just saved.
 */
export async function getStore(opts: { fresh?: boolean } = {}): Promise<ContentStore> {
  const data = await loadContent({ apiBase: apiBase(), fresh: opts.fresh, allowSeedFallback: process.env.NODE_ENV !== "production" || process.env.ALLOW_SEED_FALLBACK === "1" });
  return new MemoryStore(data);
}

/** Pick the string for a language, falling back to Arabic. */
export const tr = (t: LText | null | undefined, lang: Lang): string => (t ? (lang === "en" ? t.en ?? t.ar : t.ar) : "");
