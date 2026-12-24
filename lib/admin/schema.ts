// STATUS: UNVERIFIED (Claude proposal). Field schemas inferred from the seed itself, so a new collection/field needs no admin code.
import { safeUrl, validEmail, validId, validWhatsapp, validateLText } from "./validate";

export type FieldKind = "ltext" | "text" | "url" | "number" | "email" | "whatsapp";
/** `optional`: the API accepts the key being ABSENT but never null, so an empty value must be left out of what is sent (see toWire). */
export interface Field { name: string; kind: FieldKind; nullable: boolean; optional?: boolean }
export type Item = { id: string } & Record<string, unknown>;

const URL_FIELDS = new Set(["video", "video2", "video3", "poster", "url"]);
const isL = (v: unknown) => !!v && typeof v === "object" && typeof (v as { ar?: unknown }).ar === "string";

export function inferFields(items: Item[]): Field[] {
  const names: string[] = []; for (const it of items) for (const k of Object.keys(it)) if (k !== "id" && !names.includes(k)) names.push(k);
  return names.map((name) => {
    const vals = items.map((i) => i[name]);
    const nullable = vals.some((v) => v === null || v === undefined);
    const sample = vals.find((v) => v !== null && v !== undefined);
    const kind: FieldKind = isL(sample) ? "ltext" : typeof sample === "number" ? "number" : URL_FIELDS.has(name) ? "url" : sample === undefined && name === "tag" ? "ltext" : typeof sample === "string" ? "text" : sample === undefined && URL_FIELDS.has(name) ? "url" : "text";
    return { name, kind, nullable };
  });
}
/** contact.links.value is an email, a phone or a URL depending on the link id. */
export const kindForItem = (collection: string, f: Field, item: Item): FieldKind =>
  collection === "contact.links" && f.name === "value" ? (item.id === "email" ? "email" : item.id === "whatsapp" ? "whatsapp" : "url") : f.kind;

export interface FieldError { field: string; message: string }
export function validateItem(collection: string, fields: Field[], item: Item): FieldError[] {
  const errs: FieldError[] = [];
  if (!validId(String(item.id ?? ""))) errs.push({ field: "id", message: "id: letters, digits, - _ (max 64)" });
  for (const f of fields) {
    const v = item[f.name], kind = kindForItem(collection, f, item);
    if (v === null || v === undefined || v === "") { if (!f.nullable && kind !== "ltext") errs.push({ field: f.name, message: "required" }); continue; }
    let m: string | null = null;
    if (kind === "ltext") m = validateLText(v);
    else if (kind === "number") m = typeof v === "number" && Number.isFinite(v) ? null : "must be a number";
    else if (typeof v !== "string") m = "must be text";
    else if (kind === "url") m = safeUrl(v) ? null : "unsafe or invalid URL";
    else if (kind === "email") m = validEmail(v) ? null : "invalid email";
    else if (kind === "whatsapp") m = validWhatsapp(v) ? null : "invalid phone number";
    if (m) errs.push({ field: f.name, message: m });
  }
  return errs;
}
export function blankItem(fields: Field[], id: string): Item {
  const it: Item = { id };
  for (const f of fields) it[f.name] = f.kind === "ltext" ? { ar: "" } : f.kind === "number" ? 0 : f.nullable ? null : "";
  return it;
}

// ---------- templates: what a NEW item looks like when the collection is empty (e.g. after «delete the whole section») ----------
const T = (name: string, kind: FieldKind, nullable = false, optional = false): Field => ({ name, kind, nullable, optional });
const BRIEF_FIELDS = [T("value", "text"), T("label", "ltext")];
/** Mirrors contract/collections.json, which the API repository derives from its validator (tests/admin-templates.test.ts checks this file against it). */
export const COLLECTION_TEMPLATES: Record<string, Field[]> = {
  "about.paragraphs": [T("text", "ltext")],
  "about.stats": [T("n", "text"), T("label", "ltext")],
  skills: [T("name", "text"), T("percent", "number"), T("badge", "text", true, true), T("icon", "text", true, true)],
  "works.categories": [T("label", "ltext"), T("cta", "ltext")],
  works: [T("category", "text"), T("order", "number"), T("title", "ltext"), T("desc", "ltext"), T("tag", "ltext", true), T("video", "url"), T("poster", "url", true), T("video2", "url", true, true), T("video3", "url", true, true)],
  process: [T("title", "ltext"), T("text", "ltext")],
  testimonials: [T("text", "ltext"), T("name", "ltext"), T("role", "ltext")],
  "contact.links": [T("value", "text")],
  "brief.projectTypes": BRIEF_FIELDS, "brief.footage": BRIEF_FIELDS, "brief.platforms": BRIEF_FIELDS, "brief.durations": BRIEF_FIELDS, "brief.budgets": BRIEF_FIELDS,
  packages: [T("name", "ltext"), T("price", "ltext"), T("features", "ltext"), T("badge", "ltext", true, true), T("note", "ltext", true, true)],
};
export const templateFields = (collection: string): Field[] => COLLECTION_TEMPLATES[collection] ?? [];

const isEmptyValue = (f: Field, v: unknown): boolean =>
  v === null || v === undefined || v === "" || (f.kind === "ltext" && isL(v) && !(v as { ar: string }).ar && !(v as { en?: string }).en);
/** The item as the API wants it: an OPTIONAL field that is empty is left out (the API refuses null there), everything else is untouched. */
export function toWire(collection: string, item: Item): Item {
  const out: Item = { ...item };
  for (const f of templateFields(collection)) if (f.optional && isEmptyValue(f, out[f.name])) delete out[f.name];
  return out;
}
/** Optional text fields start as "" (the server rejects null there); optional ltext/url fields start as null. */
export function templateItem(collection: string, id: string): Item {
  const it: Item = { id };
  for (const f of templateFields(collection)) it[f.name] = f.kind === "ltext" ? (f.nullable && !f.optional ? null : { ar: "" }) : f.kind === "number" ? 0 : f.nullable && f.kind === "url" ? null : "";
  return it;
}
