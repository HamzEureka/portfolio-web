import { youtubeId } from "./youtube";

/** A video link we know how to embed. `embed` is what the admin preview uses; `embedAutoplay` is what the site uses after the visitor taps play. */
export type VideoLink = {
  kind: "youtube" | "vimeo" | "drive";
  id: string;
  label: string;
  embed: string;
  embedAutoplay: string;
  /** A poster we can build without calling any API (YouTube only). */
  thumb: string | null;
};

const VIMEO_PATH = /^\/(?:channels\/[^/]+\/|groups\/[^/]+\/videos\/)?(\d{5,12})(?:\/([0-9a-f]{8,16}))?\/?$/i;
const VIMEO_PLAYER_PATH = /^\/video\/(\d{5,12})\/?$/;
const VIMEO_HASH = /^[0-9a-f]{8,16}$/i;
const DRIVE_FILE_PATH = /^\/file\/(?:u\/\d+\/)?d\/([\w-]{20,100})(?:\/|$)/;
const DRIVE_ID = /^[\w-]{20,100}$/;

function vimeo(id: string, hash: string | null): VideoLink {
  const base = `https://player.vimeo.com/video/${id}`;
  const h = hash && VIMEO_HASH.test(hash) ? hash : null;
  const embed = h ? `${base}?h=${h}` : base;
  return { kind: "vimeo", id, label: "Vimeo", embed, embedAutoplay: `${embed}${h ? "&" : "?"}autoplay=1&dnt=1`, thumb: null };
}

function drive(id: string): VideoLink {
  // Drive's preview player ignores autoplay, so the visitor taps play once more inside it.
  const embed = `https://drive.google.com/file/d/${id}/preview`;
  return { kind: "drive", id, label: "Google Drive", embed, embedAutoplay: embed, thumb: null };
}

/**
 * Recognises YouTube, Vimeo (public and unlisted) and Google Drive file links.
 * Returns null for anything else (a plain .mp4 URL, a Drive folder, a lookalike host, a non-http scheme).
 * Only validated ids ever reach the embed URL.
 */
export function parseVideoLink(link: string): VideoLink | null {
  if (typeof link !== "string" || !link.trim()) return null;
  let u: URL;
  try { u = new URL(link.trim()); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");

  const yt = youtubeId(link);
  if (yt) return {
    kind: "youtube", id: yt, label: "YouTube",
    embed: `https://www.youtube-nocookie.com/embed/${yt}`,
    embedAutoplay: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&playsinline=1&rel=0`,
    thumb: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`,
  };

  if (host === "vimeo.com") {
    const m = u.pathname.match(VIMEO_PATH);
    return m ? vimeo(m[1], m[2] ?? u.searchParams.get("h")) : null;
  }
  if (host === "player.vimeo.com") {
    const m = u.pathname.match(VIMEO_PLAYER_PATH);
    return m ? vimeo(m[1], u.searchParams.get("h")) : null;
  }

  if (host === "drive.google.com") {
    const m = u.pathname.match(DRIVE_FILE_PATH);
    if (m) return drive(m[1]);
    const id = u.pathname === "/open" || u.pathname === "/uc" ? u.searchParams.get("id") : null;
    return id && DRIVE_ID.test(id) ? drive(id) : null;
  }
  return null;
}

/** The links of one work in order: the main video, then the extra ones. Blanks and repeats are dropped. */
export function workSources(w: { video: string; video2?: string | null; video3?: string | null }): string[] {
  const out: string[] = [];
  for (const s of [w.video, w.video2, w.video3]) {
    const t = typeof s === "string" ? s.trim() : "";
    if (t && !out.includes(t)) out.push(t);
  }
  return out;
}

const fileType = (url: string): string => url.split(/[?#]/)[0].match(/\.(mp4|webm)$/i)?.[1].toUpperCase() ?? "Video";

/** Names for the server picker: YouTube, Vimeo, Google Drive or the file type (MP4). Two of one kind are numbered. */
export function serverLabels(sources: string[]): string[] {
  const base = sources.map((s) => parseVideoLink(s)?.label ?? fileType(s));
  return base.map((n, i) => (base.filter((x) => x === n).length > 1 ? `${n} ${base.slice(0, i + 1).filter((x) => x === n).length}` : n));
}

/** True for a file this site uploaded (Cloudinary, or the server's own disk): the admin may offer to delete it from storage. */
export function isUploadedFile(url: string): boolean {
  const u = typeof url === "string" ? url.trim() : "";
  return !parseVideoLink(u) && (/^https:\/\/res\.cloudinary\.com\/[^/]+\/(?:image|video)\/upload\//.test(u) || /^(?:https?:\/\/[^/]+)?\/uploads\/[a-z0-9-]+\.(?:jpg|jpeg|png|webp|gif|mp4|webm)$/.test(u));
}

/** What the admin sees above the link box. */
export const PROVIDERS: ReadonlyArray<{ kind: VideoLink["kind"]; label: string; placeholder: string; hint: string }> = [
  { kind: "youtube", label: "YouTube", placeholder: "https://youtu.be/…", hint: "الصق رابط الفيديو. الأفضل «غير مدرج» (Unlisted) أو عام." },
  { kind: "vimeo", label: "Vimeo", placeholder: "https://vimeo.com/…", hint: "الصق الرابط كاملاً. إن كان الفيديو غير مدرج فاحتفظ بالرمز الأخير في آخر الرابط." },
  { kind: "drive", label: "Google Drive", placeholder: "https://drive.google.com/file/d/…", hint: "رابط ملف فيديو وليس مجلداً، واجعل المشاركة «أي شخص لديه الرابط»." },
];
