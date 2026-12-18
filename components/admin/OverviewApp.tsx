// Landing page of the control panel: which sections of the site are visible, and shortcuts to the editors.
"use client";
import Link from "next/link";
import { visibleSections, type SectionInput } from "@/lib/site-sections";
import { PageHead } from "./fields";

const SHORTCUTS: Array<{ href: string; title: string; text: string }> = [
  { href: "/admin/packages", title: "الباقات", text: "أضف باقة أو عدّل اسمها وسعرها ومزاياها أو احذفها." },
  { href: "/admin/order", title: "نموذج الطلب", text: "الخدمات والأسعار والمدد التي يختارها الزائر، ورقم واتساب الطلبات." },
  { href: "/admin/content", title: "المحتوى والأقسام", text: "أضف أو عدّل أو احذف الأعمال والباقات والمهارات والآراء." },
  { href: "/admin/media", title: "الصور والفيديو", text: "غيّر صورتك والشعار وفيديو الخلفية، أو احذفها." },
  { href: "/admin/texts", title: "النصوص", text: "عدّل أي نص في الموقع بالعربي والإنجليزي." },
  { href: "/admin/inbox", title: "الرسائل والآراء", text: "اقرأ رسائل الزوار وقرّر أي رأي يُنشر." },
];

export default function OverviewApp({ sections }: { sections: SectionInput }) {
  const vis = visibleSections(sections);
  const rows: Array<{ label: string; n: number; shown: boolean; note?: string }> = [
    { label: "النبذة", n: sections.paragraphs + sections.stats, shown: vis.about }, { label: "المهارات", n: sections.skills, shown: vis.skills },
    { label: "الأعمال", n: sections.workGroups, shown: vis.work }, { label: "مسار العمل", n: sections.process, shown: vis.process },
    { label: "الباقات", n: sections.packages, shown: vis.packages, note: vis.packages ? "" : "يظهر بدلاً منها زر «اطلب عرض سعر»" }, { label: "آراء العملاء", n: sections.testimonials, shown: vis.testi },
  ];
  return (
    <>
      <PageHead title="نظرة عامة" lead="حالة أقسام موقعك واختصارات للتعديل. قسم بلا عناصر يختفي من الموقع." />
      <div className="adm-grid">
        <section className="adm-card">
          <div className="adm-card-head"><h3>أقسام الموقع</h3><Link href="/admin/content" className="adm-link">إدارة ←</Link></div>
          <ul className="adm-mini">
            {rows.map((r) => (
              <li key={r.label}><span><b>{r.label}</b> <span className="adm-count">{r.n}</span>{r.note && <span className="adm-hint"> {r.note}</span>}</span><span className={`adm-chip ${r.shown ? "adm-chip-ok" : "adm-chip-off"}`}>{r.shown ? "ظاهر" : "مخفي"}</span></li>
            ))}
          </ul>
        </section>
        <section className="adm-card">
          <div className="adm-card-head"><h3>اختصارات</h3></div>
          <ul className="adm-mini">{SHORTCUTS.map((s) => <li key={s.href}><Link href={s.href}><span><b>{s.title}</b><br /><span className="adm-hint">{s.text}</span></span><span aria-hidden="true">←</span></Link></li>)}</ul>
        </section>
      </div>
    </>
  );
}
