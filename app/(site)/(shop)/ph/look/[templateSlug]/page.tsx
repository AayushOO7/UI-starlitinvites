import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getCatalog } from '@/lib/catalog-server'
import { Sample } from '@/components/quick-look/sample'
import { getInvitation } from '@/lib/invitations'
import { draftToInvitation, newDraft, templates } from '@/lib/templates'

// A design's finished sample as guests would see it. Shown inside the quick look (components/quick-look)
// on the home page and in the gallery. Always our own example, never the visitor's draft.

type Props = { params: Promise<{ templateSlug: string }> }

export function generateStaticParams() {
  return Object.keys(templates).map((templateSlug) => ({ templateSlug }))
}

export const metadata: Metadata = { title: 'sample · starlit invites', robots: { index: false, follow: false } }

export default async function LookPage({ params }: Props) {
  const { getTemplate, shows } = await getCatalog()
  const template = getTemplate((await params).templateSlug)
  if (!template || !shows(template.slug)) notFound()
  const example = template.example ? getInvitation(template.example) : null
  return <Sample config={example ?? draftToInvitation(template, newDraft(template))} />
}
