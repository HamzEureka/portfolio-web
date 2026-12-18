# portfolio-web — موقع المعرض (Next.js)

Last updated: 2026-12-03

موقع Next.js (App Router + TypeScript) بالعربية والإنجليزية (`/ar` و`/en`) مع لوحة تحكم في `/admin`. **السيرفر في مستودع آخر** (`portfolio-api`، Python). هذا المستودع للموقع فقط ويُنشر وحده.

## كيف يعمل
```
الزائر ──► هذا الموقع (صفحة مخزنة، تُحدَّث كل 60 ثانية أو فور الحفظ) ──GET /content──► portfolio-api
المالك ──► /admin ──(كلمة السر، مباشرة من المتصفح)──► portfolio-api ──POST /api/revalidate──► هذا الموقع
```
- الصفحة العامة لا تُبنى عند كل زيارة. تُخزَّن، وتُجدَّد كل 60 ثانية، **وفور أي حفظ** (السيرفر يستدعي `/api/revalidate` بسر مشترك).
- **إن فشل الاتصال بالسيرفر في الإنتاج يبقى الموقع يعرض آخر نسخة سليمة**، ولا يعرض المحتوى التجريبي أبداً (إلا بـ `ALLOW_SEED_FALLBACK=1` للمعاينة).
- ملف `content/seed.json` محتوى تجريبي للتطوير فقط، ويُكمل النصوص الجديدة التي لم تُحفظ بعد في السيرفر.

## التشغيل المحلي
```bash
npm ci
cp .env.example .env.local     # عدّل العناوين
npm run dev                    # شغّل portfolio-api على المنفذ 8000 أولاً (أو اترك CONTENT_API_URL فارغاً لترى المحتوى التجريبي)
```

## المتغيرات
راجع `.env.example` (كل متغير موثّق). الأهم: `CONTENT_API_URL`, `NEXT_PUBLIC_API_BASE`, `NEXT_PUBLIC_ADMIN_API`, `REVALIDATE_SECRET`, `NEXT_PUBLIC_SITE_URL`.
على السيرفر: `ALLOWED_ORIGINS` يجب أن يحوي عنوان هذا الموقع بالضبط (وإلا فشلت النماذج واللوحة بسبب CORS).

## النشر
الخطوات والمقارنة بين الاستضافات المجانية في [docs/architecture/ADR-002-split-and-hosting.md](docs/architecture/ADR-002-split-and-hosting.md)، وقائمة الفحص في [docs/architecture/deploy-checklist.md](docs/architecture/deploy-checklist.md).

## الفحوصات
```bash
npm test               # 480+ اختباراً (منطق، عقد مشترك مع السيرفر، SEO، قارئ المحتوى)
npm run typecheck
npm run verify:css     # globals.css مقفل
npm run build
```
اختبار العقد المشترك: `contract/validation-cases.json` و`contract/collections.json` نسخة من مستودع `portfolio-api`، وتتطابق معه (إن غيّرتَ قاعدة تحقق هناك انسخ الملفين إلى هنا).

## دليل صاحب الموقع
`ADMIN-GUIDE-AR.md`.

## ملفات مهمة
| الملف | وظيفته |
|---|---|
| `lib/content/remote.ts` | قراءة المحتوى من السيرفر (مهلة، إعادة محاولة، لا بيانات تجريبية في الإنتاج) |
| `app/api/revalidate/route.ts` | يستقبل إشارة «تغيّر المحتوى» من السيرفر |
| `lib/seo.ts`, `app/sitemap.ts`, `app/robots.ts` | الميتاداتا، المشاركة الاجتماعية، hreflang، sitemap، robots |
| `lib/site-sections.ts` | القسم الفارغ يختفي من الموقع (والباقات تُستبدل بزر طلب) |
| `components/admin/*`, `app/admin/*` | لوحة التحكم |
