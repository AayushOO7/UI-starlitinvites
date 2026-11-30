'use client'

import { useState } from 'react'
import { Menu } from 'lucide-react'
import { BottomSheet } from '@/components/bottom-sheet'
import { CreateButton } from '@/components/create-sheet'
import { Banderitas, CapizMark } from '@/components/motifs'

const links = [
  { href: '#occasions', label: 'occasions' },
  { href: '#how', label: 'how it works' },
  { href: '#collections', label: 'designs' },
  { href: '#pricing', label: 'pricing' },
  { href: '#faq', label: 'faq' },
]

export function Logo() {
  return (
    <a href="#top" className="inline-flex items-center gap-2" aria-label="starlit invites home">
      <CapizMark />
      <span
        className="font-serif text-2xl italic leading-none tracking-tight"
        style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
      >
        starlit invites
      </span>
    </a>
  )
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 bg-paper/90 backdrop-blur-md">
      <Banderitas count={40} className="px-2 pt-0" />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">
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
