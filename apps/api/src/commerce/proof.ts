import sharp from 'sharp'
import { BadRequestException } from '@nestjs/common'
export async function sanitize(base64: string) {
  try {
    const bytes = Buffer.from(base64, 'base64')
    if (
      bytes.length > 3145728 ||
      !['ffd8ff', '89504e', '524946'].includes(bytes.subarray(0, 3).toString('hex'))
    )
      throw Error()
    const image = sharp(bytes, { limitInputPixels: 16000000, failOn: 'warning' })
    const meta = await image.metadata()
    if (
      !['jpeg', 'png', 'webp'].includes(meta.format) ||
      (meta.pages ?? 1) !== 1 ||
      Math.min(meta.width, meta.height) < 48
    )
      throw Error()
    const out = await image
      .rotate()
      .resize({ width: 2200, height: 2200, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 88 })
      .toBuffer()
    if (out.length > 4500000) throw Error()
    return out.toString('base64')
  } catch {
    throw new BadRequestException()
  }
}
