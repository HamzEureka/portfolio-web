import test from "node:test";
import assert from "node:assert/strict";
import { siteOrigin, shareableImage, buildMetadata, buildPersonJsonLd, jsonLdScript, sitemapEntries, robotsRules } from "../lib/seo";

const O = "https://yossef.example";
const base = { lang: "ar" as const, origin: O, title: "يوسف — مونتير", description: "وصف", image: "/assets/og.jpg" };

test("siteOrigin accepts only plain http(s) origins", () => {
  assert.equal(siteOrigin(" https://a.com/path/?x=1 "), "https://a.com");
  assert.equal(siteOrigin("http://localhost:3000"), "http://localhost:3000");
  for (const bad of [undefined, null, "", "a.com", "javascript:alert(1)", "ftp://a.com", "https://", "//a.com"]) assert.equal(siteOrigin(bad), null, String(bad));
});

test("shareableImage: absolute stays, relative needs an origin, protocol-relative and junk are dropped", () => {
  assert.equal(shareableImage("https://cdn.x/y.jpg", null), "https://cdn.x/y.jpg");
  assert.equal(shareableImage("/assets/og.jpg", O), `${O}/assets/og.jpg`);
  for (const [u, o] of [["/assets/og.jpg", null], ["//evil.com/x.jpg", O], ["javascript:x", O], ["", O], [null, O], ["assets/og.jpg", O]] as const) assert.equal(shareableImage(u, o), null, String(u));
});

test("metadata: title, description, canonical + hreflang, Open Graph and Twitter", () => {
  const m = buildMetadata(base);
  assert.equal(m.title, base.title); assert.equal(m.description, "وصف");
  assert.deepEqual(m.alternates, { canonical: "/ar", languages: { ar: "/ar", en: "/en", "x-default": "/ar" } });
  assert.equal(String(m.metadataBase), O + "/");
  assert.deepEqual((m.openGraph as { images: unknown }).images, [{ url: `${O}/assets/og.jpg` }]);
  assert.equal((m.openGraph as { locale: string }).locale, "ar_AR"); assert.deepEqual((m.openGraph as { alternateLocale: string[] }).alternateLocale, ["en_US"]);
  assert.equal((m.twitter as { card: string }).card, "summary_large_image");
  assert.equal((buildMetadata({ ...base, lang: "en" }).openGraph as { locale: string }).locale, "en_US");
});

test("metadata without an origin or description or image stays valid and makes no broken promises", () => {
  const m = buildMetadata({ ...base, origin: null, description: "", image: "/assets/og.jpg" });
  assert.equal(m.alternates, undefined); assert.equal(m.metadataBase, undefined); assert.equal("description" in m, false);
  assert.equal((m.openGraph as { images?: unknown }).images, undefined, "a relative image without an origin cannot be fetched by a social network");
  assert.equal((m.twitter as { card: string }).card, "summary");
});

test("Person JSON-LD: only real profile links in sameAs, no empty fields", () => {
  const j = buildPersonJsonLd({ name: "يوسف", jobTitle: "مونتير", description: "", origin: O, lang: "en", image: null,
    links: [{ id: "instagram", value: "https://instagram.com/x" }, { id: "facebook", value: "myhandle" }, { id: "whatsapp", value: "+963988" }, { id: "email", value: "a@b.co" }] });
  assert.deepEqual(j, { "@context": "https://schema.org", "@type": "Person", name: "يوسف", jobTitle: "مونتير", url: `${O}/en`, sameAs: ["https://instagram.com/x"] });
});

test("jsonLdScript cannot be broken out of with </script>", () => {
  const s = jsonLdScript({ name: "</script><script>alert(1)</script>" });
  assert.equal(s.includes("</script>"), false); assert.equal(s.includes("<"), false);
  assert.equal(JSON.parse(s).name, "</script><script>alert(1)</script>");
});

test("sitemap lists each language with its translations; robots hides admin and api and points to the sitemap", () => {
  const e = sitemapEntries(O, new Date("2026-11-23"));
  assert.deepEqual(e.map((x) => x.url), [`${O}/ar`, `${O}/en`]); assert.deepEqual(e[0].alternates.languages, { ar: `${O}/ar`, en: `${O}/en` });
  assert.deepEqual(sitemapEntries(null, new Date()), []);
  const r = robotsRules(O); assert.deepEqual(r.rules[0].disallow, ["/admin", "/api/"]); assert.equal(r.sitemap, `${O}/sitemap.xml`);
  assert.equal("sitemap" in robotsRules(null), false);
});
