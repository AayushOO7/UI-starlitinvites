import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Resting } from '@/components/resting'
import { getCatalog } from '@/lib/catalog-server'
import { Editor } from '@/components/editor/editor'
import { templates } from '@/lib/templates'

// B3 · the editor at /ph/create/<template> (sample: /ph/create/capiz-at-dusk).

type Props = { params: Promise<{ templateSlug: string }> }

export function generateStaticParams() {
  return Object.keys(templates).map((templateSlug) => ({ templateSlug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { getTemplate } = await getCatalog()
  const t = getTemplate((await params).templateSlug)
  return {
    title: t ? `personalize ${t.name} · starlit invites` : 'design not found · starlit invites',
    robots: { index: false, follow: false },
  }
}

export default async function CreatePage({ params }: Props) {
  const { getTemplate, shows } = await getCatalog()
  const template = getTemplate((await params).templateSlug)
  if (!template) notFound()
  return shows(template.slug) ? <Editor template={template} /> : <Resting slug={template.slug}><Editor template={template} /></Resting>
}
