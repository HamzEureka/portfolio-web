// Reads the site content from the API (GET /content). Pure logic with an injectable fetch, so it is unit tested without a network.
//
// Failure policy (deliberate): in production a failed read THROWS. Next then keeps serving the last good cached page.
// Returning the demo seed instead would replace the owner's real page with demo content whenever the free API host is asleep.
import seed from "@/content/seed.json";
import type { ContentData } from "./types";

export const CONTENT_TAG = "content";
/** Seconds the cached page is reused before Next checks again. A save in the admin refreshes it sooner (see app/api/revalidate). */
export const REVALIDATE_SECONDS = 60;

export interface LoadOptions {
  /** Base URL of the API, e.g. https://portfolio-api.onrender.com (no trailing slash needed). Unset: development fallback only. */
  apiBase: string | null | undefined;
  /** Skip every cache (admin pages must show what was just saved). */
  fresh?: boolean;
  /** Production never falls back to the seed unless this is true. */
  allowSeedFallback?: boolean;
  fetchImpl?: FetchContent;
  /** Per attempt, in ms. A free host can need about a minute to wake up, so the build waits longer than a visitor request would. */
  timeoutMs?: number;
  attempts?: number;
  sleep?: (ms: number) => Promise<void>;
}
export type FetchContent = (url: string, init: { signal: AbortSignal; cache?: "no-store"; next?: { revalidate: number; tags: string[] }; headers: Record<string, string> }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

export class ContentUnavailableError extends Error {}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Throws unless `v` has the three parts the pages rely on. */
export function asContentData(v: unknown): ContentData {
  if (!isObject(v) || !isObject(v.texts) || !isObject(v.media) || !isObject(v.collections)) throw new ContentUnavailableError("the API answered with an unexpected shape");
  return v as unknown as ContentData;
}

/** Texts added to the seed after the owner's data was saved are missing from the API; fill ONLY the missing keys, never overwrite an edit. */
export function withSeedTexts(data: ContentData): ContentData {
  return { ...data, texts: { ...(seed.texts as unknown as ContentData["texts"]), ...data.texts } };
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function loadContent(o: LoadOptions): Promise<ContentData> {
  const base = o.apiBase?.trim().replace(/\/+$/, "");
  if (!base) {
    if (o.allowSeedFallback) return withSeedTexts(structuredClone(seed) as unknown as ContentData);
    throw new ContentUnavailableError("CONTENT_API_URL is not set");
  }
  const doFetch = o.fetchImpl ?? (((u, i) => fetch(u, i as RequestInit)) as FetchContent);
  const attempts = o.attempts ?? 3, timeout = o.timeoutMs ?? 30_000, sleep = o.sleep ?? defaultSleep;
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    if (i) await sleep(1000 * 2 ** (i - 1));
    try {
      const res = await doFetch(`${base}/content`, {
        signal: AbortSignal.timeout(timeout), headers: { Accept: "application/json" },
        ...(o.fresh ? { cache: "no-store" as const } : { next: { revalidate: REVALIDATE_SECONDS, tags: [CONTENT_TAG] } }),
      });
      if (!res.ok) throw new ContentUnavailableError(`the API answered HTTP ${res.status}`);
      return withSeedTexts(asContentData(await res.json()));
    } catch (e) { last = e; }
  }
  if (o.allowSeedFallback) return withSeedTexts(structuredClone(seed) as unknown as ContentData);
  throw new ContentUnavailableError(`could not read the content after ${attempts} attempts: ${last instanceof Error ? last.message : String(last)}`);
}
