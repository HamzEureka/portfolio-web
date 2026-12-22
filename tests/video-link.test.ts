import test from "node:test";
import assert from "node:assert/strict";
import { parseVideoLink } from "../lib/video-link";

const DRIVE_ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345";

test("YouTube links keep working and give a thumbnail", () => {
  const v = parseVideoLink("https://youtu.be/M7lc1UVf-VE?si=x");
  assert.equal(v?.kind, "youtube");
  assert.equal(v?.embed, "https://www.youtube-nocookie.com/embed/M7lc1UVf-VE");
  assert.equal(v?.thumb, "https://i.ytimg.com/vi/M7lc1UVf-VE/hqdefault.jpg");
  assert.match(v?.embedAutoplay ?? "", /autoplay=1/);
});

test("Vimeo public links", () => {
  for (const l of ["https://vimeo.com/123456789", "https://www.vimeo.com/123456789?share=copy", "https://vimeo.com/channels/staffpicks/123456789", "https://player.vimeo.com/video/123456789"]) {
    const v = parseVideoLink(l);
    assert.equal(v?.kind, "vimeo", l);
    assert.equal(v?.embed, "https://player.vimeo.com/video/123456789", l);
    assert.equal(v?.thumb, null, l);
  }
});

test("Vimeo unlisted links keep their hash", () => {
  for (const l of ["https://vimeo.com/123456789/abcdef1234", "https://vimeo.com/123456789?h=abcdef1234", "https://player.vimeo.com/video/123456789?h=abcdef1234"]) {
    const v = parseVideoLink(l);
    assert.equal(v?.embed, "https://player.vimeo.com/video/123456789?h=abcdef1234", l);
    assert.equal(v?.embedAutoplay, "https://player.vimeo.com/video/123456789?h=abcdef1234&autoplay=1&dnt=1", l);
  }
  assert.equal(parseVideoLink("https://vimeo.com/123456789")?.embedAutoplay, "https://player.vimeo.com/video/123456789?autoplay=1&dnt=1");
});

test("Google Drive file links", () => {
  for (const l of [`https://drive.google.com/file/d/${DRIVE_ID}/view?usp=sharing`, `https://drive.google.com/file/d/${DRIVE_ID}/preview`, `https://drive.google.com/file/u/0/d/${DRIVE_ID}/view`, `https://drive.google.com/open?id=${DRIVE_ID}`, `https://drive.google.com/uc?id=${DRIVE_ID}&export=download`]) {
    const v = parseVideoLink(l);
    assert.equal(v?.kind, "drive", l);
    assert.equal(v?.embed, `https://drive.google.com/file/d/${DRIVE_ID}/preview`, l);
  }
});

test("rejects folders, files, lookalike hosts and unsafe schemes", () => {
  for (const l of [
    "", "   ", "/assets/a.mp4", "https://x.com/a.mp4", "javascript:alert(1)", "data:text/html,x", "ftp://vimeo.com/123456789",
    "https://vimeo.com.evil.com/123456789", "https://evilvimeo.com/123456789", "https://vimeo.com/", "https://vimeo.com/about", "https://vimeo.com/12",
    "https://player.vimeo.com/video/abc", "https://drive.google.com/drive/folders/" + DRIVE_ID, "https://drive.google.com/file/d/short/view",
    "https://drive.google.com.evil.com/file/d/" + DRIVE_ID, "https://docs.google.com/file/d/" + DRIVE_ID + "/view",
    "https://youtube.com.evil.com/watch?v=M7lc1UVf-VE",
  ]) assert.equal(parseVideoLink(l), null, l);
  assert.equal(parseVideoLink(null as unknown as string), null);
});

test("ids can never inject into the embed URL", () => {
  const v = parseVideoLink("https://vimeo.com/123456789?h=abcdef12%22onload%3Dx");
  assert.equal(v?.embed, "https://player.vimeo.com/video/123456789");
});
