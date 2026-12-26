import { z } from 'zod'
const color = z.string().regex(/^#[a-f0-9]{6}$/i)
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contrast(a: string, b: string) {
  const x = luminance(a),
    y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
export const theme = z
  .strictObject({
    action: color.optional(),
    hover: color.optional(),
    font: z.enum(['brand', 'system', 'alexandria']).optional(),
    fontSize: z.int().min(14).max(21).optional(),
    weight: z.int().min(400).max(800).optional(),
    lineHeight: z.number().min(1.3).max(2).optional(),
    spacing: z.int().min(16).max(180).optional(),
    mobileSpacing: z.int().min(12).max(90).optional(),
    border: z.int().min(0).max(5).optional(),
    shadow: z.boolean().optional(),
    intensity: z.enum(['normal', 'reduced', 'still']).optional(),
    header: z.enum(['sticky', 'static']).optional(),
    footer: z.enum(['columns', 'stack']).optional(),
    paper: color.default('#F8F7F4'),
    surface: color.default('#EAEAE8'),
    ink: color.default('#202020'),
    accent: color.default('#FF572F'),
    link: color.default('#2148DE'),
    radius: z.int().min(0).max(32).default(0),
    gap: z.int().min(8).max(40).default(18),
    width: z.int().min(1000).max(2200).default(1680),
    speed: z.int().min(0).max(600).default(250),
    button: z.enum(['pill', 'square']).default('pill'),
    card: z.enum(['studio', 'flat']).default('studio'),
    scale: z.number().min(0.95).max(1.15).default(1),
  })
  .refine(
    (t) =>
      [t.paper, t.surface, t.accent, t.action ?? t.accent, t.hover ?? t.accent].every(
        (bg) => contrast(bg, t.ink) >= 4.5,
      ) && [t.paper, t.surface].every((bg) => contrast(bg, t.link) >= 4.5),
    'Unreadable foreground',
  )
export type Theme = z.infer<typeof theme>
export function variables(t: Theme) {
  return {
    '--action': t.action ?? t.accent,
    '--action-hover': t.hover ?? t.action ?? t.accent,
    '--paper': t.paper,
    '--surface': t.surface,
    '--ink': t.ink,
    '--accent': t.accent,
    '--link': t.link,
    '--card-radius': t.radius + 'px',
    '--grid-gap': t.gap + 'px',
    '--container': t.width + 'px',
    '--speed': t.speed + 'ms',
    '--button-radius': t.button === 'pill' ? '999px' : '2px',
    '--card-bg': t.card === 'studio' ? t.surface : t.paper,
    '--scale': String(t.scale),
  }
}
