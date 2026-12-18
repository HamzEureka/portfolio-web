import type { ContactLink } from "./content/types";

// Turns a stored contact link into the href the public page renders. Pure, so it is unit-tested (tests/contact-links.test.ts).
// The API (portfolio-api portfolio-api/portfolio_api/validate.py _check_contact_link, same rules as lib/admin/validate.ts) accepts for instagram/facebook either an http(s)/mailto/tel
// URL or a scheme-less value ("myhandle", "@myhandle", "/x", "//host", ...). A scheme-less value used to be rendered as-is, i.e. a wrong RELATIVE link.
// This function never changes what is valid; it only decides how a stored value becomes a link, and returns null when no safe link can be built.

const CTRL = /[\u0000-\u0020\u007f-\u009f]/g;            // browsers ignore these inside a scheme ("java\nscript:")
const ALLOWED_SCHEME = /^(https?:|mailto:|tel:)/;
const ANY_SCHEME = /^[a-z][a-z0-9+.-]*:/;
const INSTAGRAM_HANDLE = /^[A-Za-z0-9._]{1,30}$/;
const FACEBOOK_NAME = /^[A-Za-z0-9.-]{1,50}$/;
const HOSTS = {
  instagram: /^(www\.)?instagram\.com\//i,
  facebook: /^((www|m)\.)?(facebook\.com|fb\.com)\//i,
} as const;
const ORIGIN = { instagram: "https://instagram.com/", facebook: "https://facebook.com/" } as const;

export function contactHref(l: ContactLink): string | null {
  const value = l.value.trim();
  if (l.id === "whatsapp") return "https://wa.me/" + value.replace(/\D/g, "");   // unchanged behaviour (whatever digits the value has)
  if (l.id === "email") return "mailto:" + value;                                   // unchanged
  if (!value) return null;
  const compact = value.replace(CTRL, "").toLowerCase();
  if (ALLOWED_SCHEME.test(compact)) return value;                                  // http(s), mailto, tel: as stored
  if (ANY_SCHEME.test(compact)) return null;                                       // javascript:, data:, vbscript:, file:, anything else
  if (value.startsWith("//") || value.startsWith("/\\")) return null;              // protocol-relative: never a social profile
  if (value.startsWith("/") || value.startsWith("#") || value.startsWith("assets/")) return value;   // site-relative, as the API allows
  if (HOSTS[l.id].test(value)) return "https://" + value;                           // "instagram.com/me" without the scheme
  const handle = value.replace(/^@/, "");
  const ok = l.id === "instagram" ? INSTAGRAM_HANDLE.test(handle) : FACEBOOK_NAME.test(handle);
  return ok ? ORIGIN[l.id] + handle : null;
}
