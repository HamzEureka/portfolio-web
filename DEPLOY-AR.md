# دليل إعادة نشر المشروع كاملاً

Last updated: 2026-11-23

المشروع الآن مستودعان:
- **`portfolio-api`**: السيرفر (Python). يُنشر على **Render** (مجاناً) ويحفظ البيانات في **Cloudinary**.
- **`portfolio-web`**: الموقع (Next.js). يُنشر على استضافة أخرى (الخيارات مرتبة في القسم 4).

الترتيب الصحيح: GitHub ← السيرفر ← الموقع ← ربطهما ← cron ← الاختبار ← إيقاف القديم.

## 0) قبل أن تبدأ
| تحتاج | ملاحظة |
|---|---|
| حساب GitHub | مستودعان خاصان (private) |
| حساب Render (الحالي) | للسيرفر |
| حساب Cloudinary (الحالي) | **لا تنشئ جديداً**: بياناتك مخزنة فيه ويستعيدها السيرفر الجديد |
| **`ADMIN_TOKEN` القديم** | انسخه من إعدادات خدمة Render القديمة (Environment). **استخدم القيمة نفسها** |
| `CLOUDINARY_URL` القديم | من نفس المكان، أو من Cloudinary ← API Keys |
| حساب للموقع | حسب خيارك في القسم 4 |
| حساب cron-job.org (الحالي) | للإبقاء على السيرفر مستيقظاً |

**قاعدة ذهبية:** لا تلصق أسراراً (`ADMIN_TOKEN`, `CLOUDINARY_URL`, `REVALIDATE_SECRET`) في GitHub ولا في محادثة ولا في ملف يُرفع. تُكتب فقط في لوحات الاستضافة.

## 1) الرفع على GitHub
فكّ الـ zip، وفي كل مجلد:
```bash
cd portfolio-api            # ثم كرّر مع portfolio-web
git init -b main
git status                  # تأكد: لا .env ولا .secrets.local ولا data/ ولا node_modules/ في القائمة
git add -A && git commit -m "Initial commit"
```
**بـ GitHub CLI** (`gh auth login` مرة واحدة):
```bash
gh repo create portfolio-api --private --source=. --push      # و portfolio-web في مجلده
```
**بدون CLI:** أنشئ مستودعاً فارغاً من موقع GitHub (بلا README)، ثم:
```bash
git remote add origin https://github.com/<حسابك>/portfolio-api.git && git push -u origin main
```
بعد الرفع: افتح تبويب Actions في كل مستودع. أول تشغيل لـ CI هو **أول فحص حقيقي** (`ruff`, `mypy`, `bandit`, `pip-audit` للسيرفر؛ و`next build` للموقع). إن فشل شيء فهذا متوقع وينبغي إصلاحه قبل الاعتماد على النشر (برومت P1 و P2 في `OPENCODE-PROMPTS.md`).

## 2) نشر السيرفر على Render
1. Render ← **New +** ← **Blueprint** ← اربط GitHub وامنحه صلاحية على `portfolio-api` ← اختره. يقرأ `render.yaml` (خطة Free، عامل واحد).
2. يطلب قيم المتغيرات:

| المتغير | القيمة |
|---|---|
| `ADMIN_TOKEN` | **القديم نفسه** (16+ حرفاً) |
| `CLOUDINARY_URL` | القديم نفسه `cloudinary://KEY:SECRET@CLOUD` |
| `ALLOWED_ORIGINS` | مؤقتاً `http://localhost:3000` (تغيّره في الخطوة 5) |
| `PUBLIC_URL` | اتركه فارغاً الآن، تملؤه بعد أول نشر بعنوان الخدمة |
| `REVALIDATE_URL`, `REVALIDATE_SECRET` | اتركهما فارغين الآن (يُضبطان معاً في الخطوة 5) |

3. بعد نجاح النشر انسخ عنوان الخدمة `https://<اسم>.onrender.com`. ثم Environment ← ضع `PUBLIC_URL` بهذا العنوان واحفظ.
4. افتح `https://<اسم>.onrender.com/health` ← `{"ok":true}`، و`/content` ← **محتواك القديم** (استُعيد من Cloudinary). إن رأيت محتوى تجريبياً فهذا يعني أن `CLOUDINARY_URL` ناقص أو خاطئ، **توقف وراجع**.
5. أول طلب بعد النوم قد يستغرق نحو دقيقة (مجاني).

## 3) cron للسيرفر
cron-job.org ← أنشئ مهمة: `GET https://<API>/health` كل 10 دقائق. (لا ترسل ADMIN_TOKEN أبداً في هذه المهمة.)

## 4) استضافة الموقع (Next.js): الخيارات من الأنسب إلى الأقل
المعايير: دعم Next الكامل (الكاش والتحديث الفوري)، عدم النوم، السماح بالاستخدام التجاري مجاناً، البساطة، قلة المخاطر.
**تحقق من الشروط الرسمية لكل استضافة قبل القرار؛ الأرقام من وثائقهم وقت البحث وتتغير.**

| # | الخيار | لماذا | محاذيره |
|---|---|---|---|
| **1** | **Vercel (Hobby)** | الأنسب تقنياً: صنّاع Next، لا نوم، CDN عالمي، التحديث الفوري يعمل بلا إعداد، أبسط نشر | **الخطة المجانية للاستخدام الشخصي غير التجاري فقط**. معرض يجلب عملاء منطقة رمادية وقد يُعلَّق الحساب. للتجاري Pro (20$/مقعد) |
| **2** | **Netlify (Free)** | يدعم Next، لا نوم، مجاني | رصيد 300 شهرياً، وعند نفاده **تتوقف المشاريع** حتى الشهر التالي. كل نشر يستهلك رصيداً. لم أتحقق من عمل التحديث الفوري هناك مع Next 16.4 (احتياطه التحديث التلقائي كل 60 ثانية) |
| **3** | **Render (حساب ثانٍ)** | **نفس الخدمة التي اعتدتها**، يعمل `next start` بكل مزايا Next، وكاش واحد يُحدَّث فوراً | ينام بعد 15 دقيقة (يحتاج cron). بناء Next على ذاكرة 512MB قد يفشل (انظر حل المشاكل). حساب ثانٍ لأن حساب Render المجاني الواحد يكفي خدمة واحدة تعمل دائماً |
| 4 | Cloudflare Workers (OpenNext) | مجاني وسريع جداً | الأعقد: محوّل إضافي وتخزين للكاش، وحد معالج صغير للطلب. لا أنصح به لأول نشر |

**توصيتي:** إن كان الموقع شخصياً بحتاً فـ **1**. وإلا فـ **2**، أو **3** إن أردت البقاء على الخدمات نفسها. (ترتيب المصدر: الخيار 3 هو الأقل مفاجأة، والخيار 1 هو الأفضل تقنياً.)

### متغيرات الموقع (في كل الاستضافات)
| المتغير | القيمة |
|---|---|
| `CONTENT_API_URL` | عنوان السيرفر `https://<API>.onrender.com` |
| `NEXT_PUBLIC_API_BASE` | العنوان نفسه |
| `NEXT_PUBLIC_ADMIN_API` | العنوان نفسه |
| `NEXT_PUBLIC_MAX_UPLOAD_MB` | `100` |
| `NEXT_PUBLIC_SITE_URL` | عنوان الموقع نفسه (يُعرف بعد أول نشر، فانشر مرتين: انظر الملاحظة) |
| `REVALIDATE_SECRET` | 16+ حرفاً عشوائياً (ولّده: `openssl rand -base64 24`)، **سيُوضَع نفسه على السيرفر** |

> **ملاحظة:** متغيرات `NEXT_PUBLIC_*` تُدمج وقت البناء. عنوان الموقع لا يُعرف إلا بعد إنشاء المشروع، فانشر أول مرة بقيمة مؤقتة، ثم ضع العنوان الحقيقي في `NEXT_PUBLIC_SITE_URL` وأعد النشر (Redeploy).

### الخيار 1: Vercel
1. vercel.com ← Add New ← Project ← Import `portfolio-web` (امنح Vercel صلاحية على المستودع الخاص).
2. Framework: Next.js (تلقائي). Environment Variables: أضف المتغيرات أعلاه. Deploy.
3. انسخ العنوان `https://<اسم>.vercel.app`، ضعه في `NEXT_PUBLIC_SITE_URL`، ثم Deployments ← Redeploy.

### الخيار 2: Netlify
1. app.netlify.com ← Add new site ← Import from Git ← `portfolio-web`.
2. Build command: `npm run build` (اترك المجلد، Netlify يتعرف على Next). Environment variables: المتغيرات أعلاه. Deploy.
3. ضع العنوان في `NEXT_PUBLIC_SITE_URL` ← Trigger deploy ← Clear cache and deploy.

### الخيار 3: Render (حساب ثانٍ)
1. سجّل الدخول بالحساب الثاني ← New + ← Blueprint ← `portfolio-web` (يقرأ `render.yaml`).
2. املأ المتغيرات المطلوبة. انتظر البناء.
3. ضع العنوان في `NEXT_PUBLIC_SITE_URL` ثم Manual Deploy ← Deploy latest commit.
4. cron-job.org: مهمة `GET https://<SITE>/ar` كل 10 دقائق.

## 5) ربط الاثنين (على السيرفر)
في Render (السيرفر) ← Environment:
| المتغير | القيمة |
|---|---|
| `ALLOWED_ORIGINS` | عنوان الموقع **بالضبط** بلا `/` أخيرة، مثل `https://mysite.vercel.app` (وعنوان نطاقك إن أضفته، مفصولان بفاصلة) |
| `REVALIDATE_URL` | `https://<SITE>/api/revalidate` |
| `REVALIDATE_SECRET` | **نفس** القيمة على الموقع |

احفظ ← يعيد Render النشر تلقائياً.

## 6) الاختبار
**آلياً:**
```bash
API_URL=https://<API>.onrender.com SITE_URL=https://<SITE> \
ADMIN_TOKEN='...' REVALIDATE_SECRET='...' bash scripts/smoke.sh
```
يفحص 21 نقطة (الصحة، المحتوى، ETag، CORS، الحماية، `/ar` و`/en`، SEO، robots، sitemap، التحديث الفوري). يجب أن ينتهي بـ `failed: 0`.
**يدوياً** (قائمة كاملة في `docs/architecture/deploy-checklist.md`): ادخل `/admin` بكلمة السر، غيّر نصاً، راقب `/ar` (ثوانٍ أو دقيقة)، احذف صورة ثم ارفعها، أضف باقة بشارة، أرسل رسالة من نموذج التواصل، افتح الموقع على الجوال بالثيمين.

## 7) ترحيل بياناتك القديمة
لا تحتاج نقلاً يدوياً: السيرفر الجديد يستعيد من Cloudinary من المسار نفسه الذي كان يكتب فيه القديم (`portfolio/data-content.json` وملفات الرسائل والآراء المشفّرة) وبالتشفير نفسه (جرّبت التوافق في الاتجاهين).
- حافظ على `ADMIN_TOKEN` نفسه، وإلا **اختفت الرسائل والآراء القديمة** (تبقى على Cloudinary ولا تُحذف؛ أعد التوكن القديم أو اضبط `DATA_SECRET` على القديم فتعود).
- **قبل إيقاف الخدمة القديمة:** حمّل نسخة من `portfolio/data-content.json` من لوحة Cloudinary (Media Library ← Raw).

## 8) إيقاف الخدمة القديمة
بعد نجاح الاختبار يومين: أوقف خدمة Render القديمة (Suspend)، ثم احذفها بعد أسبوع. وأوقف مهمة cron القديمة.

## 9) التراجع
- الموقع: استضافته ← Deployments ← اختر نشراً سابقاً ← Rollback (على Render المجاني لآخر نشرين فقط).
- السيرفر: Render ← Deploys ← Rollback.
- المحتوى: من `content.json` المحفوظ في الخطوة 7، عبر لوحة التحكم.
- الطارئ: الخدمة القديمة ما زالت تعمل حتى تحذفها.

## 10) حل المشاكل
| العَرَض | السبب والحل |
|---|---|
| السيرفر يعرض محتوى تجريبياً | `CLOUDINARY_URL` ناقص أو خاطئ. أصلحه وأعد التشغيل |
| السيرفر لا يقلع: `ADMIN_TOKEN must be set` | المتغير ناقص أو أقصر من 16 حرفاً |
| لا يقلع: `remote storage unreachable` | Cloudinary غير متاح أو الرابط خاطئ (عمداً لا يبدأ فارغاً كي لا يفقد بياناتك) |
| اللوحة تقول «لا يمكن الاتصال»/CORS | `ALLOWED_ORIGINS` لا يطابق عنوان الموقع حرفياً (بروتوكول، `www`، `/` أخيرة) |
| الموقع يظهر خطأ 500 بعد نشر جديد | السيرفر نائم أو العنوان في `CONTENT_API_URL` خاطئ. انتظر دقيقة وأعد التحميل، وراجع سجلات الموقع |
| التعديل لا يظهر فوراً | `REVALIDATE_URL`/`SECRET` غير متطابقين. سيظهر خلال 60 ثانية بالمؤقت على أي حال |
| فشل بناء الموقع على Render المجاني (نفاد الذاكرة) | جرّب `NODE_OPTIONS=--max-old-space-size=460` في متغيرات البناء، وإلا انتقل للخيار 1 أو 2 |
| الصور تُرفع لكن لا تظهر | `PUBLIC_URL` في السيرفر خاطئ أو فارغ |
| المراجعات والرسائل القديمة اختفت | غيّرتَ `ADMIN_TOKEN`: راجع القسم 7 |

## 11) أمان
- بدّل `ADMIN_TOKEN` فقط مع ضبط `DATA_SECRET` على القيمة القديمة.
- لا تضع أسراراً في `NEXT_PUBLIC_*` (يراها كل زائر).
- فعّل في GitHub: Dependabot، وsecret scanning، وحماية فرع `main`.
- كلمة سر اللوحة تُحفظ في المتصفح (sessionStorage) أثناء الجلسة فقط. لا تستعمل جهازاً عاماً.

## 12) ما لم يُتحقق منه بعد
لم يُشغَّل أي مما يلي في أي مكان: `next build`، `npm run typecheck`، `ruff`، `mypy`، `bandit`، `pip-audit`، `gunicorn`، ونشر Render/Vercel/Netlify الفعلي، والتحديث الفوري `revalidateTag` على الاستضافة المختارة. أول نشر هو أول اختبار لها، فاقرأ الأخطاء بهدوء (برومتات `OPENCODE-PROMPTS.md` تتولى إصلاحها).
