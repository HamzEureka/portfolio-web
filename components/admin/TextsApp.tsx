// Every text of the site (Arabic and English), grouped and searchable.
"use client";
import { useMemo, useState, type ChangeEvent } from "react";
import type { LText } from "@/lib/content";
import { validateLText, validKey } from "@/lib/admin/validate";
import { textGroup } from "@/lib/admin/upload";
import { useAdmin } from "./AdminShell";
import { LTextInput, PageHead } from "./fields";

export default function TextsApp({ data, prefix = "", title = "النصوص", lead = "عدّل أي نص في الموقع بالعربي والإنجليزي، ثم اضغط «حفظ هذا النص»." }: { data: Record<string, LText>; prefix?: string; title?: string; lead?: string }) {
  const { disabled, run } = useAdmin();
  const [texts, setTexts] = useState(data);
  const [textKeys] = useState(() => Object.keys(data).filter((k) => k.startsWith(prefix)));
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const k of textKeys) { if (q && !k.includes(q) && !(texts[k]?.ar ?? "").includes(q) && !(texts[k]?.en ?? "").toLowerCase().includes(q.toLowerCase())) continue; const g = textGroup(k); m.set(g, [...(m.get(g) ?? []), k]); }
    return [...m.entries()];
  }, [textKeys, texts, q]);
  return (
    <>
      <PageHead title={title} lead={lead}>
        <input type="search" className="adm-search" placeholder="ابحث في النصوص…" value={q} onChange={(e: ChangeEvent<HTMLInputElement>) => setQ(e.target.value)} aria-label="بحث" />
      </PageHead>
      {groups.length === 0 && <p className="adm-empty-box">لا نتائج لهذا البحث.</p>}
      {groups.map(([g, keys]) => (
        <details className="adm-card adm-details" key={g} open={!!q}>
          <summary>{g} <span className="adm-count">{keys.length}</span></summary>
          {keys.map((k) => {
            const err = !validKey(k) ? "مفتاح غير صالح" : validateLText(texts[k]) ? "نص غير صالح" : null;
            return (
              <div className="adm-row" key={k}>
                <LTextInput value={texts[k]} onChange={(v) => setTexts({ ...texts, [k]: v })} />
                {err && <small className="adm-err">{err}</small>}
                <div className="adm-actions"><button type="button" className="adm-solid" disabled={disabled || !!err} onClick={() => run("حفظ النص", (a) => a.putText(k, texts[k]))}>حفظ هذا النص</button><code>{k}</code></div>
              </div>
            );
          })}
        </details>
      ))}
    </>
  );
}
