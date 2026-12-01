import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CreateSheetProvider } from '@/components/create-sheet'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { TemplateDetail } from '@/components/template-detail/detail'
import { getTemplate, templates } from '@/lib/templates'

// B8 · a design's detail page at /ph/templates/<slug> (e.g. /ph/templates/capiz-at-dusk).

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return Object.keys(templates).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = getTemplate((await params).slug)
  return t
    ? { title: `${t.name} · ${t.kind} invitation · starlit invites`, description: t.description }
    : { title: 'design not found · starlit invites' }
}

export default async function Page({ params }: Props) {
  const t = getTemplate((await params).slug)
  if (!t) notFound()
  return (
    <CreateSheetProvider>
      <SiteHeader />
      <main className="pb-28 lg:pb-20">
        <TemplateDetail template={t} />
      </main>
      <SiteFooter />
    </CreateSheetProvider>
  )
}
