// Media slots: replace, add back, or delete (profile photo, logo, hero video...). A deleted slot is simply not shown on the site.
"use client";
import { useState, type ChangeEvent } from "react";
import type { MediaSlot } from "@/lib/content";
import { safeUrl } from "@/lib/admin/validate";
import { mediaSlots } from "@/lib/admin/upload";
import { useAdmin } from "./AdminShell";
import { PageHead, UploadField } from "./fields";

export default function MediaApp({ data }: { data: Record<string, MediaSlot> }) {
  const { api, disabled, run, setStatus } = useAdmin();
  const [media, setMedia] = useState(data);
  const slots = mediaSlots(media);

  async function remove(id: string, label: string) {
    if (!window.confirm(`حذف «${label}» من الموقع؟ يمكنك رفع غيره لاحقاً.`)) return;
    const ok = await run(`حذف ${label}`, (a) => a.deleteMedia(id));
    if (ok) setMedia((cur) => { const n = { ...cur }; delete n[id]; return n; });
  }

  return (
    <>
      <PageHead title="الصور والفيديو" lead="غيّر الصور والفيديوهات الأساسية للموقع أو احذفها. اختر الملف وسيُرفع ويُحفظ مباشرة." />
      <div className="adm-grid">
        {slots.map((s) => {
          const bad = s.slot ? !safeUrl(s.slot.url) : false;
          return (
            <section className="adm-card" key={s.id}>
              <div className="adm-card-head"><h3>{s.label}</h3><span className={`adm-chip ${s.slot ? "adm-chip-ok" : "adm-chip-off"}`}>{s.slot ? "ظاهر في الموقع" : "محذوف"}</span></div>
              {s.hint && <p className="adm-hint">{s.hint}</p>}
              <UploadField kind={s.kind} url={s.slot?.url ?? ""} api={api} disabled={disabled} label={s.slot ? (s.kind === "video" ? "استبدال الفيديو" : "استبدال الصورة") : (s.kind === "video" ? "رفع فيديو" : "رفع صورة")}
                onUploaded={async (url) => {
                  const next: MediaSlot = { ...(s.slot ?? { id: s.id, type: s.kind }), id: s.id, type: s.kind, url };
                  setMedia((cur) => ({ ...cur, [s.id]: next }));
                  if (api) await api.putMedia(next);
                  setStatus({ kind: "ok", msg: `تم الحفظ: ${s.label}` });
                }} />
              {s.slot && s.kind === "image" && (
                <label className="adm-field">وصف الصورة (اختياري، للقارئ الصوتي)
                  <span className="adm-inline">
                    <input value={s.slot.alt ?? ""} onChange={(e: ChangeEvent<HTMLInputElement>) => setMedia({ ...media, [s.id]: { ...(s.slot as MediaSlot), alt: e.target.value } })} />
                    <button type="button" className="adm-ghost" disabled={disabled || bad} onClick={() => run(s.label, (a) => a.putMedia(media[s.id]))}>حفظ الوصف</button>
                  </span>
                </label>
              )}
              {s.slot && <div className="adm-actions"><button type="button" className="adm-danger" disabled={disabled} onClick={() => remove(s.id, s.label)}>حذف {s.kind === "video" ? "الفيديو" : "الصورة"}</button></div>}
            </section>
          );
        })}
      </div>
    </>
  );
}
