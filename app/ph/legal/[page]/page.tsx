import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { HelpShell } from '@/components/help/help-shell'
import { Legal } from '@/components/help/legal'
import { legalPages, legalSlugs } from '@/lib/help'

// B11 · /ph/legal/terms, /ph/legal/refunds, /ph/legal/privacy.

type Props = { params: Promise<{ page: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return legalSlugs.map((page) => ({ page }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = legalPages[(await params).page as keyof typeof legalPages]
  return p ? { title: `${p.title} · starlit invites`, description: p.intro } : {}
}

export default async function Page({ params }: Props) {
  const p = legalPages[(await params).page as keyof typeof legalPages]
  if (!p) notFound()
  return (
    <HelpShell>
      <Legal page={p} />
    </HelpShell>
  )
}
