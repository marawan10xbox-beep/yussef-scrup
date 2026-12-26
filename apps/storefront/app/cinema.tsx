import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Pause, Play, ChevronsRight, RotateCcw, Plus } from 'lucide-react'
import { Button } from '@ye/ui'
import { heroTitle } from '@ye/contracts'
import { useTranslations } from 'next-intl'
import { Mascot } from './mascot'
import type { Pose } from './portrait-model'
import { type Of, useShop, savedSession } from './shop'

function useIntro() {
  const { theme, site } = useShop().page.content
  const m = site?.motion
  const root = useRef<HTMLDivElement>(null)
  const [playing, play] = useState(false)
  const [paused, pause] = useState(false)
  const [take, replay] = useState(0)
  const [reduced, reduce] = useState(true)
  const skip = useRef(() => {})
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () =>
      reduce(
        media.matches ||
          (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ===
            true ||
          (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 2) ||
          !!m?.reduced ||
          !!m?.character ||
          m?.visible === false ||
          (!!theme.intensity && theme.intensity !== 'normal') ||
          (m?.mobile === false && innerWidth < 760),
      )
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [m, theme.intensity])
  useEffect(() => {
    const el = root.current
    if (!el || reduced || paused) {
      play(false)
      return
    }
    let dead = false,
      cleanup = () => {}
    import('gsap')
      .then(({ gsap }) => {
        if (dead) return
        const ctx = gsap.context(() => {
          const intro =
            take > 0 ||
            (m?.intro !== false &&
              m?.replay !== 'manual' &&
              (m?.replay === 'always' || !savedSession('ye.intro')) &&
              window.scrollY < 100)
          savedSession('ye.intro', 'seen')
          let visible = true
          const pose: Pose = {
            rise: 1,
            frame: 1,
            reach: 1,
            wink: 0,
            blink: 0,
            lookX: 0,
            lookY: 0,
            breath: 0,
            smile: 1,
            shine: 0,
          }
          const mount = el.querySelector<HTMLElement>('[data-mascot]')
          let dispose = () => {}
          if (mount) {
            const canvas = document.createElement('canvas')
            canvas.setAttribute('aria-hidden', 'true')
            const lost = (e: Event) => {
              e.preventDefault()
              dispose()
            }
            import('./portrait-model')
              .then(({ createPortrait }) => {
                if (dead || !mount.isConnected) return
                const width = Math.max(
                  400,
                  Math.min(900, Math.round(mount.clientWidth * devicePixelRatio)),
                )
                const model = createPortrait(
                  canvas,
                  width,
                  m?.frame,
                  m?.style === 'fine' ? 9 : m?.style === 'bold' ? 21 : 15,
                )
                let last = 0,
                  prior = ''
                const draw = () => {
                  const now = performance.now()
                  if (!visible || now - last < 33) return
                  const key = [
                    pose.rise,
                    pose.frame,
                    pose.reach,
                    pose.wink,
                    pose.blink,
                    pose.lookX,
                    pose.lookY,
                    pose.breath,
                    pose.smile,
                    pose.shine,
                  ].join('|')
                  if (key === prior) return
                  model.render(pose)
                  last = now
                  prior = key
                }
                dispose = () => {
                  gsap.ticker.remove(draw)
                  canvas.removeEventListener('webglcontextlost', lost)
                  canvas.remove()
                  model.dispose()
                  dispose = () => {}
                }
                canvas.addEventListener('webglcontextlost', lost)
                draw()
                mount.append(canvas)
                gsap.ticker.add(draw)
              })
              .catch(() => dispose())
          }
          const idle = gsap
            .timeline({ repeat: -1, paused: true })
            .to(pose, { breath: 4, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: 1 })
            .to(pose, { blink: 1, duration: 0.1, yoyo: true, repeat: 1 }, 3.9)
            .to(pose, { shine: 1, duration: 1.6, yoyo: true, repeat: 1 }, 0.7)
            .to(
              '.drift',
              {
                y: (i) => (i === 1 ? 9 : -8),
                rotation: 2,
                duration: 2.4,
                repeat: 1,
                yoyo: true,
                ease: 'sine.inOut',
              },
              0,
            )
          idle.timeScale(m?.speed ?? 1)
          if (intro) {
            play(true)
            const timeline = gsap
              .timeline({
                defaults: { ease: 'power3.out' },
                onComplete: () => {
                  play(false)
                  if (visible) if (m?.idle !== false) idle.play()
                },
              })
              .fromTo(
                '.signature',
                { opacity: 1, clipPath: 'inset(0 0 0 100%)' },
                { clipPath: 'inset(0 0 0 0%)', duration: 0.65 },
              )
              .to('.signature', { opacity: 0, y: -18, duration: 0.28 }, 0.7)
              .from('.portrait', { opacity: 0, y: 130, duration: 0.88, ease: 'back.out(1.3)' }, 0.67)
              .from(pose, { lookX: 0.76, lookY: 0.62, duration: 0.32 }, 1.28)
              .to(pose, { blink: 1, duration: 0.1, yoyo: true, repeat: 1 }, 1.52)
              .from(pose, { smile: 0, duration: 0.4 }, 1.6)
              .from(pose, { frame: 0, duration: 1.16, ease: 'power1.inOut' }, 1.73)
              .fromTo(pose, { reach: 0 }, { reach: 0.91, duration: 0.67, ease: 'power2.inOut' }, 2.45)
              .to(pose, { reach: 1, duration: 0.35, ease: 'back.out(1.4)' }, 3.12)
              .to(pose, { wink: 1, duration: 0.13, repeat: 1, repeatDelay: 0.21, yoyo: true }, 3.35)
              .from('.orbit', { opacity: 0, scale: 0.8, y: 24, duration: 0.58, stagger: 0.08 }, 3.61)
              .from('.slogan', { opacity: 0.78, y: 8, duration: 0.5 }, 3.95)
              .from('.swoop', { clipPath: 'inset(0 0 0 100%)', duration: 0.48 }, 4.08)
            timeline.timeScale(m?.speed ?? 1)
            skip.current = () => timeline.progress(1)
          } else if (m?.idle !== false) idle.play()
          const move = gsap.quickTo(pose, 'lookX', { duration: 0.38 }),
            lift = gsap.quickTo(pose, 'lookY', { duration: 0.38 })
          const follow = (e: PointerEvent) => {
            if (m?.tracking === false) return
            move(2 * (e.clientX / window.innerWidth - 0.5))
            lift(-2 * (e.clientY / window.innerHeight - 0.5))
          }
          const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting
            if (visible) {
              if (!intro || !el.querySelector('.skip-intro')) if (m?.idle !== false) idle.resume()
            } else idle.pause()
          })
          observer.observe(el)
          el.addEventListener('pointermove', follow)
          el.addEventListener('pointerdown', follow)
          return () => {
            el.removeEventListener('pointermove', follow)
            el.removeEventListener('pointerdown', follow)
            observer.disconnect()
            dispose()
          }
        }, el)
        cleanup = () => ctx.revert()
      })
      .catch(() => play(false))
    return () => {
      dead = true
      cleanup()
    }
  }, [reduced, paused, take, m])
  return { root, playing, paused, pause, reduced, skip, replay }
}
function Cinema({ section }: { section: Of<'hero'> }) {
  const { lang, tr, href, open, products, page } = useShop()
  const { root, playing, paused, pause, reduced, skip, replay } = useIntro()
  const m = useShop().page.content.site?.motion
  const slide = section.props.slides[0]
  return (
    <div ref={root} className="stage wrap" style={{ background: m?.background }}>
      <div className="statement">
        <div className="slogan">
          <h1>{heroTitle(slide.title[lang], page.demo)}</h1>
          <svg aria-hidden="true" viewBox="0 0 292 30" className="swoop">
            <path fill="currentColor" d="M4 23C71-2 216-6 287 13Q295 16 287 19Q151 2 6 30Q-3 31 4 23Z" />
          </svg>
        </div>
        <div className="choice">
          <Button className="orange" onClick={() => open('quiz')}>
            {section.props.primary?.[lang] ?? tr('يلا نختار نضارتك', 'Find my frames')}
            {lang === 'ar' ? <ArrowLeft /> : <ArrowRight />}
          </Button>
          <a className="under" href={href(slide.action.href)}>
            {slide.action.label[lang]}
          </a>
        </div>
      </div>
      <div className="composition">
        <div className="sun-disc" />
        <div className="signature" lang="ar" dir="rtl" aria-hidden="true">
          يــوســف
        </div>
        <div
          className="portrait"
          data-mobile={m?.mobile}
          hidden={m?.visible === false}
          style={
            {
              '--model-scale': m?.scale ?? 1,
              '--small-model': m?.mobileScale ?? m?.scale ?? 1,
              '--rim': m?.frame,
              '--thickness': m?.style === 'fine' ? 9 : m?.style === 'bold' ? 21 : 15,
              translate: (m?.offset ?? 0) + '% 0',
            } as React.CSSProperties
          }
        >
          {m?.character ? <img src={m.character} alt="" /> : <Mascot />}
        </div>
        <svg viewBox="0 0 700 560" className="flourish" aria-hidden="true" fill="none">
          <path
            stroke="var(--accent)"
            strokeWidth="8"
            strokeLinecap="round"
            d="M524 111Q549 88 550 81M539 134Q574 119 582 121M507 88L514 62"
          />
          <path
            fill="var(--link)"
            d="M167 70Q168 105 200 108Q167 110 164 143Q162 111 135 108Q164 101 167 70M561 389Q565 408 582 410Q564 411 562 432Q559 414 541 411Q559 408 561 389"
          />
          <path
            stroke="var(--accent)"
            strokeWidth="5"
            strokeLinecap="round"
            d="M91 279l-20 7m29 11-14 12m2-47-15-3"
          />
        </svg>
        {(m?.floating?.map((id) => products.find((p) => p.slug === id)) ?? products.slice(0, 3)).map(
          (p, i) =>
            p && (
              <button
                key={i}
                className={'orbit float' + i}
                onClick={() => open({ p })}
                aria-label={tr('شوف الإطار ', 'View frame ') + p.name[lang]}
              >
                <img className="drift" src={p.image} alt="" width="420" height="280" />
              </button>
            ),
        )}
      </div>
      {!reduced && (
        <div className="playback">
          {playing ? (
            <button className="skip-intro" onClick={() => skip.current()}>
              {tr('تخطّي المقدمة', 'Skip intro')}
              <ChevronsRight size={16} />
            </button>
          ) : (
            <>
              <button
                aria-label={paused ? tr('تشغيل', 'Play') : tr('إيقاف الحركة', 'Pause motion')}
                onClick={() => {
                  replay(0)
                  pause(!paused)
                }}
              >
                {paused ? <Play size={17} /> : <Pause size={17} />}
              </button>
              <button
                aria-label={tr('إعادة المقدمة', 'Replay intro')}
                onClick={() => {
                  pause(false)
                  replay((t) => t + 1)
                }}
              >
                <RotateCcw size={17} />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
export function Hero({ section }: { section: Of<'hero'> }) {
  const { lang, href, open, products, page } = useShop()
  const t = useTranslations()
  const { slides, cinematic } = section.props
  const slide = slides[0]
  const p = products.find((p) => p.slug === slide.productSlug)
  return (
    <div className="show">
      {cinematic ? (
        <Cinema section={section} />
      ) : (
        <div
          className="photo-hero"
          style={{ '--focus': (slide.focus ?? 30) + '%' } as React.CSSProperties}
        >
          <img src={slide.image} alt={slide.alt[lang]} fetchPriority="high" className="cover" />
          <div className="wrap photo-copy">
            <h1>{heroTitle(slide.title[lang], page.demo)}</h1>
            <Button asChild variant="light">
              <a href={href(slide.action.href)}>{slide.action.label[lang]}</a>
            </Button>
          </div>
          {p && (
            <button
              className="spot"
              onClick={() => open({ p })}
              aria-label={t('details') + ' ' + p.name[lang]}
            >
              <Plus />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
