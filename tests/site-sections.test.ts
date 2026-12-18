import test from "node:test";
import assert from "node:assert/strict";
import { visibleSections } from "../lib/site-sections";
const full = { paragraphs: 3, stats: 3, photo: true, skills: 4, workGroups: 1, process: 5, packages: 3, testimonials: 4 };
test("full content shows every section", () => assert.deepEqual(visibleSections(full), { about: true, skills: true, work: true, process: true, packages: true, testi: true }));
test("deleting all of a collection hides only its section", () => {
  assert.equal(visibleSections({ ...full, packages: 0 }).packages, false);
  assert.equal(visibleSections({ ...full, process: 0 }).process, false);
  assert.equal(visibleSections({ ...full, workGroups: 0 }).work, false);
  assert.equal(visibleSections({ ...full, testimonials: 0 }).testi, false);
  assert.equal(visibleSections({ ...full, skills: 0 }).skills, false);
  assert.equal(visibleSections({ ...full, packages: 0 }).process, true);
});
test("about stays while there is text, numbers or the photo; hides when all three are gone", () => {
  assert.equal(visibleSections({ ...full, paragraphs: 0, stats: 0 }).about, true);
  assert.equal(visibleSections({ ...full, photo: false }).about, true);
  assert.equal(visibleSections({ ...full, paragraphs: 0, stats: 0, photo: false }).about, false);
});
