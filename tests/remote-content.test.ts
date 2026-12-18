import test from "node:test";
import assert from "node:assert/strict";
import seed from "../content/seed.json";
import { loadContent, asContentData, withSeedTexts, ContentUnavailableError, CONTENT_TAG, REVALIDATE_SECONDS, type FetchContent } from "../lib/content/remote";
import { isAuthorizedRevalidate } from "../lib/revalidate-auth";

const doc = () => ({ texts: { "hero.title": { ar: "عنوان محفوظ" } }, media: {}, collections: { packages: [] } });
const ok = (body: unknown, status = 200) => ({ ok: status < 300, status, json: async () => body });
const nosleep = async () => {};

test("a good answer is returned, cached with the content tag, and the seed only fills MISSING texts", async () => {
  const seen: Array<{ url: string; init: Parameters<FetchContent>[1] }> = [];
  const f: FetchContent = async (url, init) => { seen.push({ url, init }); return ok(doc()); };
  const d = await loadContent({ apiBase: "https://api.example.com/", fetchImpl: f });
  assert.equal(seen[0].url, "https://api.example.com/content");
  assert.deepEqual(seen[0].init.next, { revalidate: REVALIDATE_SECONDS, tags: [CONTENT_TAG] });
  assert.equal(seen[0].init.cache, undefined);
  assert.deepEqual(d.texts["hero.title"], { ar: "عنوان محفوظ" }, "the owner's edit is never overwritten by the seed");
  assert.ok(d.texts["nav.about"], "a text the owner never saved comes from the seed");
  assert.deepEqual(d.collections.packages, [], "an emptied section stays empty");
});

test("fresh reads skip every cache", async () => {
  let init: Parameters<FetchContent>[1] | undefined;
  await loadContent({ apiBase: "https://a.b", fresh: true, fetchImpl: async (_u, i) => { init = i; return ok(doc()); } });
  assert.equal(init!.cache, "no-store"); assert.equal(init!.next, undefined);
});

test("production never returns the demo seed when the API fails: it throws so Next keeps the last good page", async () => {
  for (const f of [async () => ok({}, 500), async () => { throw new Error("down"); }, async () => ok({ texts: {} }), async () => ok([])] as FetchContent[])
    await assert.rejects(loadContent({ apiBase: "https://a.b", fetchImpl: f, attempts: 2, sleep: nosleep }), ContentUnavailableError);
  await assert.rejects(loadContent({ apiBase: undefined }), /CONTENT_API_URL is not set/);
  await assert.rejects(loadContent({ apiBase: "  " }), ContentUnavailableError);
});

test("it retries (a free host needs a minute to wake) with a growing pause, then succeeds", async () => {
  let calls = 0; const pauses: number[] = [];
  const d = await loadContent({ apiBase: "https://a.b", attempts: 3, sleep: async (ms) => { pauses.push(ms); }, fetchImpl: async () => { if (++calls < 3) throw new Error("cold"); return ok(doc()); } });
  assert.equal(calls, 3); assert.deepEqual(pauses, [1000, 2000]); assert.ok(d.texts["hero.title"]);
});

test("development may fall back to the seed, explicitly", async () => {
  const none = await loadContent({ apiBase: undefined, allowSeedFallback: true });
  assert.deepEqual(none.collections.packages.length, seed.collections.packages.length);
  const down = await loadContent({ apiBase: "https://a.b", allowSeedFallback: true, attempts: 1, sleep: nosleep, fetchImpl: async () => { throw new Error("x"); } });
  assert.ok(down.texts["hero.title"]);
});

test("asContentData and withSeedTexts do not mutate their input", () => {
  const input = doc(); const before = JSON.stringify(input);
  withSeedTexts(asContentData(input)); assert.equal(JSON.stringify(input), before);
  for (const bad of [null, 5, "x", { texts: {}, media: {} }, { texts: [], media: {}, collections: {} }]) assert.throws(() => asContentData(bad), ContentUnavailableError);
});

test("revalidate secret: constant-time compare, refuses missing, short and wrong secrets", () => {
  const secret = "s".repeat(20);
  assert.equal(isAuthorizedRevalidate(secret, secret), true);
  for (const [given, expected] of [[null, secret], ["", secret], ["x", secret], [secret, undefined], [secret, ""], ["short", "short"], [secret + "x", secret]] as const)
    assert.equal(isAuthorizedRevalidate(given, expected), false, `${given} vs ${expected}`);
});
