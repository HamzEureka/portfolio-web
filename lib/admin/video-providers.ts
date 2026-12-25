// Admin-only: kept out of lib/video-link.ts so these texts are not shipped to the public page.
import type { VideoLink } from "../video-link";

/** What the admin sees above the link box. */
export const PROVIDERS: ReadonlyArray<{ kind: VideoLink["kind"]; label: string; placeholder: string; hint: string }> = [
  { kind: "youtube", label: "YouTube", placeholder: "https://youtu.be/…", hint: "الصق رابط الفيديو. الأفضل «غير مدرج» (Unlisted) أو عام." },
  { kind: "vimeo", label: "Vimeo", placeholder: "https://vimeo.com/…", hint: "الصق الرابط كاملاً. إن كان الفيديو غير مدرج فاحتفظ بالرمز الأخير في آخر الرابط." },
  { kind: "drive", label: "Google Drive", placeholder: "https://drive.google.com/file/d/…", hint: "رابط ملف فيديو وليس مجلداً، واجعل المشاركة «أي شخص لديه الرابط»." },
];
