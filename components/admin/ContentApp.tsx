// Collections (works, packages, process, testimonials...). Left: sections grouped by what they are. Right: the editor.
// «حذف القسم بالكامل» empties the collection; the public page hides an empty section (packages show the order button instead).
"use client";
import { useMemo, useState, type ChangeEvent } from "react";
import type { LText } from "@/lib/content";
import { inferFields, validateItem, blankItem, templateItem, templateFields, toWire, kindForItem, type Field, type Item } from "@/lib/admin/schema";
import { syncCollection, moveItem, newId, diffCollection, isEmptyOps } from "@/lib/admin/diff";
import { collectionInfo, collectionLabel, COLLECTION_GROUPS, fieldHint, fieldLabel, hiddenField, itemTitle, uploadKindForField } from "@/lib/admin/upload";
import { useAdmin } from "./AdminShell";
import { LTextInput, PageHead, UploadField } from "./fields";

/** The fields of a collection: the known schema when there is one (so a field added later also shows on old items), else what the items themselves contain. */
const fieldsOf = (name: string, items: Item[]): Field[] => { const t = templateFields(name); return t.length ? t : inferFields(items); };
/** Compares what would be SENT (empty optional fields are left out), so an untouched item never counts as a change. */
const wire = (name: string, items: Item[] | undefined): Item[] => (items ?? []).map((it) => toWire(name, it));

export default function ContentApp({ data, title = "المحتوى والأقسام", lead = "أضف أو عدّل أو احذف أي عنصر. قسم بلا عناصر يختفي من الموقع." }: { data: Record<string, Item[]>; title?: string; lead?: string }) {
  const { api, disabled, run, setStatus } = useAdmin();
  const [saved, setSaved] = useState(data);
  const [cols, setCols] = useState(data);
  const [colName, setColName] = useState(data.works ? "works" : Object.keys(data)[0] ?? "");

  const info = collectionInfo(colName);
  const allFields = useMemo(() => fieldsOf(colName, cols[colName] ?? []), [cols, colName]);
  const fields = useMemo(() => allFields.filter((f) => !hiddenField(colName, f.name)), [allFields, colName]);
  const items = cols[colName] ?? [];
  const errors = useMemo(() => new Map(items.map((it) => [it.id, validateItem(colName, allFields, it)])), [items, allFields, colName]);
  const hasErrors = [...errors.values()].some((e) => e.length);
  const ops = diffCollection(wire(colName, saved[colName]), wire(colName, items));
  const dirty = !isEmptyOps(ops);
  const catOptions = (cols["works.categories"] ?? []).map((c) => ({ id: c.id, label: itemTitle(c) }));
  const dirtyNames = Object.keys(cols).filter((n) => !isEmptyOps(diffCollection(wire(n, saved[n]), wire(n, cols[n]))));

  const setItems = (next: Item[]) => setCols({ ...cols, [colName]: next });
  const edit = (id: string, name: string, v: unknown) => setItems(items.map((it) => (it.id === id ? { ...it, [name]: v } : it)));

  function addItem() {
    const id = newId(colName.split(".").pop()!.slice(0, 1), items.map((x) => x.id));
    // An emptied section has nothing to copy the fields from, so a new item starts from the known template.
    setItems([...items, items.length ? blankItem(allFields, id) : templateItem(colName, id)]);
  }

  async function clearAll() {
    const n = (saved[colName] ?? []).length;
    const warn = dirty ? "\nالتعديلات غير المحفوظة في هذا القسم ستضيع." : "";
    if (!window.confirm(`حذف كل محتوى «${collectionLabel(colName)}» (${n})؟${warn}\n${info.help}`)) return;
    const ok = await run(`حذف ${collectionLabel(colName)}`, async (a) => { await a.clearCollection(colName); });
    if (ok) { setSaved({ ...saved, [colName]: [] }); setCols({ ...cols, [colName]: [] }); }
  }

  return (
    <>
      <PageHead title={title} lead={lead} />
      <div className="adm-split" data-single={Object.keys(cols).length <= 1 ? "1" : undefined}>
        <nav className="adm-subnav" aria-label="الأقسام" hidden={Object.keys(cols).length <= 1}>
          {COLLECTION_GROUPS.map((g) => {
            const names = Object.keys(cols).filter((n) => collectionInfo(n).group === g);
            if (!names.length) return null;
            return (
              <div className="adm-subgroup" key={g}>
                <div className="adm-subtitle">{g}</div>
                {names.map((n) => (
                  <button type="button" key={n} className="adm-sublink" aria-current={n === colName ? "true" : undefined} onClick={() => setColName(n)}>
                    <span>{collectionLabel(n)}</span>
                    <span className="adm-sub-meta">{dirtyNames.includes(n) && <i className="adm-dot" title="تعديلات غير محفوظة" />}<span className="adm-count">{(cols[n] ?? []).length}</span></span>
                  </button>
                ))}
              </div>
            );
          })}
        </nav>

        <section className="adm-editor" aria-label={collectionLabel(colName)}>
          <div className="adm-editor-head">
            <div><h2>{collectionLabel(colName)}</h2>{info.help && <p className="adm-hint">{info.help}</p>}</div>
            {info.canClear && (saved[colName] ?? []).length > 0 && <button type="button" className="adm-danger" disabled={disabled} onClick={clearAll}>حذف القسم بالكامل</button>}
          </div>
          {dirty && <p className="adm-note adm-note-warn" role="status">لديك تعديلات غير محفوظة. اضغط «حفظ التغييرات» في الأسفل.</p>}
          {items.length === 0 && <p className="adm-empty-box">{(saved[colName] ?? []).length === 0 ? "هذا القسم فارغ، لذلك لا يظهر في الموقع. أضف عنصراً ليظهر من جديد." : "حُذف كل شيء. اضغط «حفظ التغييرات» لتثبيت الحذف."}</p>}

          {items.map((it, i) => (
            <fieldset className="adm-item" key={it.id}>
              <legend>{itemTitle(it)}</legend>
              {fields.map((f) => {
                const kind = kindForItem(colName, f, it), v = it[f.name], err = errors.get(it.id)?.find((e) => e.field === f.name);
                const up = uploadKindForField(colName, f.name);
                return (
                  <div key={f.name} className="adm-field">
                    <span>{fieldLabel(f.name, colName)}{fieldHint(colName, f.name) && <small className="adm-hint"> {fieldHint(colName, f.name)}</small>}</span>
                    {up ? <UploadField allowLink kind={up} url={(v as string | null) ?? ""} api={api} disabled={disabled} label={up === "video" ? "اختر فيديو" : "اختر صورة"} onUploaded={(url) => { edit(it.id, f.name, url); setStatus({ kind: "ok", msg: "تم الرفع. اضغط «حفظ التغييرات» لتثبيته." }); }} />
                      : colName === "works" && f.name === "category" ? (
                        <select value={String(v ?? "")} onChange={(e: ChangeEvent<HTMLSelectElement>) => edit(it.id, f.name, e.target.value)}>
                          {catOptions.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                          {!catOptions.some((c) => c.id === v) && <option value={String(v ?? "")}>{String(v ?? "")}</option>}
                        </select>)
                      : kind === "ltext" ? <LTextInput value={(v as LText | null) ?? { ar: "" }} onChange={(nv) => edit(it.id, f.name, f.nullable && !nv.ar && !nv.en ? null : nv)} />
                      : kind === "number" ? <input type="number" value={Number(v ?? 0)} onChange={(e: ChangeEvent<HTMLInputElement>) => edit(it.id, f.name, e.target.value === "" ? NaN : Number(e.target.value))} />
                      : <input value={(v as string | null) ?? ""} onChange={(e: ChangeEvent<HTMLInputElement>) => edit(it.id, f.name, f.nullable && e.target.value === "" ? null : e.target.value)} />}
                    {err && <small className="adm-err">{err.message === "required" ? "هذا الحقل مطلوب" : "قيمة غير صحيحة"}</small>}
                  </div>
                );
              })}
              <div className="adm-actions">
                <button type="button" className="adm-ghost" onClick={() => setItems(moveItem(items, it.id, -1))} disabled={i === 0} aria-label="تحريك للأعلى">↑ أعلى</button>
                <button type="button" className="adm-ghost" onClick={() => setItems(moveItem(items, it.id, 1))} disabled={i === items.length - 1} aria-label="تحريك للأسفل">↓ أسفل</button>
                <button type="button" className="adm-danger" onClick={() => { if (window.confirm(`حذف «${itemTitle(it)}»؟`)) setItems(items.filter((x) => x.id !== it.id)); }}>حذف</button>
              </div>
            </fieldset>
          ))}

          <div className="adm-savebar">
            <button type="button" className="adm-ghost" onClick={() => addItem()}>+ إضافة جديد</button>
            <button type="button" className="adm-solid" disabled={disabled || hasErrors || !dirty}
              onClick={async () => { const ok = await run(collectionLabel(colName), async (a) => { const r = await syncCollection(a, colName, wire(colName, saved[colName]), wire(colName, items)); if (r.done !== r.total) throw new Error("لم تكتمل كل التعديلات"); }); if (ok) setSaved({ ...saved, [colName]: items }); }}>
              حفظ التغييرات{dirty ? ` (${ops.puts.length + ops.deletes.length + (ops.reorder ? 1 : 0)})` : ""}
            </button>
            {hasErrors && <small className="adm-err">أصلح الحقول المعلّمة قبل الحفظ.</small>}
          </div>
        </section>
      </div>
    </>
  );
}
