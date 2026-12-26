import { notFound } from 'next/navigation'
import { locale } from '@ye/shared'
import { Console } from '../console'
export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const lang = locale.safeParse((await params).lang).data
  if (!lang) notFound()
  return <Console lang={lang} />
}
