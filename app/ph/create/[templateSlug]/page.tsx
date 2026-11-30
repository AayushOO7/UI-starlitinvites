import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Editor } from '@/components/editor/editor'
import { getTemplate, templates } from '@/lib/templates'

// B3 · the editor at /ph/create/<template> (sample: /ph/create/capiz-at-dusk).

type Props = { params: Promise<{ templateSlug: string }> }

export function generateStaticParams() {
  return Object.keys(templates).map((templateSlug) => ({ templateSlug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = getTemplate((await params).templateSlug)
  return {
    title: t ? `personalize ${t.name} · starlit invites` : 'design not found · starlit invites',
    robots: { index: false, follow: false },
  }
}

export default async function CreatePage({ params }: Props) {
  const template = getTemplate((await params).templateSlug)
  if (!template) notFound()
  return <Editor template={template} />
}
