import { useState, useEffect, useRef } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, X, Moon, ArrowUpLeft } from 'lucide-react'
import { motion, useScroll, useTransform, useReducedMotion } from 'motion/react'
import { Button, Mark, Credit } from '@ye/ui'
import type { Section, Snapshot } from '@ye/contracts'
import { useTranslations } from 'next-intl'
import { type Of, useShop, savedSession } from './shop'
import Image, { getImageProps } from 'next/image'
import { Hero } from './cinema'
import { Frame, Grid } from './products'
import { shapes } from './discovery'
import { label } from './labels'
export function Links({ items }: { items: Snapshot['content']['menu'] }) {
  const { lang, href } = useShop()
  return (
    <>
      {items.map((v, i) => (
        <a key={i} href={href(v.href)}>
          {v.label[lang]}
        </a>
      ))}
    </>
  )
}
function Timer({ until }: { until: string }) {
  const t = useTranslations()
  const { now } = useShop()
  const [time, tick] = useState(now)
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const seconds = Math.ceil((Date.parse(until) - time) / 1000)
  if (seconds <= 0) return null
  return (
    <time dateTime={until}>
      {' '}
      {Math.floor(seconds / 86400)} {t('days')}{' '}
      <bdi>{new Date((seconds % 86400) * 1000).toISOString().slice(11, 19)}</bdi>
    </time>
  )
}
export function Announcement({ s }: { s: Of<'announcement'> }) {
  const { lang, page, tr } = useShop()
  const key = 'ye.dismiss.' + s.id + '.' + page.revision
  const [hidden, hide] = useState(false)
  const [i, set] = useState(0)
  useEffect(() => hide(!!savedSession(key)), [key])
  const lines = [s.title, ...(s.props.messages ?? [])]
  const step = (n: number) => set((i + n + lines.length) % lines.length)
  if (hidden) return null
  return (
    <aside className={'announcement ' + (s.props.ramadan ? 'night' : '')} data-tone={s.style.tone}>
      {lines.length > 1 && (
        <button aria-label={tr('الإعلان السابق', 'Previous message')} onClick={() => step(-1)}>
          {lang === 'ar' ? <ChevronRight /> : <ChevronLeft />}
        </button>
      )}
      <div>
        {s.props.ramadan && <Moon size={15} />}
        <span aria-live="polite">{lines[i % lines.length][lang]}</span>{' '}
        {s.props.link && <Links items={[s.props.link]} />}{' '}
        {s.props.until && <Timer until={s.props.until} />}
      </div>
      {lines.length > 1 && (
        <button aria-label={tr('الإعلان التالي', 'Next message')} onClick={() => step(1)}>
          {lang === 'ar' ? <ChevronLeft /> : <ChevronRight />}
        </button>
      )}
      <button
        className="dismiss"
        aria-label={tr('إخفاء الإعلان', 'Dismiss message')}
        onClick={() => {
          savedSession(key, '1')
          hide(true)
        }}
      >
        <X />
      </button>
    </aside>
  )
}
function Editorial({ s }: { s: Of<'editorial'> }) {
  const { lang, href } = useShop()
  const ref = useRef<HTMLDivElement>(null)
  const site = useShop().page.content
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const reduce =
    useReducedMotion() ||
    site.site?.motion?.scroll === false ||
    (site.theme.intensity && site.theme.intensity !== 'normal')
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-4%', '4%'])
  return (
    <div className="editorial" ref={ref}>
      <motion.img
        loading="lazy"
        style={!mounted || reduce ? {} : { y }}
        width="1600"
        height="720"
        alt={s.props.alt[lang]}
        srcSet={
          s.props.image.startsWith('/demo/')
            ? getImageProps({ src: s.props.image, alt: '', sizes: '100vw', width: 1600, height: 720 })
                .props.srcSet
            : s.props.image.startsWith('/library/')
              ? s.props.image + '?small=1 480w, ' + s.props.image + ' 1600w'
              : undefined
        }
        sizes="100vw"
        src={s.props.image}
      />
      <div>
        <h2>{s.title[lang]}</h2>
        <Button variant="light" asChild>
          <a href={href(s.props.action.href)}>{s.props.action.label[lang]}</a>
        </Button>
      </div>
    </div>
  )
}
function Featured({ s }: { s: Of<'featured'> }) {
  const { lang, products, href } = useShop()
  const t = useTranslations()
  const [option, set] = useState('all')
  const { slugs, limit } = s.props
  const items = products
    .filter(
      (p) => (!slugs.length || slugs.includes(p.slug)) && (option === 'all' || option === p.category),
    )
    .slice(0, limit)
  return (
    <div className="wrap">
      <div className="collection-title">
        <h2>{s.title[lang]}</h2>
        <div className="filters">
          {['all', 'sun', 'optical'].map((key) => (
            <button key={key} aria-pressed={option === key} onClick={() => set(key)}>
              {t(key)}
            </button>
          ))}
        </div>
      </div>
      {items.length ? <Grid items={items} rail /> : <p>{t('emptySearch')}</p>}
      <a className="under" href={href('/products')}>
        {t('showAll')}
      </a>
      {items.some((p) => p.demo) && <p className="notice">{t('demo')}</p>}
    </div>
  )
}
export function Footer({ s }: { s: Of<'footer'> }) {
  const { page, tr, lang, href } = useShop()
  const { site, menu, whatsapp } = page.content
  const groups = [
    { label: tr('تسوّق', 'Shop'), items: menu },
    { label: tr('المساعدة', 'Help'), items: s.props.links },
  ].filter((g) => g.items.length)
  const social = [...(s.props.social ?? []), ...(s.props.newsletter ? [s.props.newsletter] : [])]
  return (
    <footer role="contentinfo" className="foot">
      <div className="wrap">
        <div className="foot-identity">
          <a href={href('/')}>
            {site?.logo ? (
              <img alt={site.name?.[lang] ?? 'Youssef'} width="120" src={site.logo} />
            ) : (
              (site?.name?.[lang] ?? <Mark />)
            )}
          </a>
          {whatsapp && (
            <a dir="ltr" href={'https://wa.me/' + whatsapp}>
              {'0' + whatsapp.slice(2)}
              <ArrowUpRight size={15} />
            </a>
          )}
        </div>
        <div className="foot-links">
          {groups.map((g) => (
            <div key={g.label}>
              <nav aria-label={g.label}>
                <Links items={g.items} />
              </nav>
              <details>
                <summary>{g.label}</summary>
                <Links items={g.items} />
              </details>
            </div>
          ))}
        </div>
        <div className="foot-end">
          <span>© {s.title[lang]}</span>
          {social.length > 0 && (
            <div>
              <Links items={social} />
            </div>
          )}
          <Credit />
        </div>
      </div>
    </footer>
  )
}
export function Body({ s }: { s: Section }) {
  const { lang, open, href, tr, page, now } = useShop()
  const heading = <h2>{s.title[lang]}</h2>
  switch (s.type) {
    case 'hero':
      return <Hero section={s} />
    case 'featured':
      return <Featured s={s} />
    case 'announcement':
      return <Announcement s={s} />
    case 'categories': {
      const images = s.props.images
      return (
        <div className="wrap">
          {heading}
          <div className="tiles">
            {s.props.links.map((link, i) => (
              <a key={i} href={href(link.href)}>
                {images?.[i] && (
                  <Image
                    unoptimized={!images[i].startsWith('/demo/')}
                    sizes="(max-width: 680px) 64vw, 30vw"
                    loading="lazy"
                    width={508}
                    height={1024}
                    src={images[i]}
                    alt=""
                  />
                )}
                <span>
                  {link.label[lang]}
                  {lang === 'ar' ? <ArrowUpLeft /> : <ArrowUpRight />}
                </span>
              </a>
            ))}
          </div>
        </div>
      )
    }
    case 'shapes':
      return (
        <div className="wrap">
          {heading}
          <div className="shapes">
            {shapes.map((shape) => (
              <a key={shape} href={href('/products?shape=' + encodeURIComponent(shape))}>
                <Frame shape={shape} />
                {label(shape, lang)}
              </a>
            ))}
          </div>
        </div>
      )
    case 'collections':
    case 'brands':
      return (
        <div className="wrap">
          {heading}
          <div className="names">
            <Links items={s.props.links} />
          </div>
          {s.type === 'brands' && (
            <p className="notice">
              {tr(
                'الأسماء مرجعية فقط ولا تعني إننا موزّع معتمد.',
                'Names are references only. No reseller affiliation is implied.',
              )}
            </p>
          )}
        </div>
      )
    case 'editorial':
      return <Editorial s={s} />
    case 'quiz':
      return (
        <div className="wrap pitch">
          <Frame shape="Cat eye" />
          {heading}
          <Button className="orange" onClick={() => open('quiz')}>
            {s.props.button[lang]}
          </Button>
        </div>
      )
    case 'campaign':
      return !s.props.until || Date.parse(s.props.until) > now ? (
        <div className={'wrap pitch ' + (s.props.ramadan ? 'night' : 'blue')}>
          {s.props.ramadan && <Moon size={50} />} {heading}
          {s.props.until && <Timer until={s.props.until} />}
          <Button variant="light" asChild>
            <a href={href(s.props.action.href)}>{s.props.action.label[lang]}</a>
          </Button>
        </div>
      ) : null
    case 'countdown':
      return Date.parse(s.props.until) > now ? (
        <div className="wrap">
          {heading}
          <Timer until={s.props.until} />
        </div>
      ) : null
    case 'character':
      return (
        <div className="wrap">
          {heading}
          <img
            className={s.props.effect}
            loading="lazy"
            width="200"
            height="200"
            src={s.props.image}
            alt={s.props.alt[lang]}
          />
        </div>
      )
    case 'services': {
      const approved = s.props.items.filter((i) => i.verified)
      return approved.length ? (
        <div className="wrap">
          {heading}
          {approved.map(({ text }, i) => (
            <p key={i}>{text[lang]}</p>
          ))}
        </div>
      ) : null
    }
    case 'testimonials':
      return s.props.verified && s.props.quotes.length ? (
        <div className="wrap">
          {heading}
          {s.props.quotes.map((q, i) => (
            <blockquote key={i}>{q[lang]}</blockquote>
          ))}
        </div>
      ) : page.demo ? (
        <div className="wrap split">
          {heading}
          <p>{tr('لسه مفيش تقييمات موثّقة.', 'No verified reviews yet.')}</p>
        </div>
      ) : null
    case 'faq':
      return (
        <div className="wrap">
          {heading}
          {s.props.items.map((item, i) => (
            <details key={i}>
              <summary>{item.question[lang]}</summary>
              {item.answer[lang]}
            </details>
          ))}
        </div>
      )
    case 'newsletter':
      return (
        <div className="wrap">
          {heading}
          <Links items={[s.props.action]} />
        </div>
      )
    case 'footer':
      return <Footer s={s} />
    case 'rich':
      return (
        <div className="wrap">
          {heading}
          <div>
            {s.props.blocks.map(({ kind, text }, i) => {
              const Tag = kind === 'paragraph' ? 'p' : kind === 'strong' ? 'strong' : 'em'
              return <Tag key={i}>{text[lang]}</Tag>
            })}
          </div>
        </div>
      )
    default: {
      const exhaustive: never = s
      return exhaustive
    }
  }
}
export function Block({ s }: { s: Section }) {
  return (
    <section
      id={s.id}
      className={'block-' + s.type}
      data-tone={s.style.tone}
      data-align={s.style.align}
      data-space={s.style.spacing}
      data-mobile-tone={s.mobile.tone}
      data-mobile-align={s.mobile.align}
      data-mobile-space={s.mobile.spacing}
    >
      <Body s={s} />
    </section>
  )
}
