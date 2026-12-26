# التشغيل المحلي

## تشغيل المشروع من VS Code بأمر واحد

افتح مجلد المشروع في VS Code، ومن Terminal شغّل الأمر ده من الجذر.

```powershell
.\run.cmd
```

أو افتح **Tasks: Run Task** من قائمة الأوامر واختار **Youssef: Install and run**. سيب الطرفية مفتوحة لحد ما البناء يخلص والخدمات تبدأ. افتح [المتجر](http://localhost:3000/ar) و[الإدارة](http://localhost:3001/ar) و[الصحة](http://localhost:4000/v1/health). ما تشغّلش نسختين في نفس الوقت.

- على الجهاز الحالي بيستخدم Node 24.19 أو أحدث من سلسلة 24 وCorepack أو pnpm 11.25.0. بيثبّت الحزم من ملف القفل وبيشغّل MongoDB وRedis الموجودين وبيبني التطبيقات ويشغّلها. مفيش إعادة تعبئة للبيانات ولا إنشاء مدير. إعداد RemoteSigned يخص عملية التشغيل فقط. لإيقاف التطبيقات استخدم Ctrl+C. خدمات البيانات المحلية بتفضل متاحة.
- في نسخة جديدة من غير قاعدة ويندوز، الأمر بيختار Docker Compose. لازم Docker Engine يدعم حاويات Linux مع BuildKit وCompose. لو Docker مش موجود، راجع [متطلبات Docker Desktop لويندوز](https://docs.docker.com/desktop/setup/install/windows-install/). أمر المشروع مش بيثبّت Docker Desktop ولا بيعدّل إعدادات الجهاز.
- للتشغيل الصريح باستخدام Compose اكتب `.\run.cmd compose` أو استخدم `docker compose -f compose.demo.yml up --build` من أي نظام مدعوم. للإيقاف استخدم `docker compose -f compose.demo.yml down` بدون حذف وحدات التخزين.
- للتشغيل بأوامر docker run على ويندوز من غير Compose اكتب `.\run.cmd docker`. الأمر بيبني الصورة ويشغّل 3 حاويات للشبكة المحلية. عند الإيقاف الطبيعي الحاويات المؤقتة بتتقفل وبيانات العرض بتفضل في وحدات التخزين. لو حصل إغلاق مفاجئ راجع `docker ps` قبل إعادة المحاولة.
- استخدم محرك محلي فقط. كل طريقة Docker لها بياناتها المنفصلة، فيها منتجات وهمية ومفيش حساب مدير جاهز. قواعد البيانات مش منشورة على الجهاز. ملفات الإنتاج مش داخلة في تشغيل العرض.

## التشغيل اليدوي وسجل الفحص السابق

في فحص 22 ديسمبر 2026 الساعة 18:20 بتوقيت القاهرة، منافذ التطبيقات وقواعد البيانات كانت متوقفة. الروابط هنا عناوين تشغيل محلي. لو بتراجع التوثيق بس، مش محتاج تشغّل حاجة. لو مطلوب اختبار جديد، راجع [حالة الجهاز](deployment/LOCAL.md) الأول. تأكد إنك على نفس نسخة المشروع وبيانات التطوير قبل استخدام سكربت ويندوز.

المشروع pnpm workspace مع Turbo، ويحتاج Node 24.19 أو أحدث من سلسلة 24 وpnpm 11.25.0. شغّل من الجذر. على الجهاز الحالي راجع المنافذ قبل التشغيل. لو الخدمات شغالة استخدمها. ممنوع تكرار seed أو bootstrap على بيانات موجودة.

```powershell
node -v
pnpm -v
netstat -ano | Select-String ':(3000|3001|4000|4100|4200|4300|6379|27017) .*LISTEN'
pnpm install --frozen-lockfile
```

على نسخة تطوير جديدة مع Docker استخدم الأوامر دي. اتأكد إن .env مش موجود وإن القاعدة تجريبية جديدة.

```powershell
if (!(Test-Path .env)) {Copy-Item .env.example .env}
pnpm infra:up
pnpm seed
pnpm build
pnpm start
```

على جهاز ويندوز الحالي ملفات التشغيل والبيانات موجودة بالفعل. بدل Docker وseed شغّل الأوامر التالية لو الخدمات واقفة.

```powershell
.\infra\windows\start.ps1
pnpm build
pnpm start
```

للتعديل استخدم pnpm dev بدل start. أوقف عمليات Next الخاصة بالمشروع قبل إعادة البناء. اختبر في نافذة منفصلة بعد الجاهزية.

```powershell
Invoke-RestMethod http://localhost:4000/v1/health
pnpm lint
pnpm typecheck
pnpm test
$env:BROWSER_CHANNEL='chrome'
$env:REVIEW_SHOTS='1'
pnpm e2e
```

لو Chrome مش موجود شيل BROWSER_CHANNEL واستخدم pnpm exec playwright install chromium. الاختبارات بتحتاج النسخة التجريبية العادية ونسخ test منفصلة على 4100 و4200 و4300 مع Redis 14 و13 و12 بالترتيب. استخدم Redis تطوير مخصص. ما تستخدمش إعدادات تخزين أو إرسال حقيقية في بيئة الاختبار. أمّن test-results و.local ولا تشاركهم. عند ظهور ECONNREFUSED راجع المنافذ ونتيجة الصحة قبل إعادة التشغيل. لو ظهر خطأ في lockfile راجع تطابق ملفات الحزم وارجع للملف المعتمد. عند اختلاف النطاق راجع قيم البناء قبل إعادة البناء.

- [المتجر بالعربي](http://localhost:3000/ar) و[بالإنجليزي](http://localhost:3000/en)
- [لوحة الإدارة](http://localhost:3001/ar) و[الدليل](ADMIN_GUIDE_AR.md)
- [الصحة](http://localhost:4000/v1/health) و[التوثيق المحلي](http://localhost:4000/docs)

التشغيل على localhost مهم للأصول والكوكيز. تجربة الواجهة مش تصريح بيع. التفاصيل في [الخدمات المحلية](deployment/LOCAL.md).
