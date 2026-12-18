// Search and social metadata, built from the site content. Pure functions (no Next runtime), so they are unit tested.
import type { Metadata } from "next";
import type { Lang } from "./content/types";

export const SITE_LANGS: readonly Lang[] = ["ar", "en"];
const OTHER: Record<Lang, Lang> = { ar: "en", en: "ar" };
const LOCALE: Record<Lang, string> = { ar: "ar_AR", en: "en_US" };

/** The public address of the site (NEXT_PUBLIC_SITE_URL). Anything that is not a plain http(s) origin is ignored, so a typo cannot produce broken canonical links. */
export function siteOrigin(raw: string | null | undefined): string | null {
  try {
    const u = new URL((raw ?? "").trim());
    return (u.protocol === "https:" || u.protocol === "http:") && u.hostname ? u.origin : null;
  } catch { return null; }
}

export interface SeoInput {
  lang: Lang;
  origin: string | null;
  title: string;
  description: string;
  /** A social preview image (the `seo.image` media slot, else the hero poster). Relative URLs need an origin to be usable. */
  image: string | null;
}

/** An image URL that a social network can fetch: absolute, or relative with a known origin. */
export function shareableImage(url: string | null | undefined, origin: string | null): string | null {
  const u = (url ?? "").trim();
  if (!u) return null;
  if (/^https?:\/\//i.test(u)) return u;
  return origin && u.startsWith("/") && !u.startsWith("//") ? origin + u : null;
}

export function buildMetadata(i: SeoInput): Metadata {
  const image = shareableImage(i.image, i.origin);
  const other = OTHER[i.lang];
  return {
    ...(i.origin ? { metadataBase: new URL(i.origin) } : {}),
    title: i.title,
    ...(i.description ? { description: i.description } : {}),
    ...(i.origin ? { alternates: { canonical: `/${i.lang}`, languages: { ar: "/ar", en: "/en", "x-default": "/ar" } } } : {}),
    openGraph: {
      type: "website", title: i.title, ...(i.description ? { description: i.description } : {}), locale: LOCALE[i.lang], alternateLocale: [LOCALE[other]],
      ...(i.origin ? { url: `/${i.lang}` } : {}), ...(image ? { images: [{ url: image }] } : {}),
    },
    twitter: { card: image ? "summary_large_image" : "summary", title: i.title, ...(i.description ? { description: i.description } : {}), ...(image ? { images: [image] } : {}) },
  };
}

export interface PersonInput { name: string; jobTitle: string; description: string; origin: string | null; lang: Lang; image: string | null; links: Array<{ id: string; value: string }> }

/** schema.org Person for the owner. `sameAs` takes only real http(s) profile links (a WhatsApp number or an email is not a profile). */
export function buildPersonJsonLd(p: PersonInput): Record<string, unknown> {
  const sameAs = p.links.filter((l) => (l.id === "instagram" || l.id === "facebook") && /^https?:\/\//i.test(l.value.trim())).map((l) => l.value.trim());
  const image = shareableImage(p.image, p.origin);
  return {
    "@context": "https://schema.org", "@type": "Person", name: p.name,
    ...(p.jobTitle ? { jobTitle: p.jobTitle } : {}), ...(p.description ? { description: p.description } : {}),
    ...(p.origin ? { url: `${p.origin}/${p.lang}` } : {}), ...(image ? { image } : {}), ...(sameAs.length ? { sameAs } : {}),
  };
}

/** JSON for a <script type="application/ld+json">: "<" is escaped so content can never close the script tag. */
export const jsonLdScript = (data: unknown): string => JSON.stringify(data).replace(/</g, "\\u003c");

/** sitemap.xml entries (one per language, each pointing at its translation), or [] without a known origin. */
export function sitemapEntries(origin: string | null, now: Date): Array<{ url: string; lastModified: Date; alternates: { languages: Record<string, string> } }> {
  if (!origin) return [];
  const languages = Object.fromEntries(SITE_LANGS.map((l) => [l, `${origin}/${l}`]));
  return SITE_LANGS.map((l) => ({ url: `${origin}/${l}`, lastModified: now, alternates: { languages } }));
}

export function robotsRules(origin: string | null) {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }], ...(origin ? { sitemap: `${origin}/sitemap.xml`, host: origin } : {}) };
}
