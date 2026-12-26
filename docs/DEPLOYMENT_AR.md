# تشغيل نسخة مرشحة على Ubuntu LTS

ما حصلش نشر حقيقي. اعمل الخطوات على staging الأول باستخدام نطاقات وقواعد ومفاتيح منفصلة. اختبر الاسترجاع قبل أي تحديث. استخدم خادمين مخصصين أو عزل مكافئ لأن كل نسخة بتحجز 80 و443. ممنوع تغيير DNS أو شراء خدمة من غير تفويض.

## التجهيز

1. ثبّت Docker Engine مع Compose v2 حديث من مستودع Docker. جهّز المستخدم الموثوق بصلاحية الإدارة. راجع الخدمات والمساحة وقواعد الجدار الناري على الخادم قبل فتح 80 و443 فقط للزوار. امنع نشر منافذ قاعدة البيانات والكاش والتطبيقات. فعّل التوقيت التلقائي عشان TOTP.
2. بعد موافقة المالك على مستودع خاص ونسخة ملتزم بها في Git، جهّز نسخة نظيفة في /opt/youssef. اشتغل على SHA كامل محدد. المجلد الحالي في ويندوز لسه من غير commit. متنسخش .local أو .env للخادم.
3. نفّذ كمسؤول على الخادم الجديد. المثال للإنتاج. للتجربة استخدم .env.staging.example وملف /etc/youssef/staging.env ومسار /etc/youssef-stage/api.env بدل مسارات الإنتاج.

```bash
apt-get update
apt-get install -y age certbot curl git jq openssl cron
docker compose version
docker ps
ss -ltn
df -h
cd /opt/youssef
git status --short
git rev-parse HEAD
install -d -m 700 /etc/youssef /etc/youssef-stage
install -d /var/www/acme
export YE_ENV=/etc/youssef/production.env
test ! -e "$YE_ENV" && install -m 600 .env.production.example "$YE_ENV"
test ! -e /etc/youssef/api.env && install -m 600 /dev/null /etc/youssef/api.env
sudoedit "$YE_ENV"
```

املأ [الإعدادات](ENVIRONMENT_VARIABLES.md) قبل المتابعة. استخدم ٤ قيم مستقلة عشوائية من مدير الأسرار. جهّز قرص النسخ المشفّر خارج الخادم ومفتاح المستلم العمومي. ملف البيئة بيتقرأ بواسطة bash من مصدر موثوق. امنع تعديله إلا للمسؤول. متطبعش ناتج compose config من غير -q.

## الشهادة وأول تشغيل

بعد اعتماد النطاقات وتوجيهها فعليًا للخادم، ومع منفذ 80 متاح لأول مرة، اطلب شهادة واحدة للثلاثة. ما تشغّلش standalone لو فيه خدمة ماسكة المنفذ. بعد أول تشغيل راجع إعداد التجديد واستخدم webroot مع إعادة تحميل Nginx.

```bash
cd /opt/youssef
source infra/ops/common.sh
certbot certonly --standalone --cert-name "$STORE_HOST" -d "$STORE_HOST" -d "$ADMIN_HOST" -d "$API_HOST"
bash infra/ops/deploy.sh provision
certbot reconfigure --cert-name "$STORE_HOST" --webroot -w /var/www/acme
certbot renew --dry-run
dc exec -T edge nginx -t
dc exec -T edge nginx -s reload
```

ركّب deploy hook للتجديد الناجح ينفّذ آخر أمرين من مسار المشروع بنفس YE_ENV. راجع إن TLS_DIR مطابق لتركيب الشهادة. خلي الفهرسة مقفولة. احجب الوصول العام قبل اعتماد المحتوى والتحويلات. أول تشغيل بيتحقق من الجاهزية الأساسية ويسمح بصفحة لسه ما اتنشرتش. لو أول تشغيل وقف بعد إنشاء وحدات التخزين، شخّص السبب بدل حذف الوحدات. راجع dc ps وراجع السجلات محليًا بعد حجب البيانات. راجع صلاحيات volumes وDNS والأسماء داخل الشبكة ومفتاح replica.

لإنشاء أول مالك مرة واحدة فقط على القاعدة النظيفة، من جلسة محمية من غير تسجيل. متشغّلش seed ولا roles.

```bash
read -rp 'Owner email ' ADMIN_EMAIL
read -rsp 'Unique owner password ' ADMIN_PASSWORD
export ADMIN_EMAIL ADMIN_PASSWORD
dc exec -T -e ADMIN_EMAIL -e ADMIN_PASSWORD api node dist/cli.cjs bootstrap
unset ADMIN_EMAIL ADMIN_PASSWORD
```

فعّل TOTP من الفريق وادخل تاني. راجع [دليل الإدارة](ADMIN_GUIDE_AR.md). انشر إعدادات حقيقية معتمدة فقط. اختبر الاتصال والطلب اليدوي على staging مع حسابات اختبار ومزوّد رسائل مغلق. راجع الواجهة العربية والإنجليزية والدفع والمخزون والإشعارات. تحقق من بقاء المحتوى بعد إعادة تشغيل التطبيقات.

```bash
bash infra/ops/smoke.sh
bash infra/ops/backup.sh
bash infra/ops/monitor.sh
install -m 644 infra/ops/youssef.cron /etc/cron.d/youssef
```

المهام المجدولة للإنتاج. اربط فشل cron بتنبيهات فعلية واختبر وصولها. المتابعة بتراجع استجابة المسارات والحماية والشهادة والمساحة وحداثة النسخة. مفيش تنبيه خارجي مفعّل تلقائيًا.

## التحديث

بعد نجاح CI واعتماد نفس SHA في staging ونسخة احتياطية صالحة، حدّث RELEASE في البيئة واختر commit نظيف. نفّذ من /opt/youssef.

```bash
git switch --detach "$APPROVED_SHA"
bash infra/ops/deploy.sh release
```

الإصدار بيتبنّى مرة لكل مشروع ومُعرّف commit وبيستخدم نفس الصور عند الرجوع. تغييرات متغيرات البناء محتاجة إصدار جديد. ثبّت صور الأساس والبيانات والبروكسي إلى digests معتمدة قبل الاعتماد النهائي. ممنوع ترقية Mongo أو Redis ضمن تحديث عادي. الخدمة على جهاز واحد وقد تتوقف وقت التحديث. راجع [الرجوع](ROLLBACK_AR.md). مفيش migration تلقائية لصلاحيات الإدارة. Mongoose بينشئ الفهارس الناقصة عند البدء، ويفضل تجربة أي فهرس على نسخة مماثلة للحجم الحقيقي.

ملف [release.yml](../.github/workflows/release.yml) يدوي على main. مفيش اختيار لتشغيل التجربة لوحدها فيه. بعد نجاح staging، مهمة production بتبقى مؤهلة للتشغيل حسب حماية البيئة. استخدم الإجراء اليدوي على خادم التجربة وحده في البروفة الأولى. راجع موافقة الإنتاج في إعدادات المستودع قبل تشغيل مسار التحديث. اشترط نجاح CI في حماية الفرع، وفعّل required reviewers لبيئتي staging وproduction، وقيّد مجموعتي runners بمستودع موثوق ومسار النشر فقط. كل خادم محتاج checkout مسبق بنفس SHA وملف بيئة 0600. ممنوع تشغيل كود PR غير موثوق على runners دي. التحديث مفيهوش إنشاء خوادم أو تعديل DNS.
