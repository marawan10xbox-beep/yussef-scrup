import { z } from 'zod'
const origin = z.url({ protocol: /^https?$/ }).refine((u) => new URL(u).origin === u)
const config = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    MEDIA_BUCKET: z
      .string()
      .regex(/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/)
      .optional(),
    AWS_REGION: z.string().min(1).optional(),
    MEDIA_ENDPOINT: z.url({ protocol: /^https:$/ }).optional(),
    BIND_HOST: z.enum(['127.0.0.1', '0.0.0.0']).optional(),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    MONGO_URL: z.string().regex(/^mongodb(\+srv)?:\/\/.+/),
    REDIS_URL: z.url({ protocol: /^rediss?$/ }),
    METRICS_URL: z.url({ protocol: /^https:$/ }).optional(),
    METRICS_TOKEN: z.string().min(24).optional(),
    GA4_ID: z
      .string()
      .regex(/^G-[A-Z0-9]+$/)
      .optional(),
    META_PIXEL_ID: z.string().regex(/^\d+$/).optional(),
    TIKTOK_PIXEL_ID: z
      .string()
      .regex(/^[A-Z0-9]+$/)
      .optional(),
    DELIVERY_URL: z.url({ protocol: /^https:$/ }).optional(),
    DELIVERY_TOKEN: z.string().min(24).optional(),
    MFA_KEY: z
      .string()
      .regex(/^[a-f0-9]{64}$/i)
      .optional(),
    ADMIN_ORIGIN: origin,
    STORE_ORIGIN: origin,
    ALLOW_DEMO: z.enum(['true', 'false']).default('false'),
  })
  .refine(
    (c) =>
      (!c.MEDIA_BUCKET || !!c.AWS_REGION) &&
      !!c.METRICS_URL === !!c.METRICS_TOKEN &&
      !!c.METRICS_URL === !!(c.GA4_ID || c.META_PIXEL_ID || c.TIKTOK_PIXEL_ID) &&
      !!c.DELIVERY_URL === !!c.DELIVERY_TOKEN &&
      c.ADMIN_ORIGIN !== c.STORE_ORIGIN &&
      (c.NODE_ENV !== 'production' ||
        (!!c.MFA_KEY &&
          c.ALLOW_DEMO === 'false' &&
          [c.ADMIN_ORIGIN, c.STORE_ORIGIN].every((u) => u.startsWith('https:')))),
  )
const parsed = config.safeParse(process.env)
if (!parsed.success) throw Error('Invalid API environment. Check root .env and production restrictions.')
export const env = parsed.data
export const prod = env.NODE_ENV === 'production'
export const demo = env.ALLOW_DEMO === 'true'
