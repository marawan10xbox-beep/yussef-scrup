import { createContext, useContext, useEffect, useState } from 'react'
import { defaults, heroTitle, cairo, toUTC, csvCell, type session } from '@ye/contracts'
import type { Locale } from '@ye/shared'
import type { z } from 'zod'
export type Account = z.infer<typeof session>
export type Call = (
  path: string,
  method?: string,
  body?: unknown,
  csrf?: string,
  password?: string,
) => Promise<unknown>
export type Data = Record<string, unknown>
export type Row = { id: string; value: Data; expected: string | null }
export type Schema = {
  properties?: Record<string, Schema>
  oneOf?: Schema[]
  items?: Schema
  type?: string
  enum?: string[]
  format?: string
  default?: unknown
  const?: unknown
  required?: string[]
  minimum?: number
  maximum?: number
  minItems?: number
  pattern?: string
}
export const origin = process.env.NEXT_PUBLIC_STORE_ORIGIN ?? 'http://localhost:3000'
export const Desk = createContext(
  {} as {
    lang: Locale
    t: (ar: string, en: string) => string
    name: (s: string) => string
    account: Account
    api: Call
    go: (s: string) => void
    notify: (s: string) => void
    fail: (e: unknown) => void
  },
)
export const useDesk = () => useContext(Desk)
export const labels: Record<string, string> = {
  home: 'الرئيسية',
  analytics: 'ملخص الأداء',
  reports: 'التقارير التفصيلية',
  pageSections: 'الأقسام المحفوظة',
  themes: 'المظاهر المحفوظة',
  revenue: 'الإيراد المؤكد',
  net: 'صافي الإيراد',
  confirmed: 'مدفوعات مؤكدة',
  pending: 'تحويلات معلقة',
  shipments: 'بانتظار الشحن',
  average: 'متوسط المدفوع',
  returns: 'المرتجعات',
  refunds: 'المبالغ المستردة',
  customers: 'عملاء جدد',
  regions: 'المحافظات',
  days: 'الأيام',
  empty: 'نفد',
  low: 'مخزون قليل',
  products: 'المنتجات',
  variants: 'الموديلات والأسعار',
  inventory: 'المخزون',
  orders: 'الطلبات',
  inbox: 'مراجعة الدفع',
  campaigns: 'الحملات',
  coupons: 'الكوبونات',
  promotions: 'قواعد الخصم',
  media: 'مكتبة الوسائط',
  studio: 'محرر الموقع',
  theme: 'المظهر',
  cards: 'كروت المنتجات',
  motion: 'الشخصية والحركة',
  site: 'إعدادات الموقع',
  business: 'الضريبة والإشعارات',
  methods: 'طرق الدفع',
  shippingZones: 'مناطق الشحن',
  shippingRates: 'أسعار الشحن',
  team: 'الفريق والأمان',
  audit: 'سجل النشاط',
  tickets: 'طلبات الدعم',
  brands: 'الماركات',
  collections: 'المجموعات',
  categories: 'الأقسام',
  materials: 'الخامات',
  attributes: 'الخصائص',
  shapes: 'الأشكال',
  colors: 'الألوان',
  lensOptions: 'العدسات',
  measurements: 'المقاسات',
  menu: 'القائمة',
  whatsapp: 'واتساب',
  nickname: 'اسم داخلي',
  enabled: 'مفعّل',
  title: 'العنوان',
  ar: 'العربية',
  en: 'الإنجليزية',
  style: 'النمط',
  mobile: 'الموبايل',
  locales: 'اللغات',
  start: 'البداية',
  end: 'النهاية',
  until: 'نهاية العد التنازلي',
  props: 'المحتوى',
  image: 'الصورة',
  images: 'الصور',
  alt: 'وصف الصورة',
  slides: 'الشرائح',
  action: 'الزر',
  primary: 'الزر الأساسي',
  focus: 'التركيز',
  cinematic: 'سينمائي',
  label: 'النص',
  href: 'الرابط',
  links: 'الروابط',
  messages: 'الرسائل',
  ramadan: 'رمضان',
  hero: 'الواجهة',
  announcement: 'شريط الإعلان',
  featured: 'المميزة',
  editorial: 'صورة وحملة',
  countdown: 'عداد',
  character: 'الشخصية',
  testimonials: 'التقييمات',
  faq: 'أسئلة شائعة',
  newsletter: 'النشرة',
  footer: 'التذييل',
  rich: 'محتوى',
  quiz: 'اختبار',
  campaign: 'حملة',
  services: 'الخدمات',
  limit: 'الحد',
  slugs: 'أكواد المنتجات',
  verified: 'تم التحقق والموافقة',
  items: 'العناصر',
  question: 'السؤال',
  answer: 'الإجابة',
  social: 'التواصل',
  tone: 'اللون',
  spacing: 'المسافة',
  align: 'المحاذاة',
  text: 'النص',
  button: 'الزر',
  name: 'الاسم',
  slug: 'الكود',
  brandId: 'كود الماركة',
  collectionIds: 'أكواد المجموعات',
  attributeIds: 'أكواد الخصائص',
  active: 'ظاهر',
  archived: 'مؤرشف',
  rank: 'الترتيب',
  gender: 'الفئة',
  price: 'سعر البيع',
  cost: 'التكلفة',
  minor: 'قرش',
  category: 'القسم',
  shape: 'الشكل',
  material: 'الخامة',
  publishAt: 'موعد النشر',
  manufacturedIn: 'بلد التصنيع',
  compareAt: 'قبل التخفيض',
  badge: 'الشارة',
  description: 'الوصف',
  related: 'منتجات مرتبطة',
  size: 'المقاس',
  color: 'اللون',
  swatch: 'عينة اللون',
  productId: 'كود المنتج',
  lensIds: 'أكواد العدسات',
  measurementsId: 'كود المقاس',
  onHand: 'الكمية الفعلية',
  reserved: 'محجوز',
  logo: 'الشعار',
  phone: 'الهاتف',
  address: 'العنوان',
  hours: 'المواعيد',
  privacy: 'الخصوصية',
  shipping: 'الشحن',
  terms: 'الشروط',
  about: 'عن المتجر',
  contact: 'اتصل بنا',
  cart: 'السلة',
  checkout: 'الدفع',
  product: 'المنتج',
  search: 'البحث',
  collection: 'المجموعة',
  popup: 'نافذة العرض',
  seasonal: 'مظهر مؤقت',
  paper: 'الخلفية',
  surface: 'السطح',
  ink: 'النص',
  accent: 'التمييز',
  link: 'الرابط',
  radius: 'الاستدارة',
  gap: 'المسافات',
  width: 'العرض',
  speed: 'السرعة',
  font: 'الخط',
  fontSize: 'حجم الخط',
  weight: 'سمك الخط',
  lineHeight: 'ارتفاع السطر',
  border: 'الحدود',
  shadow: 'الظل',
  ratio: 'النسبة',
  fit: 'عرض الصورة',
  alternate: 'صورة بديلة',
  background: 'الخلفية',
  brand: 'الماركة',
  wishlist: 'المفضلة',
  quick: 'نظرة سريعة',
  add: 'إضافة',
  stock: 'التوفر',
  swatches: 'الألوان',
  columns: 'الأعمدة',
  mobileColumns: 'أعمدة الموبايل',
  hover: 'عند المرور',
  scale: 'الحجم',
  visible: 'ظاهر',
  frame: 'الإطار',
  intro: 'المقدمة',
  idle: 'حركة هادئة',
  tracking: 'تتبع العين',
  scroll: 'التمرير',
  reduced: 'حركة أقل',
  kind: 'النوع',
  value: 'القيمة',
  minimum: 'الحد الأدنى',
  first: 'أول طلب',
  priority: 'الأولوية',
  stack: 'قابل للجمع',
  exclude: 'استبعاد',
  couponOnly: 'بكود فقط',
  maxUses: 'حد الاستخدام',
  perCustomer: 'لكل عميل',
  provider: 'الطريقة',
  recipient: 'المستلم',
  destination: 'وجهة الدفع',
  instructions: 'التعليمات',
  minutes: 'الدقائق',
  proof: 'الإيصال',
  governorates: 'المحافظات',
  service: 'الخدمة',
  freeAt: 'شحن مجاني من',
  taxIncludedPercent: 'الضريبة المتضمنة ٪',
  notifications: 'الإشعارات',
  templates: 'القوالب',
  event: 'الحدث',
  message: 'الرسالة',
  approve: 'اعتماد',
  reject: 'رفض',
  process: 'تجهيز',
  pack: 'تغليف',
  ship: 'شحن',
  deliver: 'تسليم',
  return: 'استرجاع',
  cancel: 'إلغاء',
  note: 'ملاحظة',
  collect: 'تحصيل',
  refund: 'رد مبلغ',
  detailLayout: 'ترتيب التفاصيل',
  seoTitle: 'عنوان البحث',
  seoDescription: 'وصف البحث',
  productSlug: 'كود المنتج',
  collectionCards: 'تصميم لكل مجموعة',
  collectionId: 'كود المجموعة',
  design: 'التصميم',
  mobileScale: 'حجم الموبايل',
  mobileSpacing: 'مسافة الموبايل',
  offset: 'الموضع',
  floating: 'أكواد الإطارات الطافية',
  replay: 'إعادة التشغيل',
  header: 'الرأس',
  intensity: 'شدة الحركة',
  nameFirst: 'الاسم فوق الصورة',
  priceBelow: 'السعر أسفل الاسم',
  original: 'السعر الأصلي',
  badgeColor: 'لون الشارة',
  badgeShape: 'شكل الشارة',
  offerId: 'كود الخصم',
  zoneId: 'كود المنطقة',
  group: 'حجم الباقة',
  code: 'الكود',
  origin: 'بلد المنشأ',
  minDays: 'أقل مدة بالأيام',
  favicon: 'أيقونة التبويب',
  megaImage: 'صورة القائمة',
  aboutImage: 'صورة عن المتجر',
  currency: 'عرض العملة',
  frameWidth: 'عرض الإطار',
  bridge: 'الكوبري',
  lensHeight: 'ارتفاع العدسة',
  lensWidth: 'عرض العدسة',
  temple: 'طول الذراع',
  values: 'القيم',
  parentId: 'كود القسم الرئيسي',
  surcharge: 'الزيادة',
  video: 'فيديو',
  effect: 'الحركة',
  blocks: 'الفقرات',
  quotes: 'الآراء',
}
export function csv(rows: unknown[][]) {
  const url = URL.createObjectURL(
    new Blob(['\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'Youssef.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
export function useDirty(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = true
    }
    document.body.dataset.dirty = '1'
    window.addEventListener('beforeunload', warn)
    return () => {
      delete document.body.dataset.dirty
      window.removeEventListener('beforeunload', warn)
    }
  }, [dirty])
}
export function blank(s: Schema): unknown {
  if (s.const !== undefined || s.default !== undefined) return s.const ?? s.default
  if (s.properties)
    return Object.fromEntries(
      Object.entries(s.properties)
        .filter(([k]) => s.required?.includes(k))
        .map(([k, v]) => [k, blank(v)]),
    )
  if (s.items) return Array.from({ length: s.minItems ?? 0 }, () => blank(s.items!))
  return (
    s.enum?.[0] ??
    (s.type === 'boolean'
      ? false
      : s.type === 'integer' || s.type === 'number'
        ? Math.max(0, s.minimum ?? 0)
        : s.pattern?.includes('a-f')
          ? '#202020'
          : '')
  )
}
export function Fields({
  schema: s,
  value: v,
  set,
  field = '',
  omit = [],
}: {
  schema: Schema
  value: unknown
  set: (v: unknown) => void
  field?: string
  omit?: string[]
}) {
  const { name, t, account } = useDesk(),
    [drag, move] = useState(0)
  const title = name(field)
  if (field === 'section' && s.oneOf) {
    const kind = String((v as Data)?.type ?? '')
    const selected = s.oneOf.find((def) => def.properties?.type?.const === kind)
    return (
      <>
        <label>
          {t('نوع القسم', 'Section type')}
          <select
            data-testid="section-kind"
            value={kind}
            onChange={(event) => {
              const next = defaults().find((section) => section.type === event.target.value)
              if (
                next &&
                confirm(
                  t(
                    'تغيير النوع هيستبدل محتوى القسم. نكمّل؟',
                    'Replace this section with the new defaults?',
                  ),
                )
              )
                set(next)
            }}
          >
            {s.oneOf
              .map((def) => String(def.properties?.type?.const))
              .map((type) => (
                <option key={type} value={type}>
                  {name(type)}
                </option>
              ))}
          </select>
        </label>
        {selected && <Fields key={kind} schema={selected} value={v} set={set} />}
      </>
    )
  }
  if (s.properties) {
    const data = (v ?? {}) as Data
    return (
      <div className="formgrid">
        {Object.entries(s.properties).map(([k, p]) => {
          if (omit.includes(k) || p.const !== undefined) return null
          const opt = !s.required?.includes(k) && p.default === undefined
          const change = (x: unknown) => {
            const n = { ...data, [k]: x }
            if (x === undefined) delete n[k]
            set(n)
          }
          const node = <Fields schema={p} value={data[k] ?? p.default} set={change} field={k} />
          return (
            <div key={k}>
              {opt && (
                <button
                  className="optional"
                  onClick={() => change(data[k] == null ? blank(p) : undefined)}
                >
                  {data[k] == null ? '+ ' : '− '}
                  {name(k)}
                </button>
              )}
              {(!opt || data[k] != null) &&
                (p.properties || p.items ? (
                  <details open={['props', 'name', 'price', 'slides', 'title'].includes(k) || undefined}>
                    <summary>{name(k)}</summary>
                    {node}
                  </details>
                ) : (
                  node
                ))}
            </div>
          )
        })}
      </div>
    )
  }
  if (s.items) {
    const a = (v ?? []) as unknown[]
    if (field === 'slides' && a.length) {
      const first = a[0] as Data
      const title = first.title as Record<string, string>
      return (
        <div className="blockrow">
          <Fields
            schema={s.items}
            value={{ ...first, title: { ...title, ar: heroTitle(title.ar, !!account.demo) } }}
            set={(next) => set([next, ...a.slice(1)])}
          />
        </div>
      )
    }
    function reorder(i: number, j: number) {
      const b = a.slice()
      b.splice(j, 0, ...b.splice(i, 1))
      set(b)
    }
    return (
      <>
        {a.map((x, i) => (
          <div
            className="blockrow"
            key={i}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.stopPropagation()
              reorder(drag, i)
            }}
          >
            <div className="line">
              <b draggable onDragStart={() => move(i)}>
                ⠿ {i + 1}
              </b>
              <button disabled={!i} onClick={() => reorder(i, i - 1)}>
                ↑
              </button>
              <button disabled={i === a.length - 1} onClick={() => reorder(i, i + 1)}>
                ↓
              </button>
              <button onClick={() => set(a.filter((_, j) => i !== j))}>{t('حذف', 'Remove')}</button>
            </div>
            <Fields
              schema={s.items!}
              field={field}
              value={x}
              set={(v) => set(a.map((y, j) => (i === j ? v : y)))}
            />
          </div>
        ))}
        <button onClick={() => set([...a, blank(s.items!)])}>+ {title}</button>
      </>
    )
  }
  const date = s.format === 'date-time' || ['start', 'end', 'until', 'publishAt'].includes(field)
  const num = ['integer', 'number'].includes(s.type ?? '')
  const hex =
    [
      'ink',
      'paper',
      'surface',
      'action',
      'hover',
      'accent',
      'link',
      'swatch',
      'badgeColor',
      'background',
      'frame',
    ].includes(field) && s.type === 'string'
  return (
    <label>
      {title}
      {date ? ' · Cairo' : ''}
      {['images', 'image', 'logo', 'aboutImage', 'megaImage', 'qr', 'character'].includes(field) &&
        typeof v === 'string' &&
        /^\\?\/(demo|library)\//.test(v) && <img alt="" width="140" src={origin + v} />}
      {s.enum ? (
        <select value={String(v ?? '')} onChange={(e) => set(e.target.value)}>
          {s.enum.map((x) => (
            <option value={x} key={x}>
              {t(
                (
                  {
                    unisex: 'للجميع',
                    women: 'حريمي',
                    men: 'رجالي',
                    kids: 'أطفال',
                    flat: 'مسطح',
                    sun: 'شمسي',
                    clear: 'شفاف',
                    polarized: 'مستقطب',
                    square: 'مربع',
                    pill: 'مستدير',
                    landscape: 'أفقي',
                    portrait: 'رأسي',
                    top: 'أعلى',
                    contain: 'احتواء',
                    cover: 'تغطية',
                    center: 'منتصف',
                    fixed: 'مبلغ ثابت',
                    percent: 'نسبة مئوية',
                    shipping: 'شحن مجاني',
                    bundle: 'باقة',
                    second: 'خصم على التاني',
                    bogo: 'اشتري واحدة والتانية هدية',
                    standard: 'عادي',
                    ramadan: 'رمضان',
                    flash: 'عرض سريع',
                    eid: 'العيد',
                    cod: 'عند الاستلام',
                    vodafone: 'فودافون كاش',
                    instapay: 'إنستاباي',
                    optional: 'اختياري',
                    required: 'مطلوب',
                    disabled: 'معطل',
                    ar: 'العربية',
                    en: 'الإنجليزية',
                    always: 'دائمًا',
                    session: 'كل جلسة',
                    manual: 'يدوي',
                    classic: 'كلاسيكي',
                    fine: 'رفيع',
                    bold: 'عريض',
                    sticky: 'ثابت أعلى الشاشة',
                    static: 'ضمن الصفحة',
                    open: 'مفتوح',
                    closed: 'مغلق',
                  } as Record<string, string>
                )[x] ?? x,
                x,
              )}
            </option>
          ))}
        </select>
      ) : s.type === 'boolean' ? (
        <input
          type="checkbox"
          checked={!!v}
          disabled={field === 'demo'}
          onChange={(e) => set(e.target.checked)}
        />
      ) : ['ar', 'en'].includes(field) ? (
        <textarea
          rows={2}
          dir={field === 'ar' ? 'rtl' : 'ltr'}
          value={String(v ?? '')}
          onChange={(e) => set(e.target.value)}
        />
      ) : (
        <input
          dir="ltr"
          type={date ? 'datetime-local' : hex ? 'color' : num ? 'number' : 'text'}
          step="any"
          min={num ? s.minimum : undefined}
          max={num ? s.maximum : undefined}
          readOnly={field === 'reserved'}
          value={date && v ? cairo(String(v)) : String(v ?? '')}
          onChange={(e) =>
            set(
              date ? toUTC(e.target.value.slice(0, 16)) : num ? Number(e.target.value) : e.target.value,
            )
          }
        />
      )}
    </label>
  )
}
