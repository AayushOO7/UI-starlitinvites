'use client'

import { useId, useState } from 'react'
import { Lock, Settings2 } from 'lucide-react'
import { BottomSheet } from '@/components/bottom-sheet'
import { StarMark } from '@/components/motifs'
import type { InvitationConfig, InvitationState } from '@/lib/invitations'
import { cn } from '@/lib/utils'
import { Eyebrow, serifDisplay } from './motion'

// The pieces around the invitation itself: the password gate (FR-57), the preview ribbon, the
// footer credit with "report this page" (FR-58, FR-59) and the dev-only state switcher.

/* ─── password gate ────────────────────────────────────────────────────── */

export function PasswordGate({ config, onUnlock }: { config: InvitationConfig; onUnlock: () => void }) {
  const [value, setValue] = useState('')
  const [wrong, setWrong] = useState(false)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (value.trim().toLowerCase() === config.password.value.toLowerCase()) onUnlock()
    else setWrong(true)
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-ink px-5 py-10">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-[1.75rem] bg-card p-7 text-center shadow-[0_24px_50px_-12px_oklch(0.23_0.028_20/0.6)]"
      >
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_3px_0_0_var(--ink)]">
          <Lock className="size-6" aria-hidden="true" />
        </span>
        <Eyebrow className="mt-5 justify-center">a private invitation</Eyebrow>
        <h1 className="mt-3 font-serif text-4xl italic leading-none" style={serifDisplay}>
          {config.celebrant.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          The family keeps this page private. Enter the password from your invitation message.
        </p>
        <label className="mt-6 block text-left">
          <span className="sr-only">Password</span>
          <input
            type="password"
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              setWrong(false)
            }}
            autoComplete="off"
            autoFocus
            aria-invalid={wrong}
            aria-describedby="pw-help"
            placeholder="password"
            className={cn(
              'min-h-13 w-full rounded-full border-2 bg-paper px-5 text-center text-base outline-none focus:border-ink',
              wrong ? 'border-primary' : 'border-ink/20',
            )}
          />
        </label>
        <p id="pw-help" aria-live="polite" className="mt-2 min-h-5 text-sm text-primary">
          {wrong ? 'That’s not it. Check the message from the family.' : ''}
        </p>
        <button
          type="submit"
          className="mt-3 inline-flex min-h-13 w-full items-center justify-center rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)] transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
        >
          open the invitation
        </button>
        <p className="mt-4 text-xs text-muted-foreground">We’ll remember it on this phone.</p>
        {process.env.NODE_ENV !== 'production' && (
          <p className="mt-2 text-xs text-muted-foreground">prototype password: “{config.password.value}”</p>
        )}
      </form>
    </div>
  )
}

/* ─── preview ribbon ───────────────────────────────────────────────────── */

export function PreviewRibbon() {
  return (
    <div aria-hidden="true" className="absolute right-0 top-14 size-32 overflow-hidden">
      <div className="absolute right-[-2.6rem] top-[1.6rem] w-44 rotate-45 bg-primary py-1.5 text-center text-xs font-semibold uppercase tracking-[0.3em] text-primary-foreground shadow-[0_3px_0_0_var(--ink)]">
        preview
      </div>
    </div>
  )
}

/* ─── footer credit + report ───────────────────────────────────────────── */

const reasons = ['It’s spam or a scam', 'Someone is pretending to be someone else', 'Offensive photos or words', 'Something else']

export function FooterCredit({ config }: { config: InvitationConfig }) {
  const markId = useId()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  return (
    <footer className="bg-ink px-6 pb-[max(6.5rem,calc(env(safe-area-inset-bottom)+6rem))] pt-6 text-center text-paper/60">
      {/* FR-58: links to the occasion's page with ?ref=<slug>. Points home until B9 adds /ph/<category>. */}
      <a
        href={`/?ref=${config.slug}`}
        className="inline-flex min-h-11 items-center gap-2 text-sm hover:text-paper"
      >
        <StarMark id={markId} className="size-5" />
        made with <span className="font-serif italic text-paper">starlit invites</span> · create your own
      </a>
      <p className="font-serif text-sm italic text-foil" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
        because you’re a star.
      </p>
      <div>
        <button
          type="button"
          onClick={() => {
            setOpen(true)
            setSent(false)
            setReason(null)
          }}
          className="inline-flex min-h-11 items-center text-xs underline underline-offset-4 hover:text-paper"
        >
          report this page
        </button>
      </div>

      <BottomSheet open={open} onClose={() => setOpen(false)} title={sent ? 'thank you for telling us.' : 'report this page'}>
        {sent ? (
          <div className="text-ink">
            <p className="leading-relaxed text-muted-foreground">
              We’ll take a look within a day. If the page breaks our rules, we take it down.
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-ink px-6 font-semibold text-paper"
            >
              done
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (reason) setSent(true)
            }}
            className="text-ink"
          >
            <p className="mb-4 text-sm text-muted-foreground">What’s wrong with this invitation? Your report is anonymous.</p>
            <fieldset className="flex flex-col gap-2">
              <legend className="sr-only">Reason</legend>
              {reasons.map((r) => (
                <label
                  key={r}
                  className={cn(
                    'flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border px-4 text-left',
                    reason === r ? 'border-primary bg-primary/5' : 'border-border',
                  )}
                >
                  <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="accent-[var(--primary)]" />
                  {r}
                </label>
              ))}
            </fieldset>
            <button
              type="submit"
              disabled={!reason}
              className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)] disabled:opacity-50"
            >
              send report
            </button>
          </form>
        )}
      </BottomSheet>
    </footer>
  )
}

/* ─── dev-only state switcher ──────────────────────────────────────────── */

const states: { value: InvitationState; label: string }[] = [
  { value: 'live', label: 'live (normal)' },
  { value: 'password', label: 'password gate' },
  { value: 'rsvpClosed', label: 'RSVP closed' },
  { value: 'afterEvent', label: 'after the event' },
  { value: 'preview', label: 'preview (ribbon, RSVP off)' },
]

export function StateSwitcher({
  state,
  onChange,
  onReplay,
}: {
  state: InvitationState
  onChange: (s: InvitationState) => void
  onReplay: () => void
}) {
  const [open, setOpen] = useState(false)
  if (process.env.NODE_ENV === 'production') return null

  return (
    <div className="fixed bottom-3 left-3 z-[80] text-sm">
      {open && (
        <div className="mb-2 w-60 rounded-2xl border border-ink/15 bg-card p-2 text-ink shadow-xl">
          <p className="px-2 pb-1 pt-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary">dev · page state</p>
          {states.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => onChange(s.value)}
              className={cn(
                'flex min-h-10 w-full items-center rounded-xl px-2 text-left',
                state === s.value ? 'bg-ink text-paper' : 'hover:bg-muted',
              )}
            >
              {s.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onReplay}
            className="mt-1 flex min-h-10 w-full items-center rounded-xl border-t border-border px-2 text-left hover:bg-muted"
          >
            replay opener + reset RSVP
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink/90 px-4 font-semibold text-paper shadow-lg"
      >
        <Settings2 className="size-4" aria-hidden="true" />
        dev: {states.find((s) => s.value === state)?.label.split(' (')[0]}
      </button>
    </div>
  )
}
