import { z } from 'zod'
export const key = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}$/)
export const locale = z.enum(['ar', 'en'])
export type Locale = z.infer<typeof locale>
export const text = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .regex(/^[^<>]*$/)
export const localized = z.strictObject({ ar: text, en: text })
export const money = z.strictObject({ minor: z.int().nonnegative(), currency: z.literal('EGP') })
export const href = z
  .string()
  .max(1024)
  .refine((value) => {
    if (/[\s\\<>"'\x00-\x1F\x7F]/u.test(value)) return false
    if (/^#[a-z][\w-]*$/i.test(value) || /^\/(?!\/)/.test(value)) return true
    if (!/^https:\/\/[a-z0-9]/i.test(value)) return false
    try {
      const u = new URL(value)
      return !u.username && !u.password && u.protocol === 'https:'
    } catch {
      return false
    }
  })
export const picture = href.refine((s) => !s.startsWith('#'))
export const timestamp = z.iso.datetime()
export function price(minor: number, lang: Locale) {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', {
    style: 'currency',
    currency: 'EGP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(minor / 100)
}
