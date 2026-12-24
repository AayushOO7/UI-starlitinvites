import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getCatalog } from '@/lib/catalog-server'
import { HelpShell } from '@/components/help/help-shell'
import { Legal } from '@/components/help/legal'
import { legalPages, legalSlugs, type LegalPage } from '@/lib/help'

// B11 · /ph/legal/terms, /ph/legal/refunds, /ph/legal/privacy.

type Props = { params: Promise<{ page: string }> }

export function generateStaticParams() {
  return legalSlugs.map((page) => ({ page }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { prices } = await getCatalog()
  const p = legalPages(prices)[(await params).page as LegalPage['slug']]
  return p ? { title: `${p.title} · starlit invites`, description: p.intro } : {}
}

export default async function Page({ params }: Props) {
  const slug = (await params).page as LegalPage['slug']
  if (!legalSlugs.includes(slug)) notFound()
  return (
    <HelpShell>
      <Legal slug={slug} />
    </HelpShell>
  )
}
