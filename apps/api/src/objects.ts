import { createHash } from 'node:crypto'
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { env } from './env'
import type { Data } from './domain'
const client = env.MEDIA_BUCKET
  ? new S3Client({
      region: env.AWS_REGION,
      endpoint: env.MEDIA_ENDPOINT,
      forcePathStyle: !!env.MEDIA_ENDPOINT,
      maxAttempts: 2,
    })
  : null
const fingerprint = (b: Buffer) => createHash('sha256').update(b).digest('hex')
const keyFor = (hash: string) => 'catalog/' + hash
// Immutable public-media copies only. Mongo retains the source for backup and failover.
export async function mirror(file: Data<'files'>) {
  if (!client) return
  const body = Buffer.from(file.body, 'base64')
  const hash = fingerprint(body)
  await client.send(
    new PutObjectCommand({
      Bucket: env.MEDIA_BUCKET,
      Key: keyFor(hash),
      Body: body,
      ContentType: file.mime,
    }),
    { abortSignal: AbortSignal.timeout(15000) },
  )
  return hash
}
export async function mediaBytes(file: Data<'files'>, small: boolean) {
  if (small && file.small) return Buffer.from(file.small, 'base64')
  if (client && file.objectHash)
    try {
      const result = await client.send(
        new GetObjectCommand({ Bucket: env.MEDIA_BUCKET, Key: keyFor(file.objectHash) }),
        { abortSignal: AbortSignal.timeout(3500) },
      )
      if (result.Body && result.ContentLength && result.ContentLength <= 9 * 1024 ** 2) {
        const bytes = Buffer.from(await result.Body.transformToByteArray())
        if (fingerprint(bytes) === file.objectHash) return bytes
      } else if (result.Body && 'destroy' in result.Body) result.Body.destroy()
    } catch {
      console.warn('Public media mirror unavailable')
    }
  return Buffer.from(file.body, 'base64')
}
