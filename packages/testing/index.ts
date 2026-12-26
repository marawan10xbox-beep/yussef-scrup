import { defaults, page, productBase, heroTagline } from '@ye/contracts'
const l = (ar: string, en: string) => ({ ar, en })
export const demoProducts = [
  [
    'zamalek',
    'الزمالك',
    'Zamalek',
    'sun',
    249000,
    'مستطيل',
    'Rectangular',
    'أسيتات',
    'Acetate',
    'أسود',
    'Black',
  ],
  [
    'maadi',
    'المعادي',
    'Maadi',
    'optical',
    185000,
    'دائري',
    'Round',
    'أسيتات',
    'Acetate',
    'عسلي',
    'Honey',
  ],
  ['dahab', 'دهب', 'Dahab', 'sun', 265000, 'طيار', 'Aviator', 'معدن', 'Metal', 'ذهبي', 'Gold'],
  [
    'gouna',
    'الجونة',
    'Gouna',
    'optical',
    219000,
    'مربع',
    'Square',
    'أسيتات',
    'Acetate',
    'شفاف',
    'Crystal',
  ],
  ['soma', 'سوما', 'Soma', 'sun', 299000, 'عين القطة', 'Cat eye', 'أسيتات', 'Acetate', 'أحمر', 'Red'],
  ['siwa', 'سيوة', 'Siwa', 'optical', 196000, 'هندسي', 'Geometric', 'معدن', 'Metal', 'ذهبي', 'Gold'],
  ['agami', 'العجمي', 'Agami', 'sun', 278000, 'بيضاوي', 'Oval', 'معدن', 'Metal', 'أسود', 'Black'],
].map(([slug, ar, en, category, minor, shape, s, material, m, color, c], rank) => ({
  ...productBase.parse({
    slug,
    name: l(String(ar), String(en)),
    category,
    price: { minor, currency: 'EGP' },
    image: '/demo/' + (rank < 4 ? rank : ['angle4', 'angle5', 'angle8'][rank - 4]) + '.webp',
    ...(rank === 0 || rank === 3
      ? { compareAt: { minor: Number(minor) + 50000, currency: 'EGP' }, badge: l('عرض', 'Sale') }
      : {}),
    material: l(String(material), String(m)),
    shape: l(String(shape), String(s)),
    demo: true,
  }),
  color: l(String(color), String(c)),
  rank,
}))
const action = { label: l('اكتشف المجموعة', 'Explore the collection'), href: '#frames' }
const menu = [
  { label: l('نظارات شمسية', 'Sunglasses'), href: '#sun' },
  { label: l('نظارات طبية', 'Optical'), href: '#optical' },
  { label: l('كل النظارات', 'All frames'), href: '#frames' },
  { label: l('عن يوسف', 'About'), href: '#about' },
]
const overrides: Record<string, unknown> = {
  hero: {
    props: {
      slides: [
        {
          title: l(heroTagline, 'Eyewear with character'),
          focus: 30,
          productSlug: 'zamalek',
          image: '/demo/sun.webp',
          alt: l('نظارة شمس سوداء بإطار عريض', 'Sculpted black sunglasses'),
          action,
        },
      ],
    },
  },
  featured: { id: 'frames', title: l('اختيارات يوسف', 'Youssef selects') },
  rich: {
    id: 'about',
    title: l('عن يــوســف', 'About Youssef'),
    props: {
      blocks: [
        {
          kind: 'paragraph',
          text: l(
            'من الزمالك لدهب، كل إطار هنا واخد اسمه من مكان بنحبه في مصر. دي مجموعة تجريبية للعرض فقط.',
            'From Zamalek to Dahab, each frame takes its name from a place we love in Egypt. This collection is a demonstration only.',
          ),
        },
      ],
    },
  },
  footer: { order: 20, props: { links: menu }, style: { tone: 'ink' } },
}
export const legacyPage = page.parse({
  theme: {},
  menu,
  sections: defaults()
    .slice(0, 14)
    .map((s) => ({
      ...s,
      enabled: Boolean(overrides[s.type]),
      ...(overrides[s.type] as object),
    })),
})
const nav = (ar: string, en: string, href: string) => ({ label: l(ar, en), href })
const people = [
  nav('حريمي', 'Women', '/category/women'),
  nav('رجالي', 'Men', '/category/men'),
  nav('أطفال', 'Kids', '/category/kids'),
]
const offers = nav('العروض', 'Offers', '/offers')
const brands = [
  'Ray-Ban',
  'Persol',
  'Prada',
  'Gucci',
  'Versace',
  'Giorgio Armani',
  'Dolce & Gabbana',
  'Lacoste',
  'Dior',
  'Cartier',
  'Chloé',
  'BOLON',
  'MOLSION',
  'PARIM',
]
const showcase: Record<string, unknown> = {
  announcement: {
    order: 0,
    title: l('مجموعة تجريبية للعرض فقط', 'Demo collection · Not for sale'),
    props: {
      messages: [l('محتار؟ جرّب اختبار النضارة', 'Try our frame finder')],
      link: nav('اكتشفها', 'Explore', '/products'),
    },
    style: { tone: 'ink' },
  },
  categories: {
    order: 2,
    title: l('بتدوّر على إيه؟', 'Shop by category'),
    props: { links: people, images: people.map((_, i) => '/demo/look' + i + '.webp') },
  },
  shapes: { order: 3, title: l('شكل يليق عليك', 'Find your shape') },
  featured: { order: 4, id: 'frames', title: l('الأكثر مبيعًا · تجريبي', 'Best sellers · Demo') },
  brands: {
    order: 5,
    title: l('دليل الماركات', 'Brand index'),
    props: {
      links: brands.map((b) =>
        nav(
          b,
          b,
          '/brand/' + b.toLowerCase().replaceAll(' & ', '-').replaceAll(' ', '-').replace('é', 'e'),
        ),
      ),
    },
  },
  editorial: {
    order: 6,
    title: l('شمس الزمالك', 'Zamalek in the sun'),
    props: {
      image: '/demo/sun.webp',
      alt: l('إطار الزمالك الأسود', 'Black Zamalek frame'),
      action: nav('شوف الزمالك', 'Shop the look', '/product/zamalek'),
    },
  },
  quiz: {
    order: 7,
    title: l('إيه النضارة اللي تشبهك؟', 'Which frame feels like you?'),
    props: { button: l('ابدأ الاختبار', 'Take the quiz') },
  },
  campaign: {
    order: 8,
    title: l('اختيارات بسعر أقل', 'The sale edit'),
    props: { ramadan: false, action: offers },
  },
  testimonials: { order: 9, title: l('آراء العملاء', 'Customer reviews') },
  services: { order: 10, title: l('خدمات يوسف', 'Our services') },
  rich: { ...(overrides.rich as object), order: 11 },
  footer: {
    order: 20,
    style: { tone: 'ink' },
    props: {
      links: [
        nav('عن يوسف', 'About', '/about'),
        nav('كلّمنا', 'Contact', '/contact'),
        nav('أسئلة متكررة', 'FAQ', '/faq'),
        nav('الشحن', 'Shipping', '/policy/shipping'),
        nav('الاسترجاع', 'Returns', '/policy/returns'),
        nav('الخصوصية', 'Privacy', '/policy/privacy'),
        nav('تتبّع طلبك', 'Track order', '/tracking'),
      ],
      social: [nav('واتساب', 'WhatsApp', 'https://wa.me/201007115292')],
    },
  },
}
export const demoPage = page.parse({
  theme: {},
  whatsapp: '201007115292',
  menu: [
    ...people,
    nav('شمسي', 'Sunglasses', '/category/sun'),
    nav('طبي', 'Optical', '/category/optical'),
    nav('الماركات', 'Brands', '/brands'),
    offers,
  ],
  sections: defaults().map((s) => {
    if (s.type === 'hero') {
      const legacy = legacyPage.sections[0]
      if (legacy.type !== 'hero') throw Error()
      const [first] = legacy.props.slides
      return {
        ...legacy,
        order: 1,
        props: {
          cinematic: true,
          primary: l('يلا نختار نضارتك', 'Find my frames'),
          slides: [
            { ...first, action: nav('اكتشف الكولكشن', 'Explore collection', '/collection/cairo') },
          ],
        },
      }
    }
    return { ...s, enabled: !!showcase[s.type], ...(showcase[s.type] as object) }
  }),
})
