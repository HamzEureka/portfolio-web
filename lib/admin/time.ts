/** "الآن" / "منذ 5 دقيقة" / "منذ 3 ساعة" / "منذ 2 يوم", then a plain date. */
export function timeAgoAr(iso: string, now: number): string {
  const t = Date.parse(iso); if (!Number.isFinite(t)) return "";
  const s = Math.max(0, Math.floor((now - t) / 1000));
  if (s < 60) return "الآن";
  if (s < 3600) return `منذ ${Math.floor(s / 60)} دقيقة`;
  if (s < 86400) return `منذ ${Math.floor(s / 3600)} ساعة`;
  if (s < 86400 * 30) return `منذ ${Math.floor(s / 86400)} يوم`;
  return new Date(t).toISOString().slice(0, 10);
}
