import test from "node:test";
import assert from "node:assert/strict";
import { contactHref } from "../lib/contact-links";
import type { ContactLink } from "../lib/content/types";

const ig = (value: string): ContactLink => ({ id: "instagram", value });
const fb = (value: string): ContactLink => ({ id: "facebook", value });

test("http(s), mailto and tel values are kept as stored", () => {
  for (const v of ["https://instagram.com/me", "http://example.com/x", "mailto:a@b.co", "tel:+966500000000", "HTTPS://Example.com"]) {
    assert.equal(contactHref(ig(v)), v);
    assert.equal(contactHref(fb(v)), v);
  }
  assert.equal(contactHref(ig("  https://instagram.com/me  ")), "https://instagram.com/me");
});

test("instagram: a bare handle or @handle becomes an instagram.com link", () => {
  assert.equal(contactHref(ig("myhandle")), "https://instagram.com/myhandle");
  assert.equal(contactHref(ig("@my.handle_1")), "https://instagram.com/my.handle_1");
  assert.equal(contactHref(ig("  @myhandle ")), "https://instagram.com/myhandle");
});

test("facebook: a bare name becomes a facebook.com link", () => {
  assert.equal(contactHref(fb("my.page")), "https://facebook.com/my.page");
  assert.equal(contactHref(fb("my-page")), "https://facebook.com/my-page");
});

test("a profile address without the scheme gets https://", () => {
  assert.equal(contactHref(ig("instagram.com/me")), "https://instagram.com/me");
  assert.equal(contactHref(ig("www.instagram.com/me")), "https://www.instagram.com/me");
  assert.equal(contactHref(fb("facebook.com/me")), "https://facebook.com/me");
  assert.equal(contactHref(fb("m.facebook.com/me")), "https://m.facebook.com/me");
});

test("whatsapp and email are unchanged", () => {
  assert.equal(contactHref({ id: "whatsapp", value: "+966 50-000 0000" }), "https://wa.me/966500000000");
  assert.equal(contactHref({ id: "email", value: "a@b.co" }), "mailto:a@b.co");
});

test("no scheme and no usable handle: no link at all (never a wrong relative link)", () => {
  for (const v of ["", "   ", "my handle", "a/b", "@", "x".repeat(31), "//evil.com", "/\\evil.com"]) assert.equal(contactHref(ig(v)), null, JSON.stringify(v));
  assert.equal(contactHref(fb("my page")), null);
  assert.equal(contactHref(fb("x".repeat(51))), null);
});

test("dangerous schemes never become a link, even disguised with control characters", () => {
  for (const v of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "java\nscript:alert(1)", "java\tscript:alert(1)", "data:text/html,x", "vbscript:x", "file:///etc/passwd", "ftp://x"]) {
    assert.equal(contactHref(ig(v)), null, JSON.stringify(v));
    assert.equal(contactHref(fb(v)), null, JSON.stringify(v));
  }
});

test("site-relative values the API accepts are kept", () => {
  assert.equal(contactHref(ig("/links")), "/links");
  assert.equal(contactHref(fb("#contact")), "#contact");
  assert.equal(contactHref(ig("assets/x")), "assets/x");
});
