// Messages from the contact form and reviews from the review form. Nothing is published automatically.
"use client";
import { useEffect, useState } from "react";
import type { InboxMessage, InboxReview } from "@/lib/admin/api";
import { newId } from "@/lib/admin/diff";
import { timeAgoAr } from "@/lib/admin/time";
import { errText, useAdmin } from "./AdminShell";
import { PageHead } from "./fields";

export default function InboxApp({ testimonialIds }: { testimonialIds: string[] }) {
  const { api, hasServer, token, run, disabled } = useAdmin();
  const [data, setData] = useState<{ reviews: InboxReview[]; messages: InboxMessage[] } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [tab, setTab] = useState<"messages" | "reviews">("messages");
  const [added, setAdded] = useState<string[]>([]);
  const [ids, setIds] = useState(testimonialIds);
  const [now] = useState(() => Date.now());

  async function load() {
    if (!api || !token) return;
    try { setData(await api.listInbox()); setErr(null); } catch (e) { setErr(errText(e)); }
  }
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [api, token]);

  async function dropMessage(m: InboxMessage) {
    if (!window.confirm(`حذف رسالة «${m.name}»؟`)) return;
    if (await run("حذف الرسالة", (a) => a.deleteMessage(m.id))) setData((d) => d && { ...d, messages: d.messages.filter((x) => x.id !== m.id) });
  }
  async function dropReview(r: InboxReview) {
    if (!window.confirm(`حذف رأي «${r.name}»؟`)) return;
    if (await run("حذف الرأي", (a) => a.deleteReview(r.id))) setData((d) => d && { ...d, reviews: d.reviews.filter((x) => x.id !== r.id) });
  }
  async function publishReview(r: InboxReview) {
    const id = newId("t", ids);
    const ok = await run("إضافة الرأي إلى آراء العملاء", (a) => a.putItem("testimonials", { id, text: { ar: r.text }, name: { ar: r.name }, role: { ar: r.role } }));
    if (ok) { setIds([...ids, id]); setAdded([...added, r.id]); }
  }

  const gate = !hasServer ? "السيرفر غير مربوط بالموقع." : !token ? "اكتب كلمة السر في القائمة الجانبية ثم اضغط «تحقق»." : null;
  const msgs = data?.messages.slice().reverse() ?? [], revs = data?.reviews.slice().reverse() ?? [];
  return (
    <>
      <PageHead title="الرسائل والآراء" lead="رسائل نموذج «تواصل معي» وآراء الزوار. لا يُنشر شيء تلقائياً: أنت تقرر ما يظهر في الموقع.">
        <button type="button" className="adm-ghost" onClick={load} disabled={!token}>↻ تحديث</button>
      </PageHead>
      {gate && <p className="adm-empty-box">{gate}</p>}
      {!gate && err && <p className="adm-note adm-note-err" role="alert">{err}</p>}
      {!gate && !err && !data && <p className="adm-empty-box">جارٍ التحميل…</p>}
      {!gate && data && (
        <>
          <div className="adm-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === "messages"} onClick={() => setTab("messages")}>الرسائل <span className="adm-count">{data.messages.length}</span></button>
            <button type="button" role="tab" aria-selected={tab === "reviews"} onClick={() => setTab("reviews")}>الآراء <span className="adm-count">{data.reviews.length}</span></button>
          </div>
          {tab === "messages" && (msgs.length === 0 ? <p className="adm-empty-box">لا رسائل.</p> : msgs.map((m) => (
            <article className="adm-card" key={m.id}>
              <div className="adm-card-head"><h3>{m.name}</h3><small className="adm-hint">{timeAgoAr(m.at, now)}</small></div>
              <p className="adm-pre">{m.msg}</p>
              <div className="adm-actions"><a className="adm-ghost" href={`mailto:${m.email}`}>{m.email}</a><button type="button" className="adm-danger" disabled={disabled} onClick={() => dropMessage(m)}>حذف</button></div>
            </article>
          )))}
          {tab === "reviews" && (revs.length === 0 ? <p className="adm-empty-box">لا آراء.</p> : revs.map((r) => (
            <article className="adm-card" key={r.id}>
              <div className="adm-card-head"><h3>{r.name}{r.role ? <small className="adm-hint"> · {r.role}</small> : null}</h3><small className="adm-hint">{timeAgoAr(r.at, now)}</small></div>
              <p className="adm-pre">{r.text}</p>
              <div className="adm-actions">
                <button type="button" className="adm-solid" disabled={disabled || added.includes(r.id)} onClick={() => publishReview(r)}>{added.includes(r.id) ? "✓ أُضيف إلى آراء العملاء" : "أضف إلى آراء العملاء"}</button>
                <button type="button" className="adm-danger" disabled={disabled} onClick={() => dropReview(r)}>حذف</button>
              </div>
            </article>
          )))}
        </>
      )}
    </>
  );
}
