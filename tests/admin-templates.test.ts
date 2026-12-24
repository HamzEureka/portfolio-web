import test from "node:test";
import assert from "node:assert/strict";
import { COLLECTION_TEMPLATES, templateItem, toWire, validateItem as clientValidate, type Item, type Field } from "../lib/admin/schema";
import { diffCollection } from "../lib/admin/diff";
import { fieldHint, fieldLabel } from "../lib/admin/upload";
import { collectionInfo, COLLECTION_INFO, mediaSlots, KNOWN_MEDIA } from "../lib/admin/upload";
import seed from "../content/seed.json";
import shared from "../contract/collections.json";

const sample = (f: Field) => (f.kind === "ltext" ? { ar: "نص" } : f.kind === "number" ? 5 : f.kind === "url" ? "/assets/a.mp4" : "x");

test("the templates equal contract/collections.json (derived from the API's validator), so «add» works after a section was emptied", () => {
  assert.deepEqual(Object.keys(COLLECTION_TEMPLATES).sort(), [...shared.names].sort());
  for (const name of shared.names) assert.deepEqual(COLLECTION_TEMPLATES[name], (shared.fields as Record<string, Field[]>)[name], name);
});

test("a filled template passes the browser validation for every collection", () => {
  for (const name of shared.names) {
    const id = name === "contact.links" ? "email" : "n1";
    const it: Item = { id }; for (const f of COLLECTION_TEMPLATES[name]) it[f.name] = name === "contact.links" ? "a@b.co" : sample(f);
    assert.deepEqual(clientValidate(name, COLLECTION_TEMPLATES[name], it), [], name);
  }
});

test("a fresh template item is shaped so the API accepts it once the required fields are filled (null badge etc.)", () => {
  const sk = templateItem("skills", "k1"); assert.equal(sk.badge, ""); assert.equal(sk.icon, "");
  const w = templateItem("works", "w1"); assert.equal(w.tag, null); assert.equal(w.poster, null); assert.deepEqual(w.title, { ar: "" });
});

test("every collection of the seed has help text, a group, and clear-all is refused only where the order form needs options", () => {
  for (const name of Object.keys(seed.collections)) { const i = collectionInfo(name); assert.ok(i.help && i.group !== "أخرى", name); }
  const locked = Object.entries(COLLECTION_INFO).filter(([, v]) => !v.canClear).map(([k]) => k).sort();
  assert.deepEqual(locked, ["brief.durations", "brief.projectTypes"]);
});

test("mediaSlots lists known slots even after they were deleted, and keeps unknown ones", () => {
  const cur = { "brand.logo": { id: "brand.logo", url: "/l.svg", type: "image" }, "extra.thing": { id: "extra.thing", url: "/e.png", type: "image" } };
  const s = mediaSlots(cur);
  assert.deepEqual(s.map((x) => x.id), [...KNOWN_MEDIA.map((k) => k.id), "extra.thing"]);
  assert.equal(s.find((x) => x.id === "about.photo")!.slot, null); assert.equal(s.find((x) => x.id === "brand.logo")!.slot!.url, "/l.svg");
  assert.equal(s.find((x) => x.id === "hero.video")!.kind, "video");
});

test("toWire leaves empty OPTIONAL fields out (the API refuses null there) and touches nothing else", () => {
  const pkg: Item = { id: "p1", name: { ar: "أ" }, price: { ar: "5" }, features: { ar: "ف" }, badge: { ar: "" }, note: null };
  assert.deepEqual(toWire("packages", pkg), { id: "p1", name: { ar: "أ" }, price: { ar: "5" }, features: { ar: "ف" } });
  const kept = { ...pkg, badge: { ar: "الأكثر طلباً" }, note: { ar: "", en: "per video" } };
  assert.deepEqual(toWire("packages", kept), kept);
  assert.deepEqual(toWire("skills", { id: "k", name: "x", percent: 5, badge: "", icon: "ae" }), { id: "k", name: "x", percent: 5, icon: "ae" });
  const w = templateItem("works", "w1");
  assert.deepEqual(toWire("works", w), Object.fromEntries(Object.entries(w).filter(([k]) => k !== "video2" && k !== "video3")), "tag and poster accept null, so they stay; the empty OPTIONAL extra links (video2, video3) are left out");
  assert.deepEqual(toWire("unknown", pkg), pkg); assert.equal(pkg.badge && (pkg.badge as { ar: string }).ar, "", "the input is not mutated");
});

test("an untouched package is not a change, even though the form now shows the optional fields", () => {
  const saved: Item[] = [{ id: "p1", name: { ar: "أ" }, price: { ar: "5" }, features: { ar: "ف" } }];
  const shown: Item[] = [{ ...saved[0], badge: { ar: "" }, note: { ar: "" } }];
  const norm = (a: Item[]) => a.map((i) => toWire("packages", i));
  assert.equal(diffCollection(norm(saved), norm(shown)).puts.length, 0);
  const edited: Item[] = [{ ...shown[0], badge: { ar: "الأكثر طلباً" } }];
  assert.deepEqual(diffCollection(norm(saved), norm(edited)).puts.map((p) => p.id), ["p1"]);
});

test("a new package starts with empty optional boxes and passes validation once name, price and features are filled", () => {
  const p = templateItem("packages", "p9"); assert.deepEqual(p.badge, { ar: "" }); assert.deepEqual(p.note, { ar: "" });
  const filled = { ...p, name: { ar: "ب" }, price: { ar: "50$" }, features: { ar: "ميزة" } };
  assert.deepEqual(clientValidate("packages", COLLECTION_TEMPLATES.packages, filled), []);
  assert.deepEqual(toWire("packages", filled), { id: "p9", name: { ar: "ب" }, price: { ar: "50$" }, features: { ar: "ميزة" } });
});

test("packages and order-form fields have plain Arabic labels and the risky ones have a hint", () => {
  assert.equal(fieldLabel("badge", "packages"), "شارة تمييز (مثال: الأكثر طلباً)"); assert.equal(fieldLabel("badge", "skills"), "الرمز");
  assert.equal(fieldLabel("name", "packages"), "اسم الباقة"); assert.equal(fieldLabel("price"), "السعر");
  assert.match(fieldLabel("value", "brief.projectTypes"), /واتساب/);
  assert.ok(fieldHint("packages", "features") && fieldHint("contact.links", "value") && fieldHint("works", "title") === "");
});
