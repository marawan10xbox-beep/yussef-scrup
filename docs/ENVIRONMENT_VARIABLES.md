# الإعدادات ومسؤولياتها

للتطوير ابدأ بملف [.env.example](../.env.example) في الجذر. للتجربة والإنتاج استخدم [.env.staging.example](../.env.staging.example) و[.env.production.example](../.env.production.example) كقوالب خارج مستودع Git فقط. القيم العامة العلنية بتتضمّن في JavaScript. متحطش فيها أي بيانات سرية. افصل بين البيئات حتى في Redis ومفتاح التشفير.

| الاسم | الاستخدام |
|---|---|
| NODE_ENV، ALLOW_DEMO | محلي development وtrue للعرض فقط. Compose الإنتاج يفرض production وfalse. التطبيق يرفض تشغيل قاعدة فيها منتجات أو صفحة demo في الإنتاج |
| PORT، BIND_HOST | Nest افتراضي 4000. على ويندوز العنوان المحلي 127.0.0.1. داخل صورة العرض فقط بيتم تحديد 0.0.0.0 صراحةً مع نشر منفذ الجهاز على 127.0.0.1. في الإنتاج الافتراضي 0.0.0.0 داخل الشبكة الخاصة. اختبار الإنتاج المعزول يفرض 127.0.0.1 |
| MONGO_URL، REDIS_URL | روابط خاصة بالخادم. Mongo replica set تدعم المعاملات وRedis مع noeviction. Compose بيشتقهم من كلمات المرور |
| STORE_ORIGIN، ADMIN_ORIGIN، API_URL | الأصل الكامل بدون شرطة أخيرة للمتجر والإدارة ووجهة Nest الداخلية لـ Next. القيم العامة للأصلين بتُستخدم كمان في إعدادات الإطار وقت البناء |
| NEXT_PUBLIC_API_URL | عنوان HTTPS للـAPI من المتصفح. بدون /v1. متدخلش أسماء الخدمات الداخلية هنا |
| COMPOSE_PROJECT_NAME، RELEASE | ye-staging أو ye-production. مُعرّف Git SHA كامل 40 خانة من commit معتمد. ممنوع إعادة استخدامه لبناء مختلف |
| STORE_HOST، ADMIN_HOST، API_HOST | أسماء بدون بروتوكول أو مسارات. نفس الموقع الأساسي على HTTPS وشهادة واحدة. متستخدمش نطاقات المثال |
| MONGO_ROOT_PASSWORD، DB_PASSWORD، REDIS_PASSWORD، MFA_KEY | أربعة أسرار مستقلة. كل واحد 64 خانة hex عشوائية. كلمة مالك Mongo غير مستخدم المتجر. تغيير ملف البيئة وحده مش بيغير مستخدمي Mongo على volume قديم. احتفظ بمفتاح MFA الحالي |
| API_SECRETS | مسار ملف env خاص بخدمة API، صلاحية 0600. خلي الملف فاضي لو مفيش مزودين. احذف السطور الاختيارية غير المفعّلة بالكامل |
| TLS_DIR، AGE_RECIPIENT، BACKUP_DIR | مجلد شهادات Certbot. مفتاح age عام. مجلد محمي بعيد للنسخ. المفتاح الخاص بعيد عن خادم البيع |
| ADMIN_EMAIL، ADMIN_PASSWORD | مؤقتين لأول bootstrap فقط. كلمة المرور 12 إلى 128 حرف. متحفظهمش في compose أو ملف دائم |
| DELIVERY_URL، DELIVERY_TOKEN | مع بعض في API_SECRETS. HTTPS وBearer بطول 24 حرف على الأقل. استقبال password-reset يحتاج تأمين الكود. إشعارات الطلب تستقبل id وevent وnumber وphone وقالب اختياري. راجع عدم تكرار الإرسال حسب id. لا رسائل اختبار حقيقية |
| MEDIA_BUCKET، AWS_REGION، MEDIA_ENDPOINT | تفعيل نسخة وسائط عمومية بمخزن S3 متوافق. مطلوب region مع bucket. endpoint اختياري HTTPS بأسلوب path. بيانات AWS من دور الخادم أو سلسلة SDK القياسية مثل AWS_ACCESS_KEY_ID وAWS_SECRET_ACCESS_KEY وAWS_SESSION_TOKEN المؤقت. امنح GetObject وPutObject على catalog فقط. احظر القراءة العامة وفعّل التشفير وإدارة دورة الحياة |
| INDEX_STORE، GOOGLE_SITE_VERIFICATION | الفهرسة مقفولة افتراضيًا. فعّل فقط مع المتجر الحقيقي المنشور وHTTPS ومراجعة السياسات. قيمة إثبات Search Console علنية اختيارية |
| NEXT_PUBLIC_METRICS | true وقت البناء فقط إذا تم اعتماد الشركاء ونشر سياسة الخصوصية وتوصيل المستقبل. false افتراضيًا |
| METRICS_URL، METRICS_TOKEN، GA4_ID، META_PIXEL_ID، TIKTOK_PIXEL_ID | مستقبل HTTPS موثوق مع Bearer بطول 24 فأكثر ووجهة واحدة على الأقل. في API_SECRETS. القيم IDs عامة، التوكن سري. مطلوب تنفيذ وربط مزود التحليلات الفعلي في جهة الاستقبال |
| BROWSER_CHANNEL، REVIEW_SHOTS | chrome اختياري بدل Chromium في Playwright. استخدم REVIEW_SHOTS=1 للمراجعة المحلية على demo فقط |
| YE_ENV، CONTAINER_BUILD | مسار ملف التشغيل على الخادم. بناء Docker يحدد CONTAINER_BUILD=1 لتصدير Next standalone |

## عقد التحليلات

الموافقة اختيارية محفوظة على الجهاز تحت ye.consent.v1. مفيش قياس للعرض التجريبي. اختيار الرفض أو سحب الموافقة من آخر الصفحة يوقف الإرسال اللاحق. الطلب للمتجر POST /v1/shop/metric مع جلسة وCSRF وconsent. الـAPI بيبعت للمستقبل كائن فيه event وtargets. الأسماء view_item وadd_to_cart وbegin_checkout وpurchase، العملة EGP والقيم بالجنيه بعد التحويل من القروش. كل عنصر فيه item_id وquantity وprice. مفيش اسم شخص أو تليفون أو عنوان أو رابط أو سر تتبع في الإرسال الخارجي. الشراء بيتحسب من الطلب المعتمد عند فتح الإيصال، بمعرّف transaction_id مشتق على الخادم وحجز Redis NX. مطلوب من المستقبل حفظ المعرّف لمنع التكرار بعد استعادة الكاش. مفيش إعادة محاولة تلقائية للشراء عند فشل الإرسال، ومش كل عميل بيرجع للإيصال. اعتمد على قاعدة الطلبات للتقارير. التكامل مهيأ لوسيط يتحكم فيه المالك. مفيش أكواد إعلانات بتشتغل داخل صفحة الدفع أو اتصالات مباشرة من المتصفح بشركات التتبع.
