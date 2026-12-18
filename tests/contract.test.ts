// The browser validators and the API (Python) validators must not disagree dangerously. Cases were recorded from the API's
// validators (contract/validation-cases.json, the same file lives in the API repository).
//  - URL and key/id rules: exact equality (a security rule, and an admin must be able to save what the API accepts).
//  - everything else: the browser may be looser (the API checks again) but must NEVER reject what the API accepts.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as cv from "../lib/admin/validate";
import { COLLECTION_TEMPLATES, validateItem as clientValidateItem } from "../lib/admin/schema";
import { validateReview as browserReview } from "../lib/review";
import { validateContact as browserContact } from "../lib/contact";

interface Case { fn: string; args: unknown[]; valid: boolean }
const cases: Case[] = JSON.parse(readFileSync("contract/validation-cases.json", "utf8")).cases;
const arg = (a: unknown) => (a && typeof a === "object" && "$undef" in (a as object) ? undefined : a);
const of = (fn: string) => cases.filter((c) => c.fn === fn).map((c) => ({ args: c.args.map(arg), valid: c.valid }));

test("the recorded corpus is big enough to mean something", () => assert.ok(cases.length > 1000));

test("safeUrl: same verdict as the API on every string case (up to the API's 2000-character cap)", () => {
  for (const c of of("safeUrl")) { const u = c.args[0]; if (typeof u !== "string" || u.length > 2000) continue; assert.equal(cv.safeUrl(u), c.valid, JSON.stringify(u)); }
});
test("validKey / validId: same verdict as the API on every string case", () => {
  for (const c of of("validKey")) { const k = c.args[0]; if (typeof k !== "string" || k.length > 120) continue; assert.equal(cv.validKey(k), c.valid, JSON.stringify(k)); }
  for (const c of of("validId")) { const k = c.args[0]; if (typeof k !== "string") continue; assert.equal(cv.validId(k), c.valid, JSON.stringify(k)); }
});
test("validateLText: never rejects what the API accepts", () => {
  for (const c of of("validateLText")) if (c.valid) assert.equal(cv.validateLText(c.args[0]), null, JSON.stringify(c.args[0]).slice(0, 80));
});
test("collection items: the browser form validation never rejects an item the API accepts", () => {
  let checked = 0;
  for (const c of of("validateItem")) {
    if (!c.valid) continue;
    const [name, item] = c.args as [string, Record<string, unknown>, string];
    // Known, intended difference: the API also accepts a bare social handle ("myhandle"), but the form asks for a link, because a bare word
    // becomes a broken relative link on the page. Everything else must agree.
    if (name === "contact.links" && ["instagram", "facebook"].includes(String(item.id)) && !/^[a-z][a-z0-9+.-]*:|^\//i.test(String(item.value))) continue;
    assert.deepEqual(clientValidateItem(name, COLLECTION_TEMPLATES[name], item as never), [], `${name} ${JSON.stringify(item).slice(0, 90)}`); checked++;
  }
  assert.ok(checked > 30);
});
// The forms trim every field before validating (components/ContactFormHandler.tsx, ReviewDialog), and so does the API, so the corpus is trimmed too.
const trimmed = (v: unknown) => String(v ?? "").trim();
test("review and contact forms: never reject what the API accepts", () => {
  for (const c of of("validateReview")) { const f = c.args[0] as Record<string, unknown>; if (c.valid && f && typeof f.name === "string" && typeof f.text === "string") assert.equal(browserReview({ name: trimmed(f.name), role: trimmed(f.role), text: trimmed(f.text), website: "" }), null, JSON.stringify(f)); }
  for (const c of of("validateContact")) { const f = c.args[0] as Record<string, unknown>; if (c.valid && f && typeof f.name === "string") assert.equal(browserContact({ name: trimmed(f.name), email: trimmed(f.email), msg: trimmed(f.msg), website: "" }), null, JSON.stringify(f)); }
});
