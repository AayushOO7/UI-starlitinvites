import { messengerUrl } from '@/lib/site-data'

/** The slim footer of the ordering flow (checkout, pay, order page, dashboard): help links + tagline,
 *  so these focused pages end the same way without the big marketing footer. */
export function MiniFooter() {
  const links: [string, string][] = [
    ['find my order', '/ph/find-my-order'],
    ['FAQ', '/ph/faq'],
    ['terms', '/ph/legal/terms'],
    ['privacy', '/ph/legal/privacy'],
  ]
  return (
    <footer className="mt-16 border-t border-ink/10 px-5 pb-28 pt-8 text-center text-sm lg:pb-10">
      <p className="font-serif text-lg italic text-primary">because you’re a star.</p>
      <nav aria-label="Help" className="mt-3 flex flex-wrap justify-center gap-x-5 text-muted-foreground">
        {links.map(([label, href]) => (
          <a key={href} href={href} className="inline-flex min-h-11 items-center hover:text-ink">
            {label}
          </a>
        ))}
        <a href={messengerUrl} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center hover:text-ink">
          Messenger
        </a>
      </nav>
      <p className="mt-2 text-xs text-muted-foreground">© 2026 starlit invites</p>
    </footer>
  )
}
