import { useState, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { DndContext } from '@dnd-kit/core'
import { SortableContext, useSortable, arrayMove, verticalListSortingStrategy } from '@dnd-kit/sortable'
import {
  snapshot,
  page,
  defaults,
  registry,
  cairo,
  toUTC,
  cardDesign,
  motionDesign,
  siteDesign,
  type Snapshot,
  type Section,
} from '@ye/contracts'
import { theme } from '@ye/design-tokens'
import { z } from 'zod'
import { Fields, origin, useDesk, useDirty, type Row, type Schema } from './fields'
type Content = Snapshot['content']
const presets: Record<string, Content['theme']> = {
  Youssef: theme.parse({}),
  Ramadan: theme.parse({ paper: '#fff9ea', accent: '#f7be59', link: '#11504c', radius: 10 }),
  Eid: theme.parse({
    paper: '#fff4fa',
    surface: '#f3e5f3',
    accent: '#ff87b8',
    link: '#722277',
    radius: 24,
  }),
  Summer: theme.parse({
    paper: '#f3fbff',
    surface: '#dff0fa',
    accent: '#5bdccc',
    link: '#005ba7',
    radius: 6,
  }),
  'Black Friday': theme.parse({
    ink: '#111111',
    paper: '#ffffff',
    surface: '#eeeeee',
    accent: '#c9f431',
    link: '#191919',
    button: 'square',
  }),
}
function Sort({
  s,
  select,
  active,
  shift,
  index,
  count,
}: {
  s: Section
  select: () => void
  active: boolean
  shift: (n: number) => void
  index: number
  count: number
}) {
  const { name, t } = useDesk()
  const { setNodeRef, attributes, listeners, transform } = useSortable({ id: s.id })
  return (
    <div
      className="node"
      data-active={active}
      ref={setNodeRef}
      style={{ transform: transform ? 'translateY(' + transform.y + 'px)' : undefined }}
    >
      <button
        {...attributes}
        {...listeners}
        style={{ touchAction: 'none' }}
        aria-label={t('اسحب', 'Drag')}
      >
        ⠿
      </button>
      <button onClick={select}>
        {s.enabled ? '● ' : '○ '}
        {s.nickname || name(s.type)}
      </button>
      <button aria-label={t('لأعلى', 'Up')} disabled={!index} onClick={() => shift(index - 1)}>
        ↑
      </button>
      <button
        aria-label={t('لأسفل', 'Down')}
        disabled={index === count - 1}
        onClick={() => shift(index + 1)}
      >
        ↓
      </button>
    </div>
  )
}
function Preview({ data, cards }: { data: Snapshot; cards: boolean }) {
  const { lang, t } = useDesk(),
    [l, locale] = useState(lang),
    [width, size] = useState(1280),
    [scale, zoom] = useState(1)
  const frame = useRef<HTMLIFrameElement>(null),
    box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current!
    const observer = new ResizeObserver(() => zoom(Math.min(1, el.clientWidth / width)))
    observer.observe(el)
    const send = () => frame.current?.contentWindow?.postMessage({ snapshot: data, cards }, origin)
    function receive(e: MessageEvent) {
      if (e.source === frame.current?.contentWindow && e.origin === origin && e.data === 'studio-ready')
        send()
    }
    window.addEventListener('message', receive)
    send()
    return () => {
      observer.disconnect()
      window.removeEventListener('message', receive)
    }
  }, [width, data, cards, l])
  return (
    <div className="canvas">
      <div className="line">
        {[1280, 768, 390].map((n) => (
          <button key={n} aria-pressed={width === n} onClick={() => size(n)}>
            {n}
          </button>
        ))}
        <button onClick={() => locale(l === 'ar' ? 'en' : 'ar')}>{l === 'ar' ? 'EN' : 'عربي'}</button>
      </div>
      <div className="device" ref={box} dir="ltr">
        <iframe
          ref={frame}
          title={t('معاينة', 'Preview')}
          src={origin + '/' + l + '/studio'}
          style={{
            width,
            height: 690 / scale,
            transform: 'scale(' + scale + ')',
            marginLeft: 'max(0px, calc(50% - ' + (width * scale) / 2 + 'px))',
          }}
        />
      </div>
    </div>
  )
}
export function Builder({ tab }: { tab: string }) {
  const { api, t } = useDesk()
  const q = useQuery({
    queryKey: ['draft'],
    queryFn: async () => snapshot.parse(await api('admin/page')),
    gcTime: 0,
  })
  return q.data ? (
    <Editor initial={q.data} tab={tab} />
  ) : (
    <p>{q.isError ? t('تعذّر فتح المسودة', 'Cannot open draft') : t('لحظة…', 'Loading…')}</p>
  )
}
function Editor({ initial, tab }: { initial: Snapshot; tab: string }) {
  const { api, t, name, account, notify, fail, lang, go } = useDesk()
  const [saved, save] = useState(initial),
    [history, record] = useState([initial.content]),
    [pos, jump] = useState(0),
    [selected, pick] = useState(initial.content.sections.find((x) => x.type === 'hero')?.id ?? ''),
    [busy, lock] = useState(false),
    [error, stop] = useState(false),
    [at, schedule] = useState(''),
    presetsQuery = useQuery({
      queryKey: ['sectionPresets'],
      queryFn: () => api('admin/manage/pageSections') as Promise<Row[]>,
    })
  const preset = (presetsQuery.data ?? []).map((r) => r.value.section as Section)
  const c = history[pos],
    site = c.site ?? {},
    list = [...c.sections].sort((a, b) => a.order - b.order),
    idx = list.findIndex((x) => x.id === selected),
    s = list[idx],
    valid = page.safeParse(c)
  const dirty = !valid.success || JSON.stringify(valid.data) !== JSON.stringify(saved.content)
  useDirty(dirty)
  const logs = useQuery({
    queryKey: ['history', saved.revision],
    queryFn: () =>
      api('admin/history') as Promise<{
        published?: Content
        at?: string
        revisions: { value: { revision: number; content: Content } }[]
      }>,
  })
  const themes = useQuery({
    queryKey: ['themes'],
    queryFn: () => api('admin/manage/themes') as Promise<Row[]>,
  })
  function edit(next: Content) {
    const entries = [...history.slice(0, pos + 1), next].slice(-60)
    record(entries)
    jump(entries.length - 1)
  }
  function reorder(items: Section[]) {
    edit({ ...c, sections: items.map((v, i) => ({ ...v, order: i })) })
  }
  function insert(v: Section) {
    const id = 'section-' + crypto.randomUUID()
    reorder([...list, { ...v, id }])
    pick(id)
  }
  async function send(mode: string) {
    if (busy || !valid.success) return
    lock(true)
    try {
      const input = { ...saved, content: valid.data }
      const response = snapshot.parse(
        await api(
          'admin/page/' + mode,
          'PUT',
          mode === 'schedule' ? { input, at: at ? toUTC(at) : null } : input,
          account.csrf,
        ),
      )
      save(response)
      stop(false)
      notify(mode === 'draft' ? t('اتحفظت المسودة', 'Draft saved') : t('تم التحديث', 'Updated'))
    } catch (e) {
      stop(true)
      fail(e)
    } finally {
      lock(false)
    }
  }
  useEffect(() => {
    if (!dirty || busy || error || !valid.success || !account.permissions.includes('cms-publish')) return
    const id = setTimeout(() => void send('draft'), 1500)
    return () => clearTimeout(id)
  }, [c, busy, error, dirty])
  const update = (x: Partial<Content>) => edit({ ...c, ...x })
  const change = (x: Partial<typeof site>) => update({ site: { ...site, ...x } })
  function fields(def: z.ZodType, v: unknown, set: (x: unknown) => void, omit: string[] = []) {
    return (
      <Fields
        schema={z.toJSONSchema(def, { io: 'input', unrepresentable: 'any' }) as Schema}
        value={v}
        set={set}
        omit={omit}
      />
    )
  }
  const themeMenu = {
    ...presets,
    ...Object.fromEntries((themes.data ?? []).map((r) => [r.id, r.value.tokens as Content['theme']])),
  }
  const area = tab
  return (
    <fieldset disabled={!account.permissions.includes('cms-publish')}>
      <div className="line toolbar">
        <button disabled={!pos} onClick={() => jump(pos - 1)}>
          ↶ {t('تراجع', 'Undo')}
        </button>
        <button
          aria-label={t('إعادة', 'Redo')}
          disabled={pos === history.length - 1}
          onClick={() => jump(pos + 1)}
        >
          ↷
        </button>
        <small>
          v{saved.revision} {dirty ? '●' : ''}
        </small>
        <button disabled={busy || !valid.success} onClick={() => send('draft')}>
          {t('حفظ', 'Save')}
        </button>
        <button
          className="primary"
          disabled={busy || !valid.success}
          onClick={() =>
            confirm(t('نشر وإلغاء أي جدولة سابقة؟', 'Publish and clear any scheduled release?')) &&
            send('publish')
          }
        >
          {t('نشر', 'Publish')}
        </button>
      </div>
      {!valid.success && (
        <p role="alert">
          {t('راجع البيانات وتباين الألوان', 'Check values and contrast')} ·{' '}
          {valid.error.issues.map((x) => x.path.join('.') + ' ' + x.message).join(' / ')}
        </p>
      )}
      <div className="builder">
        <section className="structure">
          <details>
            <summary>{t('النسخ والجدولة', 'History & scheduling')}</summary>
            {logs.data?.at && <p>{cairo(logs.data.at)}</p>}
            <label>
              Cairo
              <input type="datetime-local" value={at} onChange={(e) => schedule(e.target.value)} />
            </label>
            <button disabled={busy || (!at && !logs.data?.at)} onClick={() => send('schedule')}>
              {at ? t('جدولة', 'Schedule') : t('إلغاء الجدولة', 'Cancel schedule')}
            </button>
            {logs.data?.published && (
              <button
                onClick={() =>
                  confirm(t('تجاهل المسودة؟', 'Discard draft?')) && edit(logs.data!.published!)
                }
              >
                {t('تجاهل المسودة', 'Discard draft')}
              </button>
            )}
            {logs.data?.revisions.map(({ value: v }) => (
              <button key={v.revision} onClick={() => edit(v.content)}>
                {t('استرجاع', 'Restore')} v{v.revision}
              </button>
            ))}
          </details>
          <select
            aria-label={t('إضافة قسم', 'Add section')}
            value=""
            onChange={(e) => insert(defaults()[Number(e.target.value)])}
          >
            <option value="" disabled>
              + {t('إضافة قسم', 'Add section')}
            </option>
            {defaults().map((x, i) => (
              <option key={x.id} value={i}>
                {name(x.type)}
              </option>
            ))}
          </select>
          {preset.map((v, i) => (
            <button key={i} onClick={() => insert(v)}>
              + {v.nickname || v.title[lang]}
            </button>
          ))}
          <DndContext
            onDragEnd={({ active, over }) => {
              if (over)
                reorder(
                  arrayMove(
                    list,
                    list.findIndex((x) => x.id === active.id),
                    list.findIndex((x) => x.id === over.id),
                  ),
                )
            }}
          >
            <SortableContext items={list} strategy={verticalListSortingStrategy}>
              {list.map((item, i) => (
                <Sort
                  key={item.id}
                  s={item}
                  index={i}
                  count={list.length}
                  select={() => {
                    pick(item.id)
                    go('studio')
                  }}
                  active={selected === item.id}
                  shift={(j) => reorder(arrayMove(list, i, j))}
                />
              ))}
            </SortableContext>
          </DndContext>
        </section>
        <Preview data={{ ...saved, content: c }} cards={area === 'cards'} />
        <section className="props">
          <h2>{name(area === 'studio' && s ? s.type : area)}</h2>
          {area === 'studio' && s?.type === 'hero' && s.props.cinematic && (
            <p>
              {t(
                'الجملة الرئيسية في المحتوى ← الشرائح ← أول عنوان',
                'Edit the tagline under Props → Slides → first title',
              )}
            </p>
          )}
          {area === 'studio' && s && (
            <>
              <div className="line">
                <button onClick={() => insert(s)}>{t('نسخ', 'Duplicate')}</button>
                <button
                  disabled={!valid.success}
                  onClick={async () => {
                    try {
                      await api(
                        'admin/manage/pageSections/' + crypto.randomUUID(),
                        'PUT',
                        { expected: null, value: { pageId: 'home', state: 'draft', section: s } },
                        account.csrf,
                      )
                      await presetsQuery.refetch()
                    } catch (e) {
                      fail(e)
                    }
                  }}
                >
                  {t('حفظ كقالب', 'Save preset')}
                </button>
                <button
                  onClick={() => {
                    if (confirm(t('حذف القسم؟', 'Remove section?'))) {
                      reorder(list.filter((v) => v !== s))
                      pick('')
                    }
                  }}
                >
                  {t('حذف', 'Remove')}
                </button>
              </div>
              {fields(
                registry.find((r) => r.shape.type.value === s.type)!,
                s,
                (v) => update({ sections: list.map((x) => (x === s ? (v as Section) : x)) }),
                ['id', 'type', 'order', 'version'],
              )}
            </>
          )}
          {area === 'site' && (
            <>
              {fields(page, c, (v) => edit(v as Content), ['site', 'sections', 'theme'])}
              {fields(siteDesign, site, (v) => update({ site: v as typeof site }), [
                'cards',
                'motion',
                'collectionCards',
              ])}
            </>
          )}
          {area === 'theme' && (
            <>
              <div className="line">
                {Object.entries(themeMenu).map(([k, tokens]) => (
                  <button key={k} onClick={() => update({ theme: tokens })}>
                    {k}
                  </button>
                ))}
              </div>
              <button
                disabled={!valid.success}
                onClick={async () => {
                  const id = prompt(t('كود جديد بالإنجليزية', 'New theme ID'))
                  if (id)
                    try {
                      await api(
                        'admin/manage/themes/' + encodeURIComponent(id),
                        'PUT',
                        { expected: null, value: { name: id, tokens: c.theme } },
                        account.csrf,
                      )
                      await themes.refetch()
                    } catch (e) {
                      fail(e)
                    }
                }}
              >
                {t('حفظ كمظهر', 'Save as theme')}
              </button>
              {fields(theme, c.theme, (v) => update({ theme: v as Content['theme'] }))}
            </>
          )}
          {area === 'motion' &&
            fields(motionDesign, site.motion ?? {}, (v) => change({ motion: v as typeof site.motion }))}
          {area === 'cards' && (
            <>
              <button onClick={() => change({ cards: { ratio: 'portrait', brand: true, quick: true } })}>
                Editorial
              </button>
              <button
                onClick={() =>
                  change({ cards: { ratio: 'square', shadow: true, radius: 14, columns: 3 } })
                }
              >
                Studio
              </button>
              <button
                onClick={() =>
                  change({ cards: { ratio: 'landscape', columns: 5, brand: false, quick: false } })
                }
              >
                Compact
              </button>
              {fields(cardDesign, site.cards ?? {}, (v) => change({ cards: v as typeof site.cards }))}
              {fields(
                siteDesign,
                site,
                (v) => update({ site: v as typeof site }),
                Object.keys(siteDesign.shape).filter((k) => k !== 'collectionCards'),
              )}
            </>
          )}
        </section>
      </div>
    </fieldset>
  )
}
