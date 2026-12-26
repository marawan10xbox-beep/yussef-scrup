import { z } from 'zod'
import type { ApiBodyOptions } from '@nestjs/swagger'
export function jsonSchema(schema: z.ZodType) {
  const result = z.toJSONSchema(schema, { target: 'openapi-3.0', unrepresentable: 'any', io: 'input' })
  return result as Extract<ApiBodyOptions, { schema: unknown }>['schema']
}
