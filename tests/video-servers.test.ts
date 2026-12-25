import test from "node:test";
import assert from "node:assert/strict";
import { workSources, serverLabels, isUploadedFile, parseVideoLink, pickerSources, cloudinaryPoster, closesPlayer } from "../lib/video-link";
import { PROVIDERS } from "../lib/admin/video-providers";
import { friendlyDeleteError, uploadKindForField } from "../lib/admin/upload";
import { AdminApiError, HttpAdminApi } from "../lib/admin/api";
import { templateFields, toWire, validateItem, blankItem, type Item } from "../lib/admin/schema";

const YT = "https://youtu.be/M7lc1UVf-VE";
const VM = "https://vimeo.com/123456789/abcdef1234";
const DR = "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view";
const FILE = "https://res.cloudinary.com/cld/video/upload/v1/portfolio/abcDEF123_-xyz.mp4";

test("workSources: main video first, then the extras; blanks, nulls and repeats dropped", () => {
  assert.deepEqual(workSources({ video: YT }), [YT]);
  assert.deepEqual(workSources({ video: YT, video2: VM, video3: DR }), [YT, VM, DR]);
  assert.deepEqual(workSources({ video: YT, video2: "", video3: null }), [YT]);
  assert.deepEqual(workSources({ video: YT, video2: `  ${YT} `, video3: VM }), [YT, VM]);
  assert.deepEqual(workSources({ video: "", video2: VM }), [VM]);
});

test("serverLabels: provider names, file type for uploads, numbered when a kind repeats", () => {
  assert.deepEqual(serverLabels([YT, VM, DR]), ["YouTube", "Vimeo", "Google Drive"]);
  assert.deepEqual(serverLabels([FILE, YT]), ["MP4", "YouTube"]);
  assert.deepEqual(serverLabels(["/assets/a.webm", VM]), ["WEBM", "Vimeo"]);
  assert.deepEqual(serverLabels([VM, "https://vimeo.com/987654321", YT]), ["Vimeo 1", "Vimeo 2", "YouTube"]);
  assert.deepEqual(serverLabels(["/assets/clip"]), ["Video"]);
});

test("isUploadedFile: only files this site uploaded, never a video link or a bundled asset", () => {
  assert.equal(isUploadedFile(FILE), true);
  assert.equal(isUploadedFile("https://res.cloudinary.com/cld/image/upload/v1/portfolio/abcDEF123.webp"), true);
  assert.equal(isUploadedFile("https://api.example.com/uploads/clip-1a2b3c.mp4"), true);
  assert.equal(isUploadedFile("/uploads/clip.mp4"), true);
  for (const no of ["", YT, VM, DR, "/assets/hero.mp4", "https://x.com/a.mp4", "https://res.cloudinary.com/cld/raw/upload/v1/portfolio/data-x", "/uploads/../x.mp4"]) assert.equal(isUploadedFile(no), false, no);
});

test("PROVIDERS cover the three links the site understands, with a hint each", () => {
  assert.deepEqual(PROVIDERS.map((p) => p.kind), ["youtube", "vimeo", "drive"]);
  for (const p of PROVIDERS) { assert.ok(p.hint.length > 10 && p.placeholder.startsWith("https://")); }
  assert.deepEqual([YT, VM, DR].map((l) => parseVideoLink(l)?.kind), ["youtube", "vimeo", "drive"]);
});

test("works: video2 and video3 are optional links the admin can fill, and empty ones are not sent", () => {
  const fields = templateFields("works");
  for (const n of ["video2", "video3"]) {
    const f = fields.find((x) => x.name === n);
    assert.ok(f && f.kind === "url" && f.optional, n);
    assert.equal(uploadKindForField("works", n), "video");
  }
  const blank = blankItem(fields, "w1");
  assert.equal("video2" in toWire("works", blank), false, "an empty extra link is left out of what the API receives");
  const ok = { ...blank, title: { ar: "ع" }, desc: { ar: "و" }, category: "social", video: YT, video2: VM } as Item;
  assert.deepEqual(validateItem("works", fields, ok), []);
  assert.ok(validateItem("works", fields, { ...ok, video2: "javascript:alert(1)" } as Item).length > 0);
  assert.equal(toWire("works", ok).video2, VM);
});

test("friendlyDeleteError: tells the admin what to do", () => {
  assert.match(friendlyDeleteError(409, ""), /حفظ التغييرات/);
  assert.match(friendlyDeleteError(422, ""), /ليس من الملفات/);
  assert.match(friendlyDeleteError(502, ""), /التخزين/);
  assert.match(friendlyDeleteError(null, ""), /تعذّر الاتصال/);
});

test("HttpAdminApi.deleteStoredFile posts the url and reports whether the file existed", async () => {
  const seen: any[] = [];
  const f = async (url: string, init: any) => { seen.push([init.method, url, init.headers.Authorization, init.body]); return { ok: true, status: 200, text: async () => "", json: async () => ({ ok: true, deleted: seen.length === 1 }) }; };
  const api = new HttpAdminApi("https://srv.test/api/", () => "tok", f as any);
  assert.deepEqual(await api.deleteStoredFile(FILE), { deleted: true });
  assert.deepEqual(await api.deleteStoredFile(FILE), { deleted: false });
  assert.deepEqual(seen[0], ["POST", "https://srv.test/api/media/delete-file", "Bearer tok", JSON.stringify({ url: FILE })]);
  const busy = async () => ({ ok: false, status: 409, text: async () => "still used", json: async () => ({}) });
  await assert.rejects(() => new HttpAdminApi("https://srv.test", () => "t", busy as any).deleteStoredFile(FILE), (e: any) => e instanceof AdminApiError && e.status === 409);
});

test("Drive links carry a direct file URL and the Drive page; other providers do not", () => {
  const d = parseVideoLink(DR);
  assert.equal(d?.direct, "https://drive.usercontent.google.com/download?id=1AbCdEfGhIjKlMnOpQrStUvWxYz012345&export=download&confirm=t");
  assert.equal(d?.page, DR);
  assert.equal(parseVideoLink(YT)?.direct, undefined);
  assert.equal(parseVideoLink(VM)?.direct, undefined);
});

test("pickerSources: nothing extra is sent to the browser for a single link", () => {
  assert.equal(pickerSources({ video: YT }), undefined);
  assert.equal(pickerSources({ video: YT, video2: YT }), undefined);
  assert.deepEqual(pickerSources({ video: YT, video2: VM }), [YT, VM]);
});

test("cloudinaryPoster: a still frame for our own uploads only", () => {
  assert.equal(cloudinaryPoster(FILE), "https://res.cloudinary.com/cld/video/upload/so_0,w_640,c_limit,q_auto/v1/portfolio/abcDEF123_-xyz.jpg");
  for (const no of [YT, DR, "/assets/a.mp4", "https://x.com/a.mp4", "https://res.cloudinary.com/cld/image/upload/v1/portfolio/a.webp", "https://res.cloudinary.com/cld/video/upload/f_auto/v1/portfolio/a.mp4"]) assert.equal(cloudinaryPoster(no), null, no);
});

test("closesPlayer: the muted auto-play started by scrolling leaves the open player alone", () => {
  const own = { muted: false };
  assert.equal(closesPlayer(own, own), false);
  assert.equal(closesPlayer({ muted: true }, own), false);
  assert.equal(closesPlayer({ muted: false }, own), true);
  assert.equal(closesPlayer({ muted: false }, null), true);
});
