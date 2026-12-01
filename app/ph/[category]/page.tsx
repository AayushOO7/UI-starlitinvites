import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LandingPage } from '@/components/landing/landing'
import { hasLanding, landings, landingSlugs } from '@/lib/landing'
import { occasions } from '@/lib/site-data'

// B9 · occasion landing pages for ads: /ph/debut, /ph/christening, /ph/birthday, /ph/wedding, /ph/parties.
// Fixed routes under /ph (templates, create, checkout, pay) win over this one.

type Props = { params: Promise<{ category: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return landingSlugs.map((category) => ({ category }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params
  if (!hasLanding(category)) return {}
  const d = landings[category]
  const o = occasions.find((x) => x.slug === d.occasion)
  const title = `${d.title.before}${d.title.accent}`
  return {
    title: `${o?.name ?? category} invitations · starlit invites`,
    description: d.intro,
    openGraph: { title, description: d.intro, images: o ? [{ url: o.image }] : undefined },
  }
}

export default async function Page({ params }: Props) {
  const { category } = await params
  if (!hasLanding(category)) notFound()
  return <LandingPage data={landings[category]} />
}
