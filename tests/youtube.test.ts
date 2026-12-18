import test from "node:test";
import assert from "node:assert/strict";
import { youtubeId } from "../lib/youtube";

test("youtubeId accepts watch, short, shorts links", () => {
  for (const l of ["https://youtu.be/M7lc1UVf-VE?si=x", "https://www.youtube.com/watch?v=M7lc1UVf-VE", "https://youtube.com/shorts/M7lc1UVf-VE"]) assert.equal(youtubeId(l), "M7lc1UVf-VE", l);
});
test("youtubeId rejects files and lookalike hosts", () => {
  for (const l of ["", "/assets/a.mp4", "https://youtube.com.evil.com/watch?v=M7lc1UVf-VE", "javascript:alert(1)"]) assert.equal(youtubeId(l), null, l);
});
