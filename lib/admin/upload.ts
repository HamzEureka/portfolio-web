// Helpers for the friendly (non-technical) admin: upload checks, Arabic labels, human error messages. Pure functions, no DOM.
import type { Item } from "./schema";

export const DEFAULT_MAX_UPLOAD_MB = 100; // same default as the server (MAX_UPLOAD_MB)
export type UploadKind = "image" | "video";

const IMAGE_EXT = ["jpg", "jpeg", "png", "webp", "gif"];
const VIDEO_EXT = ["mp4", "webm"];
const extOf = (name: string) => (name.split(".").pop() ?? "").toLowerCase();

export const fmtMB = (bytes: number) => `${(bytes / 1048576).toFixed(bytes >= 10 * 1048576 ? 0 : 1)} ميغا`;

/** Returns an Arabic message when the file must not be uploaded, otherwise null. Mirrors the server allow-list (no SVG). */
export function checkUpload(file: { name: string; size: number }, kind: UploadKind, maxMB = DEFAULT_MAX_UPLOAD_MB): string | null {
  const ext = extOf(file.name), ok = kind === "video" ? VIDEO_EXT : IMAGE_EXT;
  if (!ok.includes(ext)) return kind === "video" ? "الملف ليس فيديو مدعوماً. استخدم MP4 أو WebM." : "الملف ليس صورة مدعومة. استخدم JPG أو PNG أو WEBP.";
  if (file.size <= 0) return "الملف فارغ.";
  if (file.size > maxMB * 1048576) return `الملف كبير (${fmtMB(file.size)}). الحد الأقصى ${maxMB} ميغا. قلّل حجمه ثم أعد المحاولة.`;
  return null;
}

/** Which collection fields get an "upload" button instead of a URL box. */
export function uploadKindForField(collection: string, field: string): UploadKind | null {
  if (collection !== "works") return null;
  return field === "video" || field === "video2" || field === "video3" ? "video" : field === "poster" ? "image" : null;
}

/** Fields the owner never needs to see. */
export const hiddenField = (_collection: string, field: string) => field === "order";

const COLLECTION_AR: Record<string, string> = {
  "about.paragraphs": "فقرات النبذة", "about.stats": "أرقام النبذة", skills: "المهارات", "works.categories": "أقسام الأعمال", works: "الأعمال",
  process: "مراحل العمل", testimonials: "آراء العملاء", "contact.links": "روابط التواصل",
  "brief.projectTypes": "نموذج الطلب: نوع المشروع", "brief.footage": "نموذج الطلب: اللقطات", "brief.platforms": "نموذج الطلب: المنصة",
  "brief.durations": "نموذج الطلب: المدة", "brief.budgets": "نموذج الطلب: الميزانية", packages: "الباقات",
};
export const collectionLabel = (n: string) => COLLECTION_AR[n] ?? n;

const FIELD_AR: Record<string, string> = {
  title: "العنوان", desc: "الوصف", tag: "الوسم", video: "الفيديو", video2: "رابط إضافي للفيديو: السيرفر الثاني (اختياري)", video3: "رابط إضافي للفيديو: السيرفر الثالث (اختياري)", poster: "صورة الغلاف", category: "القسم", text: "النص", name: "الاسم", role: "الصفة",
  label: "العنوان", cta: "نص الزر", n: "الرقم", percent: "النسبة %", badge: "الرمز", value: "القيمة",
  price: "السعر", features: "الميزات (سطر لكل ميزة)",
};
/** Labels that only make sense in one collection (a package "name" is not a skill "name"). They win over the general ones. */
const FIELD_AR_BY_COLLECTION: Record<string, Record<string, string>> = {
  packages: { name: "اسم الباقة", price: "السعر (مثال: 50$)", note: "ملاحظة تحت السعر (مثال: للفيديو الواحد)", badge: "شارة تمييز (مثال: الأكثر طلباً)", features: "المزايا (ميزة في كل سطر)" },
  "brief.projectTypes": { label: "الخدمة كما يراها الزائر", value: "نص الخدمة في رسالة الواتساب" },
  "brief.footage": { label: "الخيار كما يراه الزائر", value: "نصه في رسالة الواتساب" },
  "brief.platforms": { label: "المنصة كما يراها الزائر", value: "نصها في رسالة الواتساب" },
  "brief.durations": { label: "المدة كما يراها الزائر", value: "نصها في رسالة الواتساب" },
  "brief.budgets": { label: "الميزانية/السعر كما يراه الزائر", value: "نصها في رسالة الواتساب" },
  "contact.links": { value: "الرقم أو الرابط" },
};
export const fieldLabel = (name: string, collection?: string) => (collection && FIELD_AR_BY_COLLECTION[collection]?.[name]) || FIELD_AR[name] || name;

/** A short line under a field, only where it prevents a common mistake. */
const FIELD_HINT: Record<string, Record<string, string>> = {
  packages: { badge: "اتركها فارغة إن لم تُرد شارة. تظهر فوق بطاقة الباقة.", note: "اتركها فارغة إن لم تحتج. تظهر صغيرة تحت السعر.", features: "اكتب كل ميزة في سطر مستقل، بالعربي وبالإنجليزي." },
  "brief.projectTypes": { value: "هذا ما يصلك في واتساب عند اختيار الزائر لهذه الخدمة." },
  "brief.budgets": { value: "هذا ما يصلك في واتساب عند اختيار الزائر لهذا الخيار." },
  "contact.links": { value: "رقم الواتساب هنا هو الذي تصله طلبات الزوار من زر «إرسال عبر واتساب»." },
};
export const fieldHint = (collection: string, name: string): string => FIELD_HINT[collection]?.[name] ?? "";

const TEXT_GROUP_AR: Record<string, string> = {
  hero: "الصفحة الرئيسية", about: "النبذة", skills: "المهارات", works: "الأعمال", process: "مراحل العمل", testimonials: "آراء العملاء", review: "نموذج الرأي",
  contact: "التواصل", brief: "نموذج الطلب", nav: "القائمة العلوية", meta: "عنوان الصفحة", splash: "الشاشة الأولى", footer: "أسفل الصفحة", brand: "الهوية", share: "المشاركة",
};
export const textGroup = (key: string) => TEXT_GROUP_AR[key.split(/[.[]/)[0]] ?? "أخرى";

const MEDIA_AR: Record<string, string> = {
  "brand.logo": "الشعار", "about.photo": "صورتك في النبذة", "contact.avatar": "صورتك في التواصل", "hero.poster": "صورة خلفية الصفحة الرئيسية", "hero.video": "فيديو خلفية الصفحة الرئيسية",
};
export const mediaLabel = (id: string) => MEDIA_AR[id] ?? id;

/** A readable name for an item (instead of its internal id). */
export function itemTitle(it: Item): string {
  for (const k of ["title", "name", "label", "text"]) { const v = it[k] as { ar?: unknown } | string | undefined; const s = typeof v === "string" ? v : typeof v?.ar === "string" ? v.ar : ""; if (s.trim()) return s.trim().slice(0, 60); }
  return String(it.id);
}

/** Turn a server/network error into one plain Arabic sentence. */
export function friendlyError(status: number | null, raw: string): string {
  if (status === null) return "تعذّر الاتصال بالسيرفر. تأكد أنه يعمل وأن الإنترنت متاح ثم أعد المحاولة.";
  if (status === 401 || status === 403) return "كلمة السر غير صحيحة.";
  if (status === 413) return "الملف أكبر من الحجم المسموح.";
  if (status === 415 || (status === 422 && /type|ext|format/i.test(raw))) return "نوع الملف غير مدعوم، أو الملف تالف.";
  if (status === 422) return "بعض البيانات غير صحيحة. راجع الحقول الملوّنة.";
  if (status === 429) return "محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.";
  if (status >= 500) return "حدث خطأ في السيرفر. أعد المحاولة بعد قليل.";
  return `تعذّر الحفظ (${status}).`;
}

/** Messages for "delete the old file from storage". 409 = the saved site still points to it. */
export function friendlyDeleteError(status: number | null, raw: string): string {
  if (status === 409) return "الملف ما زال مستخدماً في الموقع. اضغط «حفظ التغييرات» أولاً حتى يُزال منه، ثم احذفه.";
  if (status === 422) return "هذا الملف ليس من الملفات التي رفعها الموقع، فلا يمكن حذفه من هنا.";
  if (status === 502) return "تعذّر الوصول إلى التخزين الآن. أعد المحاولة بعد قليل.";
  return friendlyError(status, raw);
}

// ---------- media slots the site knows about (so a deleted one can be added back) ----------
export interface KnownMedia { id: string; kind: UploadKind; label: string; hint: string }
export const KNOWN_MEDIA: KnownMedia[] = [
  { id: "brand.logo", kind: "image", label: "الشعار", hint: "يظهر في أعلى الموقع وأسفله. إذا حذفته يختفي الشعار فقط." },
  { id: "about.photo", kind: "image", label: "صورتك في النبذة", hint: "إذا حذفتها يبقى نص النبذة بدون صورة." },
  { id: "contact.avatar", kind: "image", label: "صورتك في التواصل", hint: "إذا حذفتها تبقى أيقونات التواصل بدون صورة في المنتصف." },
  { id: "hero.poster", kind: "image", label: "صورة خلفية الصفحة الرئيسية", hint: "تظهر قبل تشغيل الفيديو أو إذا لم يوجد فيديو." },
  { id: "seo.image", kind: "image", label: "صورة المشاركة (واتساب وفيسبوك وتويتر)", hint: "تظهر عند مشاركة رابط موقعك. المقاس المناسب 1200×630. إن لم تضعها تُستخدم صورة الهيرو." },
  { id: "hero.video", kind: "video", label: "فيديو خلفية الصفحة الرئيسية", hint: "إذا حذفته تبقى الصورة فقط." },
];
/** Known slots first (in a fixed order), then any extra slot found in the data. A deleted slot is still listed, marked as empty. */
export function mediaSlots(current: Record<string, { id: string; url: string; type: string; alt?: string }>): Array<KnownMedia & { slot: { id: string; url: string; type: "image" | "video"; alt?: string } | null }> {
  const known = KNOWN_MEDIA.map((k) => { const m = current[k.id]; return { ...k, slot: m ? { ...m, type: (m.type === "video" ? "video" : "image") as "image" | "video" } : null }; });
  const extra = Object.values(current).filter((m) => !KNOWN_MEDIA.some((k) => k.id === m.id)).map((m) => ({ id: m.id, kind: (m.type === "video" ? "video" : "image") as UploadKind, label: mediaLabel(m.id), hint: "", slot: { ...m, type: (m.type === "video" ? "video" : "image") as "image" | "video" } }));
  return [...known, ...extra];
}

// ---------- what each collection controls on the site ----------
export interface CollectionInfo { group: string; help: string; canClear: boolean }
export const COLLECTION_GROUPS = ["الأعمال", "عنّي", "الخدمات والطلب", "آراء العملاء", "التواصل", "خيارات نموذج الطلب"] as const;
export const COLLECTION_INFO: Record<string, CollectionInfo> = {
  "works.categories": { group: "الأعمال", help: "كل قسم له غلاف على الموقع. قسم بلا أعمال لا يظهر.", canClear: true },
  works: { group: "الأعمال", help: "إذا حذفت كل الأعمال يختفي قسم الأعمال من الموقع.", canClear: true },
  "about.paragraphs": { group: "عنّي", help: "فقرات قسم النبذة.", canClear: true },
  "about.stats": { group: "عنّي", help: "الأرقام الصغيرة بجانب النبذة.", canClear: true },
  skills: { group: "عنّي", help: "إذا حذفت كل المهارات يختفي قسم المهارات.", canClear: true },
  process: { group: "الخدمات والطلب", help: "قسم «مسار العمل معي». إذا حذفت كل المراحل يختفي القسم من الموقع.", canClear: true },
  packages: { group: "الخدمات والطلب", help: "إذا حذفت كل الباقات يختفي قسم الباقات ويظهر بدلاً منه زر «اطلب عرض سعر».", canClear: true },
  testimonials: { group: "آراء العملاء", help: "إذا حذفت كل الآراء يختفي شريط الآراء (يبقى زر «أضف رأيك»).", canClear: true },
  "contact.links": { group: "التواصل", help: "الأيقونات حول صورتك. رقم الواتساب يُستخدم في زر الطلب عبر واتساب.", canClear: true },
  "brief.projectTypes": { group: "خيارات نموذج الطلب", help: "نموذج الطلب يحتاج خياراً واحداً على الأقل هنا.", canClear: false },
  "brief.footage": { group: "خيارات نموذج الطلب", help: "اختياري في النموذج.", canClear: true },
  "brief.platforms": { group: "خيارات نموذج الطلب", help: "اختياري في النموذج.", canClear: true },
  "brief.durations": { group: "خيارات نموذج الطلب", help: "نموذج الطلب يحتاج خياراً واحداً على الأقل هنا.", canClear: false },
  "brief.budgets": { group: "خيارات نموذج الطلب", help: "اختياري في النموذج.", canClear: true },
};
export const collectionInfo = (n: string): CollectionInfo => COLLECTION_INFO[n] ?? { group: "أخرى", help: "", canClear: true };
