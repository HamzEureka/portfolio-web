// The frame around every /admin page: sidebar, connection (password) box and one place for save messages.
// Pages read what they need with useAdmin().
"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ChangeEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HttpAdminApi, AdminApiError, type AdminApi } from "@/lib/admin/api";
import { ADMIN_API_BASE, readToken, saveToken } from "@/lib/admin/config";
import { friendlyError } from "@/lib/admin/upload";

export type Status = { kind: "ok" | "err"; msg: string } | null;
export interface AdminCtx {
  api: AdminApi | null; hasServer: boolean; token: string; conn: "unknown" | "ok" | "bad";
  busy: boolean; disabled: boolean; status: Status; setStatus: (s: Status) => void;
  run: (label: string, fn: (a: AdminApi) => Promise<void>) => Promise<boolean>;
}
const Ctx = createContext<AdminCtx | null>(null);
export function useAdmin(): AdminCtx { const c = useContext(Ctx); if (!c) throw new Error("useAdmin must be used inside AdminShell"); return c; }
export const errText = (e: unknown) => friendlyError(e instanceof AdminApiError ? e.status : null, (e as Error).message);

const NAV: Array<{ href: string; label: string; icon: string }> = [
  { href: "/admin", label: "نظرة عامة", icon: "▦" },
  { href: "/admin/inbox", label: "الرسائل والآراء", icon: "☰" },
  { href: "/admin/packages", label: "الباقات", icon: "▥" },
  { href: "/admin/order", label: "نموذج الطلب", icon: "☷" },
  { href: "/admin/content", label: "المحتوى والأقسام", icon: "▤" },
  { href: "/admin/media", label: "الصور والفيديو", icon: "▣" },
  { href: "/admin/texts", label: "النصوص", icon: "✎" },
];

export default function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname() ?? "/admin";
  const [typed, setTyped] = useState("");        // what is in the password box
  const [token, setToken] = useState("");        // the password in use (set by «تحقق»): the API object and the polling follow this one
  const [showToken, setShowToken] = useState(false);
  const [conn, setConn] = useState<"unknown" | "ok" | "bad">("unknown");
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { const t = readToken() ?? ""; setTyped(t); setToken(t); }, []); // after mount: same markup on server and first client render
  const api: AdminApi | null = useMemo(() => (ADMIN_API_BASE ? new HttpAdminApi(ADMIN_API_BASE, () => token || null) : null), [token]);
  const disabled = !api || !token || busy;

  // The password is checked with a cheap authenticated call, so the chip tells the truth before the first save.
  const verify = useCallback(async (a: AdminApi | null) => {
    if (!a) { setConn("unknown"); return; }
    try { await a.checkAuth?.(); setConn("ok"); } catch (e) { setConn(e instanceof AdminApiError && (e.status === 401 || e.status === 403) ? "bad" : "unknown"); }
  }, []);
  useEffect(() => { if (token) verify(api); else setConn("unknown"); }, [api, token, verify]);

  function connect() { saveToken(typed); if (typed === token) verify(api); setToken(typed); setStatus(null); }

  async function run(label: string, fn: (a: AdminApi) => Promise<void>): Promise<boolean> {
    if (!api) { setStatus({ kind: "err", msg: "السيرفر غير مربوط بالموقع، لذلك لا يمكن الحفظ الآن." }); return false; }
    setBusy(true); setStatus(null);
    try { await fn(api); setStatus({ kind: "ok", msg: `تم: ${label}` }); return true; }
    catch (e) { setStatus({ kind: "err", msg: `${label}: ${errText(e)}` }); return false; }
    finally { setBusy(false); }
  }

  const value: AdminCtx = { api, hasServer: !!ADMIN_API_BASE, token, conn, busy, disabled, status, setStatus, run };
  const isActive = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));

  return (
    <Ctx.Provider value={value}>
      <div className="adm" dir="rtl" lang="ar">
        <aside className="adm-side">
          <div className="adm-brand"><span aria-hidden="true">◆</span> لوحة التحكم</div>
          <nav className="adm-nav" aria-label="أقسام لوحة التحكم">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="adm-nav-link" aria-current={isActive(n.href) ? "page" : undefined}>
                <span className="adm-nav-ic" aria-hidden="true">{n.icon}</span><span className="adm-nav-tx">{n.label}</span>
              </Link>
            ))}
          </nav>
          <div className="adm-conn">
            <label>كلمة السر
              <span className="adm-inline">
                <input type={showToken ? "text" : "password"} value={typed} autoComplete="off" onChange={(e: ChangeEvent<HTMLInputElement>) => setTyped(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") connect(); }} />
                <button type="button" className="adm-ghost" onClick={() => setShowToken(!showToken)} aria-label={showToken ? "إخفاء كلمة السر" : "إظهار كلمة السر"}>{showToken ? "إخفاء" : "إظهار"}</button>
              </span>
            </label>
            <button type="button" className="adm-solid" onClick={connect} disabled={!ADMIN_API_BASE || !typed}>تحقق</button>
            <span className={`adm-chip adm-chip-${conn}`} role="status">{conn === "ok" ? "✓ متصل" : conn === "bad" ? "✕ كلمة السر غير صحيحة" : "غير متصل"}</span>
            <a className="adm-site-link" href="/ar" target="_blank" rel="noopener">عرض الموقع ↗</a>
          </div>
        </aside>

        <main className="adm-main">
          {!ADMIN_API_BASE && <p className="adm-note adm-note-warn" role="alert">السيرفر غير مربوط بالموقع، فالصفحة للعرض فقط ولا يمكن الحفظ.</p>}
          {ADMIN_API_BASE && !token && <p className="adm-note adm-note-warn">اكتب كلمة السر في القائمة الجانبية ثم اضغط «تحقق» قبل أي تعديل.</p>}
          {status && <p className={status.kind === "ok" ? "adm-note adm-note-ok" : "adm-note adm-note-err"} role="status">{status.msg}</p>}
          {children}
        </main>
      </div>
    </Ctx.Provider>
  );
}
