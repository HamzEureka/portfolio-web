// Small form pieces shared by the admin pages.
"use client";
import { useState, type ChangeEvent } from "react";
import type { LText } from "@/lib/content";
import { parseVideoLink } from "@/lib/video-link";
import { AdminApiError, type AdminApi } from "@/lib/admin/api";
import { checkUpload, friendlyError, DEFAULT_MAX_UPLOAD_MB, type UploadKind } from "@/lib/admin/upload";

export const MAX_MB = Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_MB) || DEFAULT_MAX_UPLOAD_MB;

export function LTextInput({ value, onChange }: { value: LText; onChange: (v: LText) => void }) {
  return (
    <div className="adm-ltext">
      <textarea dir="rtl" lang="ar" value={value.ar} placeholder="بالعربي" onChange={(e: ChangeEvent<HTMLTextAreaElement>) => onChange({ ...value, ar: e.target.value })} aria-label="بالعربي" />
      <textarea dir="ltr" lang="en" value={value.en ?? ""} placeholder="English (اختياري)" onChange={(e: ChangeEvent<HTMLTextAreaElement>) => onChange({ ar: value.ar, ...(e.target.value ? { en: e.target.value } : {}) })} aria-label="English" />
    </div>
  );
}

export function Preview({ url, kind }: { url: string; kind: UploadKind }) {
  if (!url) return <div className="adm-empty">لا يوجد ملف</div>;
  const link = kind === "video" ? parseVideoLink(url) : null;
  if (link) return <iframe className="adm-prev" title={`معاينة ${link.label}`} src={link.embed} allowFullScreen />;
  return kind === "video"
    ? <video className="adm-prev" src={url} controls preload="metadata" muted playsInline />
    : <img className="adm-prev" src={url} alt="" />;
}

/** One button that picks a file, uploads it with a progress bar, and hands back the new URL. */
export function UploadField({ kind, url, api, disabled, onUploaded, label, allowLink }: {
  kind: UploadKind; url: string; api: AdminApi | null; disabled: boolean; label: string; allowLink?: boolean; onUploaded: (url: string) => void | Promise<void>;
}) {
  const [pct, setPct] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const uploading = pct !== null;
  const [link, setLink] = useState("");
  async function saveLink() {
    if (!parseVideoLink(link)) { setMsg({ ok: false, text: "هذا ليس رابط فيديو صحيحاً من YouTube أو Vimeo أو Google Drive. تأكد أنه رابط ملف فيديو وليس مجلداً." }); return; }
    try { await onUploaded(link.trim()); setLink(""); setMsg({ ok: true, text: "أُضيف الرابط. اضغط «حفظ التغييرات» ليظهر في الموقع." }); }
    catch (err) { setMsg({ ok: false, text: friendlyError(err instanceof AdminApiError ? err.status : null, (err as Error).message) }); }
  }
  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f || !api) return;
    const bad = checkUpload(f, kind, MAX_MB);
    if (bad) { setMsg({ ok: false, text: bad }); return; }
    setMsg(null); setPct(0);
    try {
      const r = api.uploadWithProgress ? await api.uploadWithProgress(f, f.name, setPct) : await api.uploadMedia(f, f.name);
      await onUploaded(r.url);
      setMsg({ ok: true, text: "تم الرفع." });
    } catch (err) { setMsg({ ok: false, text: friendlyError(err instanceof AdminApiError ? err.status : null, (err as Error).message) }); }
    finally { setPct(null); }
  }
  const pc = Math.round((pct ?? 0) * 100);
  return (
    <div className="adm-upload">
      <Preview url={url} kind={kind} />
      {allowLink && kind === "video" && (
        <div>
          <input type="url" dir="ltr" value={link} disabled={disabled || uploading} placeholder="https://youtu.be/… أو vimeo.com/… أو drive.google.com/file/d/…" aria-label="رابط الفيديو" onChange={(e) => setLink(e.target.value)} />
          <button type="button" className="adm-solid" disabled={disabled || uploading || !link.trim()} onClick={saveLink}>استخدام الرابط</button>
          <small className="adm-hint">الصق رابط YouTube أو Vimeo أو Google Drive، أو ارفع ملفاً. في Drive اجعل الملف «أي شخص لديه الرابط»، وفي YouTube/Vimeo اختر «غير مدرج» أو عام.</small>
        </div>
      )}
      <label className={`adm-solid adm-filebtn${disabled || uploading ? " is-off" : ""}`}>
        {uploading ? "جارٍ الرفع…" : label}
        <input type="file" hidden disabled={disabled || uploading} accept={kind === "video" ? "video/mp4,video/webm" : "image/jpeg,image/png,image/webp,image/gif"} onChange={pick} />
      </label>
      {uploading && <div className="adm-progress" role="progressbar" aria-valuenow={pc} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pc}%` }} /><span>{pc}%</span></div>}
      {uploading && <small className="adm-hint">لا تغلق الصفحة حتى ينتهي الرفع.</small>}
      {msg && <small className={msg.ok ? "adm-ok" : "adm-err"} role="status">{msg.text}</small>}
      <small className="adm-hint">الحد الأقصى {MAX_MB} ميغا.</small>
    </div>
  );
}

/** Page title block used at the top of every admin page. */
export function PageHead({ title, lead, children }: { title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <header className="adm-page-head">
      <div><h1>{title}</h1>{lead && <p className="adm-lead">{lead}</p>}</div>
      {children && <div className="adm-page-actions">{children}</div>}
    </header>
  );
}
