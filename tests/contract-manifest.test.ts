// contract/CONTRACT.sha256 pins the two shared contract files. They are copies from the portfolio-api repository (the source of truth):
// if this fails, the files and the manifest must be re-copied from there (never edit them here), then run ../scripts/check-contract-sync.sh.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const FILES = ["collections.json", "validation-cases.json"];
// `sha256sum` format: "<64 hex>  <file name>" per line.
const manifest = new Map<string, string>(
  readFileSync("contract/CONTRACT.sha256", "utf8").split(/\r?\n/).filter((l) => l.trim()).map((l) => {
    const m = /^([0-9a-f]{64}) [ *](.+)$/.exec(l.trim());
    assert.ok(m, `bad manifest line: ${l}`);
    return [m[2], m[1]] as [string, string];
  }),
);

test("the manifest lists exactly the shared contract files", () => assert.deepEqual([...manifest.keys()].sort(), [...FILES].sort()));

for (const name of FILES) {
  test(`${name} matches contract/CONTRACT.sha256`, () => {
    const actual = createHash("sha256").update(readFileSync(`contract/${name}`)).digest("hex");
    assert.equal(actual, manifest.get(name), `${name} differs from the manifest: re-copy the contract from portfolio-api`);
  });
}
