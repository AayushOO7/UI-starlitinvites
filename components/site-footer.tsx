import { MessageCircle } from 'lucide-react'
import { CreateButton } from '@/components/create-sheet'
import { Banderitas } from '@/components/motifs'
import { FooterStars } from '@/components/footer-stars'
import { Logo } from '@/components/site-header'
import { messengerUrl } from '@/lib/site-data'

const socials = [
  { label: 'Facebook', href: 'https://facebook.com/starlitinvites' },
  { label: 'Instagram', href: 'https://instagram.com/starlitinvites' },
  { label: 'TikTok', href: 'https://tiktok.com/@starlitinvites' },
]

export function SiteFooter() {
  return (
    <footer className="relative bg-ink pb-32 text-paper md:pb-10">
      <Banderitas count={44} className="px-2" />
      <div className="mx-auto max-w-7xl px-5 pt-16 md:px-8 md:pt-24">
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <div>
            <p
              className="max-w-xl font-serif text-5xl leading-[0.95] tracking-tight text-balance md:text-7xl"
              style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
            >
              let’s make it <em className="text-foil">memorable.</em>
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row [&>*]:whitespace-nowrap">
              <CreateButton variant="ink" />
              <a
                href={messengerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-13 items-center justify-center gap-2 rounded-full border border-paper/30 px-6 font-semibold hover:bg-paper/10"
              >
                <MessageCircle className="size-5" aria-hidden="true" />
                chat with us on Messenger
              </a>
            </div>
          </div>
          <FooterStars />
        </div>

        <div className="mt-16 flex flex-col gap-8 border-t border-paper/15 pt-8 md:flex-row md:items-center md:justify-between">
          <div className="[&_a]:text-paper">
            <Logo size="lg" />
            <p className="mt-3 font-serif text-xl italic text-foil" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
              because you’re a star.
            </p>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
            {socials.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-foil hover:underline">
                  {s.label}
                </a>
              </li>
            ))}
            <li>
              <a href="mailto:hello@starlitinvites.com" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-foil hover:underline">
                hello@starlitinvites.com
              </a>
            </li>
          </ul>
        </div>
        <nav aria-label="Help" className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm text-paper/70">
          {[
            ['find my order', '/ph/find-my-order'],
            ['FAQ', '/ph/faq'],
            ['terms', '/ph/legal/terms'],
            ['refunds', '/ph/legal/refunds'],
            ['privacy', '/ph/legal/privacy'],
          ].map(([label, href]) => (
            <a key={href} href={href} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-foil hover:underline">
              {label}
            </a>
          ))}
        </nav>
        <p className="mt-4 text-xs text-paper/50">© 2026 starlit invites. All rights reserved.</p>
      </div>
    </footer>
  )
}
