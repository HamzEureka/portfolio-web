// STATUS: UNVERIFIED (Claude proposal). Second root layout (own <html>): the public layout stays untouched. NO AUTH HERE: the server enforces the Bearer token on every call.
import type { Metadata } from "next";
import "../globals.css";
import "./admin.css";
import AdminShell from "@/components/admin/AdminShell";

export const metadata: Metadata = { title: "لوحة التحكم", robots: { index: false, follow: false } };
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ar" dir="rtl" data-theme="dark"><body><AdminShell>{children}</AdminShell></body></html>;
}
