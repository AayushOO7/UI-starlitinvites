'use client'

import { useMemo, useState } from 'react'
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock } from 'lucide-react'
import { BottomSheet } from '@/components/bottom-sheet'
import { Sparkle } from '@/components/motifs'
import { phToday } from '@/lib/dates'
import { cn } from '@/lib/utils'

// Premium date and time pickers for the editor (founder, 2026-12-01: the browser's own pickers
// looked cheap). They open in our bottom sheet on phones and as a modal on desktop.
// Dates are plain "YYYY-MM-DD" strings (the event's own PH date), never shifted by time zones.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const pad = (n: number) => String(n).padStart(2, '0')
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`
const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return { y, m: m - 1, d }
}
const weekday = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).getUTCDay()
const todayIso = () => phToday()

/** "Sun, 14 Feb 2027": short enough for the field on a phone. */
export function shortDate(s: string) {
  if (!s) return ''
  const { y, m, d } = parse(s)
  return `${DAYS[weekday(y, m, d)].slice(0, 3)}, ${d} ${MONTHS[m].slice(0, 3)} ${y}`
}

export function prettyDate(s: string) {
  if (!s) return ''
  const { y, m, d } = parse(s)
  return `${DAYS[weekday(y, m, d)]} · ${d} ${MONTHS[m]} ${y}`
}

/** "in 3 months", "in 12 days", "tomorrow". */
function howFar(s: string) {
  const { y, m, d } = parse(s)
  const t = parse(todayIso())
  const days = Math.round((Date.UTC(y, m, d) - Date.UTC(t.y, t.m, t.d)) / 86400000)
  if (days <= 0) return ''
  if (days === 1) return 'tomorrow'
  if (days < 45) return `in ${days} days`
  const months = Math.round(days / 30.4)
  return `in about ${months} month${months === 1 ? '' : 's'}`
}

type DateProps = {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  /** Earliest allowed date (inclusive). */
  min: string
  /** Latest allowed date (inclusive), e.g. the party for an RSVP deadline. */
  max?: string
  invalid?: boolean
  onOpenChange?: (open: boolean) => void
}

export function DatePicker({ id, label, value, onChange, min, max, invalid, onOpenChange }: DateProps) {
  const [open, setOpen] = useState(false)
  const start = value || min
  const [view, setView] = useState(() => ({ y: parse(start).y, m: parse(start).m }))
  const [dir, setDir] = useState<1 | -1>(1)
  const [mode, setMode] = useState<'days' | 'months'>('days')
  const [justPicked, setJustPicked] = useState<string | null>(null)

  const show = (o: boolean) => {
    setOpen(o)
    onOpenChange?.(o)
    if (o) {
      const p = parse(value || min)
      setView({ y: p.y, m: p.m })
      setMode('days')
      setJustPicked(null)
    }
  }

  const step = (d: 1 | -1) => {
    setDir(d)
    setView((v) => {
      const m = v.m + d
      return { y: v.y + Math.floor(m / 12), m: ((m % 12) + 12) % 12 }
    })
  }

  const allowed = (s: string) => s >= min && (!max || s <= max)
  const minP = parse(min)
  const canPrev = view.y > minP.y || (view.y === minP.y && view.m > minP.m)

  const cells = useMemo(() => {
    const first = weekday(view.y, view.m, 1)
    const count = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate()
    return [...Array.from({ length: first }, () => 0), ...Array.from({ length: count }, (_, i) => i + 1)]
  }, [view])

  // Handy for parties: the next few weekends.
  const weekends = useMemo(() => {
    const out: string[] = []
    const p = parse(min)
    for (let i = 0; out.length < 4 && i < 60; i++) {
      const dt = new Date(Date.UTC(p.y, p.m, p.d + i))
      const s = iso(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate())
      if ((dt.getUTCDay() === 6 || dt.getUTCDay() === 0) && allowed(s)) out.push(s)
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min, max])

  const pick = (s: string) => {
    if (!allowed(s)) return
    onChange(s)
    setJustPicked(s)
    navigator.vibrate?.(8)
  }

  const today = todayIso()

  return (
    <>
      <button
        id={id}
        type="button"
        onClick={() => show(true)}
        aria-haspopup="dialog"
        aria-invalid={invalid}
        className={cn(
          'flex min-h-12 w-full items-center gap-3 rounded-xl border bg-paper px-4 text-left text-base outline-none transition-colors focus-visible:border-ink',
          invalid ? 'border-primary ring-2 ring-primary/15' : 'border-ink/20 hover:border-ink/40',
        )}
      >
        <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <span className={cn('flex-1 truncate', !value && 'text-muted-foreground')}>{value ? shortDate(value) : 'pick a date'}</span>
        {value && <span className="shrink-0 text-xs text-muted-foreground">{howFar(value)}</span>}
      </button>

      <BottomSheet open={open} onClose={() => show(false)} title={label}>
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMode((m) => (m === 'days' ? 'months' : 'days'))}
            aria-expanded={mode === 'months'}
            className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 font-serif text-2xl italic hover:bg-muted"
            style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
          >
            {mode === 'days' ? `${MONTHS[view.m]} ${view.y}` : view.y}
            <ChevronRight className={cn('size-4 transition-transform', mode === 'months' && 'rotate-90')} aria-hidden="true" />
          </button>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => (mode === 'days' ? step(-1) : setView((v) => ({ ...v, y: v.y - 1 })))}
              disabled={mode === 'days' ? !canPrev : view.y <= minP.y}
              className="inline-flex size-11 items-center justify-center rounded-full border border-ink/15 hover:bg-muted disabled:opacity-30"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
              <span className="sr-only">{mode === 'days' ? 'Previous month' : 'Previous year'}</span>
            </button>
            <button
              type="button"
              onClick={() => (mode === 'days' ? step(1) : setView((v) => ({ ...v, y: v.y + 1 })))}
              className="inline-flex size-11 items-center justify-center rounded-full border border-ink/15 hover:bg-muted"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
              <span className="sr-only">{mode === 'days' ? 'Next month' : 'Next year'}</span>
            </button>
          </div>
        </div>

        {mode === 'months' ? (
          <div className="animate-in fade-in zoom-in-95 mt-3 grid grid-cols-3 gap-2 duration-200">
            {MONTHS.map((name, m) => {
              const past = view.y < minP.y || (view.y === minP.y && m < minP.m)
              return (
                <button
                  key={name}
                  type="button"
                  disabled={past}
                  onClick={() => {
                    setDir(1)
                    setView((v) => ({ ...v, m }))
                    setMode('days')
                  }}
                  className={cn(
                    'min-h-12 rounded-2xl text-sm font-semibold transition-colors disabled:opacity-30',
                    m === view.m ? 'bg-ink text-paper' : 'bg-paper ring-1 ring-ink/10 hover:ring-ink/30',
                  )}
                >
                  {name.slice(0, 3)}
                </button>
              )
            })}
          </div>
        ) : (
          <div
            key={`${view.y}-${view.m}`}
            className={cn('animate-in fade-in mt-3 duration-300', dir === 1 ? 'slide-in-from-right-6' : 'slide-in-from-left-6')}
          >
            <div className="grid grid-cols-7 text-center" aria-hidden="true">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w, i) => (
                <span key={i} className={cn('pb-2 text-[0.7rem] font-semibold uppercase tracking-widest', i === 0 || i === 6 ? 'text-primary' : 'text-muted-foreground')}>
                  {w}
                </span>
              ))}
            </div>
            <div role="grid" aria-label={`${MONTHS[view.m]} ${view.y}`} className="grid grid-cols-7 gap-y-1">
              {cells.map((d, i) => {
                if (!d) return <span key={i} />
                const s = iso(view.y, view.m, d)
                const ok = allowed(s)
                const selected = s === value
                return (
                  <button
                    key={i}
                    type="button"
                    role="gridcell"
                    disabled={!ok}
                    aria-selected={selected}
                    aria-label={prettyDate(s)}
                    onClick={() => pick(s)}
                    className="relative mx-auto flex size-11 items-center justify-center rounded-full font-serif text-[1.05rem] transition-transform active:scale-90 disabled:opacity-25"
                  >
                    {selected && (
                      <span
                        key={justPicked ?? 'sel'}
                        className="animate-pop absolute inset-0.5 rounded-full bg-[linear-gradient(135deg,oklch(0.84_0.075_84),var(--foil)_50%,oklch(0.6_0.1_66))] shadow-[0_6px_14px_-6px_oklch(0.55_0.1_66/0.8)]"
                      />
                    )}
                    {!selected && s === today && <span className="absolute inset-1 rounded-full ring-1 ring-ink/30" />}
                    {!selected && ok && <span className="absolute inset-0.5 rounded-full opacity-0 transition-opacity hover:opacity-100 hover:bg-muted" />}
                    <span className={cn('relative', selected && 'font-semibold text-[oklch(0.25_0.04_60)]')}>{d}</span>
                    {selected && justPicked === s && (
                      <span aria-hidden="true" className="pointer-events-none absolute inset-0">
                        {[-18, 0, 18].map((dx, k) => (
                          <span
                            key={k}
                            className="animate-drift absolute left-1/2 top-1/2 text-foil"
                            style={{ '--dx': `${dx}px`, '--dy': `${-26 - k * 6}px`, animationDelay: `${k * 60}ms` } as React.CSSProperties}
                          >
                            <Sparkle className="size-2.5" />
                          </span>
                        ))}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {weekends.length > 0 && mode === 'days' && (
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">coming weekends</p>
            <div className="no-scrollbar -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1">
              {weekends.map((s) => {
                const { y, m, d } = parse(s)
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setView({ y, m })
                      pick(s)
                    }}
                    className={cn(
                      'inline-flex min-h-10 shrink-0 items-center rounded-full border px-3 text-xs font-semibold',
                      s === value ? 'border-ink bg-ink text-paper' : 'border-ink/15 hover:border-ink/40',
                    )}
                  >
                    {DAYS[weekday(y, m, d)].slice(0, 3)} {d} {MONTHS[m].slice(0, 3)}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
          <p className="min-w-0 text-sm leading-tight" aria-live="polite">
            {value ? (
              <>
                <span className="block truncate font-serif text-lg">{prettyDate(value)}</span>
                <span className="text-muted-foreground">{howFar(value)}</span>
              </>
            ) : (
              <span className="text-muted-foreground">tap a day</span>
            )}
          </p>
          <button
            type="button"
            onClick={() => show(false)}
            disabled={!value}
            className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)] disabled:opacity-40"
          >
            <Check className="size-4" aria-hidden="true" /> done
          </button>
        </div>
      </BottomSheet>
    </>
  )
}

/* ─── time ─────────────────────────────────────────────────────────────── */

export function prettyTime(hhmm: string) {
  if (!hhmm) return ''
  const [h, m] = hhmm.split(':').map(Number)
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${pad(m)}${h >= 12 ? 'pm' : 'am'}`
}

const popular = ['15:00', '16:00', '17:00', '18:00', '19:00']
const allTimes = Array.from({ length: 30 }, (_, i) => {
  const mins = 8 * 60 + i * 30 // 8:00am → 10:30pm
  return `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`
})

export function TimePicker({ id, label, value, onChange, invalid, onOpenChange, clearable }: Omit<DateProps, 'min' | 'max'> & { clearable?: boolean }) {
  const [open, setOpen] = useState(false)
  const show = (o: boolean) => {
    setOpen(o)
    onOpenChange?.(o)
  }
  const chip = (t: string, big = false) => (
    <button
      key={t}
      type="button"
      onClick={() => {
        onChange(t)
        navigator.vibrate?.(8)
      }}
      aria-pressed={t === value}
      className={cn(
        'inline-flex items-center justify-center rounded-full border font-semibold transition-transform active:scale-95',
        big ? 'min-h-12 px-4 text-base' : 'min-h-11 text-sm',
        t === value ? 'animate-pop border-ink bg-ink text-paper' : 'border-ink/15 bg-paper hover:border-ink/40',
      )}
    >
      {prettyTime(t)}
    </button>
  )
  return (
    <>
      <button
        id={id}
        type="button"
        onClick={() => show(true)}
        aria-haspopup="dialog"
        aria-invalid={invalid}
        className={cn(
          'flex min-h-12 w-full items-center gap-3 rounded-xl border bg-paper px-4 text-left text-base outline-none transition-colors focus-visible:border-ink',
          invalid ? 'border-primary ring-2 ring-primary/15' : 'border-ink/20 hover:border-ink/40',
        )}
      >
        <Clock className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <span className={cn('flex-1', !value && 'text-muted-foreground')}>{value ? prettyTime(value) : 'pick a time'}</span>
      </button>
      <BottomSheet open={open} onClose={() => show(false)} title={label}>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">popular party times</p>
        <div className="mt-2 flex flex-wrap gap-2">{popular.map((t) => chip(t, true))}</div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">any time</p>
        <div className="mt-2 grid max-h-56 grid-cols-4 gap-1.5 overflow-y-auto pr-1">{allTimes.map((t) => chip(t))}</div>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
          <p className="font-serif text-lg">{value ? prettyTime(value) : <span className="text-sm text-muted-foreground">tap a time</span>}</p>
          {clearable && value && (
            <button
              type="button"
              onClick={() => {
                onChange('')
                show(false)
              }}
              className="ml-auto inline-flex min-h-12 items-center px-2 text-sm font-semibold underline underline-offset-4"
            >
              no end time
            </button>
          )}
          <button
            type="button"
            onClick={() => show(false)}
            disabled={!value}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)] disabled:opacity-40"
          >
            <Check className="size-4" aria-hidden="true" /> done
          </button>
        </div>
      </BottomSheet>
    </>
  )
}
