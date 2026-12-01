'use client'

import { useId, useState } from 'react'
import { Menu } from 'lucide-react'
import { BottomSheet } from '@/components/bottom-sheet'
import { CreateButton } from '@/components/create-sheet'
import { Banderitas, StarMark } from '@/components/motifs'
import { cn } from '@/lib/utils'

const links = [
  { href: '/ph/templates', label: 'designs' },
  { href: '/#occasions', label: 'occasions' },
  { href: '/#how', label: 'how it works' },
  { href: '/#pricing', label: 'pricing' },
  { href: '/ph/faq', label: 'faq' },
]

// The wordmark: a foil star, "starlit" in italic Fraunces, and INVITES in small spaced capitals.
export function Logo({ className, size = 'md' }: { className?: string; size?: 'md' | 'lg' }) {
  const id = useId()
  return (
    <a href="/" className={cn('group inline-flex items-center gap-2', className)} aria-label="starlit invites, home">
      <StarMark id={id} className={cn(size === 'lg' ? 'size-10' : 'size-8', 'transition-transform duration-500 group-hover:rotate-[15deg]')} />
      <span className="flex flex-col leading-none">
        <span
          className={cn('font-serif italic tracking-tight', size === 'lg' ? 'text-[2.4rem]' : 'text-[1.7rem]')}
          style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1, "opsz" 72' }}
        >
          starlit
        </span>
        <span
          className={cn(
            'pl-[0.1em] font-semibold uppercase opacity-70',
            size === 'lg' ? 'mt-1 text-[0.72rem] tracking-[0.46em]' : 'mt-0.5 text-[0.58rem] tracking-[0.44em]',
          )}
        >
          invites
        </span>
      </span>
    </a>
  )
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/90 backdrop-blur-md">
      <Banderitas count={40} className="px-2" />
      <div className="mx-auto flex h-[4.25rem] max-w-7xl items-center justify-between px-5 md:px-8">
        <Logo />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-7 text-[0.95rem]">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="underline-offset-4 hover:text-primary hover:underline">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <CreateButton className="hidden min-h-11 px-5 text-sm md:inline-flex">start yours</CreateButton>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="inline-flex size-11 items-center justify-center rounded-full border border-ink/15 lg:hidden"
            aria-haspopup="dialog"
          >
            <Menu className="size-5" aria-hidden="true" />
            <span className="sr-only">Open menu</span>
          </button>
        </div>
      </div>
      <BottomSheet open={menuOpen} onClose={() => setMenuOpen(false)} title="where to?">
        <nav aria-label="Mobile">
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.href} className="border-b border-border last:border-0">
                <a
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-14 items-center font-serif text-2xl"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </BottomSheet>
    </header>
  )
}
