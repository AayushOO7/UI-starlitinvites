import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getCatalog } from '@/lib/catalog-server'
import { DraftPreview } from '@/components/editor/draft-preview'
import { templates } from '@/lib/templates'

// The full animated preview of a draft (FR-16): the real Live Invitation, in preview mode
// (PREVIEW ribbon, RSVP off), built from the draft saved on this device.

type Props = { params: Promise<{ templateSlug: string }> }

export function generateStaticParams() {
  return Object.keys(templates).map((templateSlug) => ({ templateSlug }))
}

export const metadata: Metadata = { title: 'preview · starlit invites', robots: { index: false, follow: false } }

export default async function DraftPreviewPage({ params }: Props) {
  const { getTemplate } = await getCatalog()
  const template = getTemplate((await params).templateSlug)
  if (!template) notFound()
  return <DraftPreview template={template} />
}
