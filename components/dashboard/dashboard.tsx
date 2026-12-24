'use client'

import { useCatalog } from '@/components/catalog'
import { useDevTools } from '@/lib/dev'
import { MiniFooter } from '@/components/mini-footer'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  Copy,
  Download,
  ExternalLink,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { Art } from '@/components/art'
import { BottomSheet } from '@/components/bottom-sheet'
import { Switch } from '@/components/editor/controls'
import { DatePicker, TimePicker } from '@/components/editor/date-picker'
import { PhotoEditor } from '@/components/editor/photo-frame'
import { Preview } from '@/components/editor/preview'
import { NameText } from '@/components/look'
import { flagColors, Sparkle } from '@/components/motifs'
import { Logo } from '@/components/site-header'
import {
  dashKey,
  functionsFor,
  initials,
  replyLabel,
  replyShort,
  sameName,
  sampleGuests,
  sampleInvited,
  sampleQuestions,
  partyWords, stats,
  timeAgo,
  toCsv,
  type Guest,
  type Question,
  type Reply,
} from '@/lib/dashboard'
import { phToday } from '@/lib/dates'
import { themeStyle } from '@/lib/invitations'
import { findOrderByLink, freeFixStatus, hasLiveInvitation, orderPath, sampleOrder, saveOrder, siteHost, type Order } from '@/lib/orders'
import { messengerUrl } from '@/lib/site-data'
import { eventWords } from '@/lib/event'
import { NotesEditor, ProgramEditor } from '@/components/editor/program-editor'
import { dateLabel, draftKey, hostNames, labelOf, secondStop, timeRange, initialsOf, newDraft, normalizeDraft, paletteOf, timeLabel, titleOf, type Draft, type Template } from '@/lib/templates'
import { cn } from '@/lib/utils'

// B10 · the host dashboard at /o/<id>-<token>/dashboard (FR-42…FR-48). No login: the order link is
// the key. Friendly, not an admin panel: overview · guests · edit page · settings · RSVP Plus.
// Desktop: a left sidebar. Phones: tabs. Edits write to the design's draft, so "view my invitation"
// shows them straight away ("live now"). Everything is mock and kept on this device.

type Tab = 'overview' | 'guests' | 'edit' | 'settings' | 'plus'
type Snapshot = { time: string; venue: string; message: string; hosts?: string; second?: string }
type DashState = {
  guests: Guest[]
  questions: Question[]
  invited: string[]
  settings: { password: boolean; passwordValue: string; showGuests: boolean; rsvpOn: boolean; rsvpBy: string; maxParty: number }
  /** What the delivered files show; edits that differ make the files out of date (FR-44). */
  snapshot: Snapshot
  plus: boolean
}

const tabs: { id: Tab; label: string; icon: typeof Users }[] = [
  { id: 'overview', label: 'overview', icon: BarChart3 },
  { id: 'guests', label: 'guests', icon: Users },
  { id: 'edit', label: 'edit page', icon: Pencil },
  { id: 'settings', label: 'settings', icon: Settings },
  { id: 'plus', label: 'RSVP Plus', icon: Sparkles },
]

const noop = () => {}

export function Dashboard({ link }: { link: string }) {
  const { prices, getTemplate } = useCatalog()
  const [order, setOrder] = useState<Order | null>(null)
  const [template, setTemplate] = useState<Template | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [dash, setDash] = useState<DashState | null>(null)
  const [tab, setTab] = useState<Tab>('overview')
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null)
  const [after, setAfter] = useState(false)
  const [save, setSave] = useState<'idle' | 'saving' | 'saved'>('idle')
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const flash = useCallback((msg: string, undo?: () => void) => {
    setToast({ msg, undo })
    setTimeout(() => setToast((t) => (t?.msg === msg ? null : t)), undo ? 5000 : 2600)
  }, [])

  // Load the order, its design's draft and this dashboard's saved state.
  useEffect(() => {
    let o = findOrderByLink(link)
    if (!o) {
      const [id, token] = link.split('-')
      o = { ...sampleOrder(prices), id: id || '7k3q', token: token || 'p9x2mf4t', status: 'delivered', deliveredAt: new Date(Date.now() - 36e5).toISOString() }
    }
    const t = getTemplate(o.template) ?? getTemplate('capiz-at-dusk')!
    let d = newDraft(t)
    try {
      const raw = localStorage.getItem(draftKey(t.slug))
      if (raw) d = normalizeDraft(t, JSON.parse(raw))
    } catch {}
    let s: DashState | null = null
    try {
      const raw = localStorage.getItem(dashKey(o.id))
      if (raw) s = JSON.parse(raw) as DashState
    } catch {}
    s ??= {
      guests: sampleGuests(t.occasion),
      questions: sampleQuestions,
      invited: sampleInvited,
      settings: { password: false, passwordValue: '', showGuests: false, rsvpOn: true, rsvpBy: d.fields.rsvpBy, maxParty: 6 },
      snapshot: { ...fileWords(t, d), message: d.fields.message },
      plus: o.rsvpPlus,
    }
    setOrder(o)
    setTemplate(t)
    setDraft(d)
    setDash(s)
    const h = window.location.hash.slice(1) as Tab
    if (tabs.some((x) => x.id === h)) setTab(h)
  }, [link, prices, getTemplate])

  useEffect(() => {
    if (order && dash) {
      try {
        localStorage.setItem(dashKey(order.id), JSON.stringify(dash))
      } catch {}
    }
  }, [dash, order])

  const go = (t: Tab) => {
    setTab(t)
    window.history.replaceState(null, '', `#${t}`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Edits go live: they're written to the design's draft a moment after each change.
  const editDraft = (fn: (d: Draft) => Draft) => {
    setDraft((d) => {
      if (!d || !template) return d
      const next = { ...fn(d), updatedAt: Date.now() }
      setSave('saving')
      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        try {
          localStorage.setItem(draftKey(template.slug), JSON.stringify(next))
        } catch {}
        setSave('saved')
      }, 500)
      return next
    })
  }

  if (!order || !template || !draft || !dash) return <div className="min-h-dvh" />

  if (!hasLiveInvitation(order.product)) return <NoDashboard order={order} />

  const up = (patch: Partial<DashState>) => setDash((s) => (s ? { ...s, ...patch } : s))
  const theme = paletteOf(template, draft).theme
  const title = titleOf(template, draft.fields.name)
  const inviteUrl = `https://${siteHost}/${order.slug ?? ''}`
  const viewHref = `/ph/create/${template.slug}/preview`
  const copy = (text: string, msg: string) =>
    navigator.clipboard?.writeText(text).then(
      () => flash(msg),
      () => flash('couldn’t copy. Press and hold to copy instead.'),
    )
  const s = stats(dash.guests)

  const panelProps = { order, template, draft, dash, up, flash, copy, theme, title, inviteUrl, viewHref, go, after }

  return (
    <div className="min-h-dvh pb-24">
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-3 md:px-8">
          <a href={orderPath(order)} className="inline-flex min-h-11 w-24 items-center gap-1.5 rounded-full px-2 text-sm font-semibold hover:bg-muted md:w-40">
            <ArrowLeft className="size-4" aria-hidden="true" /> my order
          </a>
          <Logo className="scale-90" />
          <div className="flex w-24 justify-end md:w-40">
            <a href={viewHref} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:bg-muted" aria-label="View my invitation">
              <ExternalLink className="size-4" aria-hidden="true" /> <span className="hidden md:inline">my invitation</span>
            </a>
          </div>
        </div>
        {/* phones: tabs */}
        <nav aria-label="Dashboard" className="lg:hidden">
          <ul className="no-scrollbar flex gap-1.5 overflow-x-auto px-3 pb-2.5">
            {tabs.map((t) => (
              <li key={t.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => go(t.id)}
                  aria-current={tab === t.id ? 'page' : undefined}
                  className={cn('inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold', tab === t.id ? 'bg-ink text-paper' : 'bg-card ring-1 ring-ink/10')}
                >
                  {t.id === 'plus' && !dash.plus ? <Lock className="size-3.5" aria-hidden="true" /> : null}
                  {t.label}
                  {t.id === 'guests' && <span className={cn('text-xs', tab === t.id ? 'text-paper/70' : 'text-muted-foreground')}>{s.replies}</span>}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-5 pt-6 md:px-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:pt-10">
        {/* desktop: sidebar */}
        <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <div style={themeStyle(theme)} className="@container relative aspect-[4/3] overflow-hidden rounded-2xl bg-paper ring-1 ring-ink/10">
            <Art kind={draft.photos.hero?.art ?? template.cover} initial={initialsOf(draft.fields.name)} />
            <div className="absolute inset-x-3 bottom-3 rounded-lg bg-card/95 px-3 py-2 text-center text-ink shadow">
              <p className="truncate text-xl leading-tight">
                <NameText name={draft.fields.name || 'Your Name'} style={template.look.name} />
              </p>
              <p className="truncate text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">{dateLabel(draft.fields.date)}</p>
            </div>
          </div>
          <nav aria-label="Dashboard" className="mt-5">
            <ul className="flex flex-col gap-1">
              {tabs.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => go(t.id)}
                    aria-current={tab === t.id ? 'page' : undefined}
                    className={cn('flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold transition-colors', tab === t.id ? 'bg-ink text-paper' : 'hover:bg-card')}
                  >
                    <t.icon className="size-4" aria-hidden="true" />
                    <span className="flex-1">{t.label}</span>
                    {t.id === 'guests' && <span className={cn('text-xs', tab === t.id ? 'text-paper/70' : 'text-muted-foreground')}>{s.replies}</span>}
                    {t.id === 'plus' && !dash.plus && <Lock className="size-3.5 opacity-60" aria-hidden="true" />}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-5 flex flex-col gap-2 border-t border-ink/10 pt-5">
            <button type="button" onClick={() => copy(inviteUrl, 'invitation link copied')} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/20 px-4 text-sm font-semibold hover:border-ink">
              <Copy className="size-4" aria-hidden="true" /> copy invitation link
            </button>
          </div>
        </aside>

        <main className="min-w-0">
          {tab === 'overview' && <Overview {...panelProps} />}
          {tab === 'guests' && <Guests {...panelProps} />}
          {tab === 'edit' && <EditPage {...panelProps} editDraft={editDraft} save={save} setOrder={setOrder} />}
          {tab === 'settings' && <SettingsPanel {...panelProps} />}
          {tab === 'plus' && <PlusPanel {...panelProps} />}
        </main>
      </div>

      <MiniFooter />

      <div
        role="status"
        aria-live="polite"
        className={cn(
          'fixed inset-x-0 bottom-6 z-50 mx-auto flex w-fit max-w-[92vw] items-center gap-3 rounded-full bg-ink py-2 pl-5 pr-2 text-sm font-semibold text-paper shadow-xl transition-[opacity,transform] duration-300',
          toast ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0',
        )}
      >
        <span className="py-1.5">{toast?.msg}</span>
        {toast?.undo && (
          <button
            type="button"
            onClick={() => {
              toast.undo?.()
              setToast(null)
            }}
            className="min-h-9 rounded-full bg-paper px-4 text-ink"
          >
            undo
          </button>
        )}
      </div>

      <DevSwitcher
        onState={(st) => {
          if (st === 'plus') up({ plus: !dash.plus })
          if (st === 'empty') up({ guests: [] })
          if (st === 'sample') up({ guests: sampleGuests(template.occasion) })
          if (st === 'after') setAfter((a) => !a)
          if (st === 'files') {
            const o = { ...order, product: 'image' as const }
            saveOrder(o)
            setOrder(o)
          }
        }}
      />
    </div>
  )
}

/* ─── shared ───────────────────────────────────────────────────────────── */

type PanelProps = {
  order: Order
  template: Template
  draft: Draft
  dash: DashState
  up: (patch: Partial<DashState>) => void
  flash: (msg: string, undo?: () => void) => void
  copy: (text: string, msg: string) => void
  theme: ReturnType<typeof paletteOf>['theme']
  title: string
  inviteUrl: string
  viewHref: string
  go: (t: Tab) => void
  after: boolean
}

/** What the files show, besides the name and date: a change here makes them out of date (FR-44). */
const fileWords = (t: Template, d: Draft): Omit<Snapshot, 'message'> => {
  const second = secondStop(t, d)
  return { time: timeRange(d.fields), venue: d.fields.venue, hosts: hostNames(d).join(' · '), second: second ? [second.label, second.time, second.venue].join(' · ') : '' }
}

function PanelTitle({ eyebrow, title, accent, children }: { eyebrow: string; title: string; accent?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
          <Sparkle /> {eyebrow}
        </p>
        <h1 className="font-serif text-[2.2rem] leading-[1.02] tracking-tight md:text-5xl" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
          {title}
          {accent && <em className="text-primary">{accent}</em>}
        </h1>
      </div>
      {children}
    </div>
  )
}

const avatarColors = flagColors

function Avatar({ name, i }: { name: string; i: number }) {
  return (
    <span aria-hidden="true" className={cn('grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-paper', avatarColors[i % avatarColors.length])}>
      {initials(name)}
    </span>
  )
}

const replyChip: Record<Reply, string> = {
  yes: 'bg-leaf/15 text-leaf',
  maybe: 'bg-foil/25 text-ink',
  no: 'bg-muted text-muted-foreground',
}

function eventStart(d: Draft) {
  return new Date(`${d.fields.date}T${d.fields.time || '17:00'}:00+08:00`).getTime()
}

/* ─── overview ─────────────────────────────────────────────────────────── */

function Overview({ template, draft, dash, title, inviteUrl, viewHref, copy, go, after }: PanelProps) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])
  const start = eventStart(draft)
  const over = after || now > start
  const ms = Math.max(0, start - now)
  const days = Math.floor(ms / 864e5)
  const hours = Math.floor((ms % 864e5) / 36e5)
  const s = stats(dash.guests)
  const latest = [...dash.guests].sort((a, b) => +new Date(b.at) - +new Date(a.at)).slice(0, 5)
  const archive = new Date(start + 60 * 864e5).toLocaleDateString('en-PH', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <>
      <PanelTitle eyebrow="your event" title={`${title}, `} accent={over ? 'what a night.' : 'coming up.'} />

      <section aria-label="Countdown" className="overflow-hidden rounded-[1.75rem] bg-ink p-6 text-paper md:p-8">
        {over ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-foil">thank-you mode</p>
            <p className="mt-2 font-serif text-3xl leading-tight md:text-4xl">The party’s over: your page now thanks your guests.</p>
            <p className="mt-2 text-sm text-paper/70">It goes private on {archive} (60 days after). Download your guest list before then.</p>
          </>
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-foil">counting down</p>
              <p className="mt-2 flex items-baseline gap-3 font-serif leading-none">
                <span className="text-6xl tabular-nums md:text-7xl">{days}</span>
                <span className="text-xl text-paper/70">days</span>
                <span className="text-4xl tabular-nums md:text-5xl">{hours}</span>
                <span className="text-xl text-paper/70">hours</span>
              </p>
              <p className="mt-2 text-sm text-paper/70">
                <span className="capitalize">{dateLabel(draft.fields.date)}</span> · {timeLabel(draft.fields.time)} · {draft.fields.venue}
              </p>
            </div>
            <div className="flex w-full gap-2 sm:w-auto">
              <a href={viewHref} target="_blank" rel="noopener" className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-paper px-5 text-sm font-semibold text-ink shadow-[0_3px_0_0_var(--foil)]">
                <ExternalLink className="size-4" aria-hidden="true" /> view my invitation
              </a>
              <button type="button" onClick={() => copy(inviteUrl, 'invitation link copied')} className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-paper/30 px-5 text-sm font-semibold hover:border-paper">
                <Copy className="size-4" aria-hidden="true" /> copy link
              </button>
            </div>
          </div>
        )}
      </section>

      <section aria-label="RSVP totals" className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { n: s.going, label: 'going', tone: 'text-leaf' },
          { n: s.maybe, label: 'maybe', tone: '' },
          { n: s.no, label: 'can’t come', tone: 'text-muted-foreground' },
          { n: s.headcount, label: s.kids ? `coming: ${s.grownUps} grown-ups, ${s.kids} ${s.kids === 1 ? 'kid' : 'kids'}` : 'total headcount', tone: 'text-primary', big: true },
        ].map((x) => (
          <div key={x.label} className={cn('rounded-2xl border border-ink/10 bg-card p-4', x.big && 'bg-kraft/60')}>
            <p className={cn('font-serif text-5xl leading-none tabular-nums', x.tone)}>{x.n}</p>
            <p className="mt-2 text-sm text-muted-foreground">{x.label}</p>
          </div>
        ))}
      </section>
      <p className="mt-3 text-sm text-muted-foreground">
        {dash.settings.rsvpOn ? (
          <>
            Replies close on <span className="font-semibold text-ink capitalize">{dateLabel(dash.settings.rsvpBy)}</span>.
          </>
        ) : (
          <span className="font-semibold text-primary">RSVPs are switched off. Turn them back on in settings.</span>
        )}
      </p>

      <section aria-labelledby="latest" className="mt-10">
        <div className="flex items-end justify-between gap-3">
          <h2 id="latest" className="font-serif text-2xl">
            latest replies
          </h2>
          {dash.guests.length > 0 && (
            <button type="button" onClick={() => go('guests')} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary">
              see all {s.replies} <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        {latest.length === 0 ? (
          <div className="mt-4 rounded-2xl border-2 border-dashed border-ink/15 p-8 text-center">
            <p className="font-serif text-2xl">no replies yet.</p>
            <p className="mt-1 text-sm text-muted-foreground">Share your link in the family GC: replies show up here as they come in.</p>
            <button type="button" onClick={() => copy(inviteUrl, 'invitation link copied')} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-paper">
              <Copy className="size-4" aria-hidden="true" /> copy invitation link
            </button>
          </div>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {latest.map((g, i) => (
              <li key={g.id} className="flex items-start gap-3 rounded-2xl bg-card p-3 ring-1 ring-ink/5">
                <Avatar name={g.name} i={i} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold">{g.name}</span>
                    <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', replyChip[g.reply])}>{replyLabel[g.reply]}</span>
                    {g.reply !== 'no' && <span className="text-xs text-muted-foreground">{partyWords(g)}</span>}
                  </p>
                  {g.message && <p className="mt-0.5 text-sm text-muted-foreground">“{g.message}”</p>}
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(g.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <CreateAnother template={template} />
    </>
  )
}

function CreateAnother({ template }: { template: Template }) {
  return (
    <section aria-labelledby="another" className="mt-10 flex flex-col gap-4 rounded-[1.5rem] border border-dashed border-foil bg-card p-5 md:flex-row md:items-center md:justify-between md:p-6">
      <div>
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
          <Sparkle /> what’s next?
        </p>
        <h2 id="another" className="mt-1 font-serif text-2xl">
          create another invitation
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">The next family celebration, a despedida, a reunion… Thank-you cards are coming soon.</p>
      </div>
      <a href={`/ph/templates?occasion=${template.occasion === 'parties' ? 'parties' : ''}`} className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full border-2 border-ink px-5 text-sm font-semibold hover:bg-ink hover:text-paper">
        browse designs <ArrowRight className="size-4" aria-hidden="true" />
      </a>
    </section>
  )
}

/* ─── guests ───────────────────────────────────────────────────────────── */

type Filter = 'all' | Reply

function Guests({ dash, up, flash, copy, inviteUrl, template }: PanelProps) {
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [editing, setEditing] = useState<Guest | 'new' | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const s = stats(dash.guests)

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return [...dash.guests]
      .filter((g) => (filter === 'all' || g.reply === filter) && (!needle || g.name.toLowerCase().includes(needle) || g.message.toLowerCase().includes(needle)))
      .sort((a, b) => +new Date(b.at) - +new Date(a.at))
  }, [dash.guests, q, filter])

  const dupes = (g: Guest) => dash.guests.filter((x) => sameName(x.name, g.name)).length > 1

  const remove = (g: Guest) => {
    const before = dash.guests
    up({ guests: before.filter((x) => x.id !== g.id) })
    setOpen(null)
    flash(`removed ${g.name}`, () => up({ guests: before }))
  }

  const saveGuest = (g: Guest) => {
    const exists = dash.guests.some((x) => x.id === g.id)
    up({ guests: exists ? dash.guests.map((x) => (x.id === g.id ? g : x)) : [g, ...dash.guests] })
    setEditing(null)
    flash(exists ? 'reply updated' : `added ${g.name}`)
  }

  return (
    <>
      <PanelTitle eyebrow="RSVPs" title="your " accent="guests.">
        <button type="button" onClick={() => setEditing('new')} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-paper">
          <UserPlus className="size-4" aria-hidden="true" /> add a reply
        </button>
      </PanelTitle>

      <p className="-mt-3 mb-5 text-sm text-muted-foreground">
        <span className="font-semibold text-ink">{s.headcount} coming</span>
        {s.kids > 0 && ` (${s.grownUps} grown-ups, ${s.kids} ${s.kids === 1 ? 'kid' : 'kids'})`} · {s.replies} replies · lola replied by phone? Add her reply yourself.
      </p>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <label className="relative flex-1">
          <span className="sr-only">search guests</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="search names or messages"
            className="h-12 w-full rounded-full border border-ink/15 bg-card pl-11 pr-4 outline-none focus:border-ink"
          />
        </label>
        <div role="group" aria-label="Filter replies" className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {(['all', 'yes', 'maybe', 'no'] as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={cn('inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold', filter === f ? 'border-ink bg-ink text-paper' : 'border-ink/15 bg-card')}
            >
              {f === 'all' ? 'all' : replyShort[f]}
              <span className={cn('text-xs font-normal', filter === f ? 'text-paper/70' : 'text-muted-foreground')}>{f === 'all' ? s.replies : f === 'yes' ? s.going : f === 'maybe' ? s.maybe : s.no}</span>
            </button>
          ))}
        </div>
      </div>

      {dash.guests.length === 0 ? (
        <div className="mt-6 rounded-2xl border-2 border-dashed border-ink/15 p-8 text-center">
          <p className="font-serif text-2xl">no replies yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">Share your link, or add a reply you got by phone.</p>
          <button type="button" onClick={() => copy(inviteUrl, 'invitation link copied')} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-paper">
            <Copy className="size-4" aria-hidden="true" /> copy invitation link
          </button>
        </div>
      ) : list.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-kraft/60 p-6 text-center text-sm">No one matches “{q}”. Try another name.</p>
      ) : (
        <ul className="mt-5 flex flex-col gap-2">
          {list.map((g, i) => (
            <GuestRow
              key={g.id}
              g={g}
              i={i}
              dup={dupes(g)}
              open={open === g.id}
              setOpen={(v) => setOpen(v ? g.id : null)}
              onEdit={() => {
                setOpen(null)
                setEditing(g)
              }}
              onRemove={() => remove(g)}
            />
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted-foreground md:hidden">Tip: swipe a reply left to edit or remove it.</p>

      <BottomSheet open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'add a reply' : 'edit reply'}>
        {editing !== null && <GuestForm key={editing === 'new' ? 'new' : editing.id} guest={editing === 'new' ? null : editing} maxParty={dash.settings.maxParty} occasion={template.occasion} onSave={saveGuest} />}
      </BottomSheet>
    </>
  )
}

function GuestRow({
  g,
  i,
  dup,
  open,
  setOpen,
  onEdit,
  onRemove,
}: {
  g: Guest
  i: number
  dup: boolean
  open: boolean
  setOpen: (v: boolean) => void
  onEdit: () => void
  onRemove: () => void
}) {
  const start = useRef<number | null>(null)
  const [dx, setDx] = useState(0)
  const shift = open ? -136 : 0

  return (
    <li className="relative overflow-hidden rounded-2xl bg-ink/90">
      {/* actions behind the card (phones: swipe left) */}
      <div inert={!open} className="absolute inset-y-0 right-0 flex items-center gap-1 pr-2 md:hidden">
        <button type="button" onClick={onEdit} tabIndex={open ? 0 : -1} className="flex size-14 flex-col items-center justify-center gap-0.5 rounded-xl text-[0.7rem] font-semibold text-paper">
          <Pencil className="size-4" aria-hidden="true" /> edit
        </button>
        <button type="button" onClick={onRemove} tabIndex={open ? 0 : -1} className="flex size-14 flex-col items-center justify-center gap-0.5 rounded-xl bg-primary text-[0.7rem] font-semibold text-primary-foreground">
          <Trash2 className="size-4" aria-hidden="true" /> remove
        </button>
      </div>
      <div
        onPointerDown={(e) => {
          if (e.pointerType !== 'touch') return
          start.current = e.clientX
        }}
        onPointerMove={(e) => {
          if (start.current === null) return
          setDx(Math.max(-150, Math.min(40, e.clientX - start.current)))
        }}
        onPointerUp={() => {
          if (start.current === null) return
          if (dx < -50) setOpen(true)
          else if (dx > 30) setOpen(false)
          start.current = null
          setDx(0)
        }}
        onPointerCancel={() => {
          start.current = null
          setDx(0)
        }}
        style={{ transform: `translateX(${Math.min(0, shift + dx)}px)`, touchAction: 'pan-y' }}
        className={cn('relative flex items-start gap-3 bg-card p-3 ring-1 ring-ink/5', start.current === null && 'transition-transform duration-200')}
      >
        <Avatar name={g.name} i={i} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold">{g.name}</span>
            <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', replyChip[g.reply])}>{replyShort[g.reply]}</span>
            {g.via === 'manual' && <span className="rounded-full bg-kraft px-2 py-0.5 text-xs">added by you</span>}
            {dup && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">same name twice?</span>}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {g.reply === 'no' ? 'not coming' : partyWords(g)} · {timeAgo(g.at)}
          </p>
          {g.message && <p className="mt-1 text-sm">“{g.message}”</p>}
        </div>
        <div className="hidden shrink-0 gap-1 md:flex">
          <button type="button" onClick={onEdit} aria-label={`Edit ${g.name}`} className="grid size-11 place-items-center rounded-full hover:bg-muted">
            <Pencil className="size-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={onRemove} aria-label={`Remove ${g.name}`} className="grid size-11 place-items-center rounded-full hover:bg-muted">
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        </div>
        <button type="button" onClick={() => setOpen(!open)} aria-label={open ? 'Hide actions' : `Actions for ${g.name}`} aria-expanded={open} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted md:hidden">
          {open ? <X className="size-4" aria-hidden="true" /> : <MoreHorizontal className="size-4" aria-hidden="true" />}
        </button>
      </div>
    </li>
  )
}

function Count({ label, value, onChange, min, max, less, plus }: { label: string; value: number; onChange: (n: number) => void; min: number; max: number; less: string; plus: string }) {
  const button = 'grid size-11 place-items-center rounded-full border border-ink/20 text-lg disabled:opacity-30'
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm font-semibold">{label}</span>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={less} className={button}>
          −
        </button>
        <span className="w-8 text-center font-serif text-2xl tabular-nums">{value}</span>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={plus} className={button}>
          +
        </button>
      </div>
    </div>
  )
}

function GuestForm({ guest, maxParty, occasion, onSave }: { guest: Guest | null; maxParty: number; occasion: Template['occasion']; onSave: (g: Guest) => void }) {
  const [name, setName] = useState(guest?.name ?? '')
  const [reply, setReply] = useState<Reply>(guest?.reply ?? 'yes')
  const [party, setParty] = useState(guest?.party || 1)
  const [kids, setKids] = useState(guest?.kids ?? 0)
  const [message, setMessage] = useState(guest?.message ?? '')
  const [err, setErr] = useState(false)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!name.trim()) return setErr(true)
        onSave({
          id: guest?.id ?? `m${Date.now()}`,
          name: name.trim(),
          reply,
          party: reply === 'no' ? 0 : party,
          kids: reply === 'no' ? 0 : kids,
          message: message.trim(),
          at: guest?.at ?? new Date().toISOString(),
          via: guest?.via ?? 'manual',
          functions: guest?.functions ?? (reply === 'no' ? [] : functionsFor[occasion]),
          answers: guest?.answers,
        })
      }}
      className="flex flex-col gap-5"
    >
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">
          name <span className="text-primary">*</span>
        </span>
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value.slice(0, 60))
            setErr(false)
          }}
          placeholder="e.g. Lola Cora"
          aria-invalid={err}
          className={cn('h-13 w-full rounded-2xl border bg-paper px-4 outline-none focus:border-ink', err ? 'border-primary' : 'border-ink/15')}
          autoFocus
        />
        {err && <span className="mt-1.5 block text-xs text-primary">a name, so the list stays tidy</span>}
      </label>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">their reply</legend>
        <div className="grid grid-cols-3 gap-2">
          {(['yes', 'maybe', 'no'] as Reply[]).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={reply === r}
              onClick={() => setReply(r)}
              className={cn('min-h-12 rounded-2xl border px-2 text-sm font-semibold', reply === r ? 'border-ink bg-ink text-paper' : 'border-ink/15 bg-paper')}
            >
              {replyShort[r]}
            </button>
          ))}
        </div>
      </fieldset>
      {reply !== 'no' && (
        <div className="flex flex-col gap-2">
          <Count label="party size" value={party} onChange={(n) => { setParty(n); setKids((k) => Math.min(k, n)) }} min={1} max={maxParty} less="One fewer" plus="One more" />
          <Count label="how many are kids?" value={kids} onChange={setKids} min={0} max={party} less="One kid fewer" plus="One kid more" />
        </div>
      )}
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">note (optional)</span>
        <input value={message} onChange={(e) => setMessage(e.target.value.slice(0, 140))} placeholder="e.g. replied by phone" className="h-13 w-full rounded-2xl border border-ink/15 bg-paper px-4 outline-none focus:border-ink" />
      </label>
      <button type="submit" className="min-h-13 rounded-full bg-primary font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)]">
        {guest ? 'save changes' : 'add reply'}
      </button>
    </form>
  )
}

/* ─── edit page ────────────────────────────────────────────────────────── */

function EditPage({
  order,
  template,
  draft,
  dash,
  up,
  flash,
  viewHref,
  editDraft,
  save,
  setOrder,
}: PanelProps & { editDraft: (fn: (d: Draft) => Draft) => void; save: 'idle' | 'saving' | 'saved'; setOrder: (o: Order) => void }) {
  const { prices } = useCatalog()
  const f = draft.fields
  const set = (k: keyof Draft['fields'], v: string) => editDraft((d) => ({ ...d, fields: { ...d.fields, [k]: v } }))
  const now = fileWords(template, draft)
  // (a dashboard saved before a word was tracked, or with the time as "17:00", isn't a change)
  const was = { ...now, ...dash.snapshot, ...(/^\d\d:\d\d$/.test(dash.snapshot.time) && { time: timeRange({ time: dash.snapshot.time, endTime: '' }) }) }
  const names = { time: 'time', venue: 'venue', hosts: 'hosts', second: secondStop(template, draft)?.label.replace(/^the /, '') ?? 'second place' }
  const fileChanges = (['time', 'venue', 'hosts', 'second'] as const).filter((k) => was[k] !== now[k]).map((k) => names[k])
  const { left: fixesLeft, free: freeFix } = freeFixStatus(order)
  const hostDefs = template.fields.filter((x) => x.key === 'hosts' || x.key === 'hosts2')
  const rerender = `${messengerUrl}?text=${encodeURIComponent(`Hi Starlit Invites! Please re-render the files (₱${prices.rerender}) for order ${order.code}: I changed the ${fileChanges.join(' and ')}.`)}`

  return (
    <>
      <PanelTitle eyebrow="edit page" title="change the details, " accent="live.">
        <span className={cn('inline-flex min-h-9 items-center gap-2 self-start rounded-full px-3 text-sm font-semibold md:self-auto', save === 'saving' ? 'bg-muted' : 'bg-leaf/15 text-leaf')} aria-live="polite">
          <span className={cn('size-2 rounded-full', save === 'saving' ? 'animate-twinkle bg-foil' : 'bg-leaf')} />
          {save === 'saving' ? 'saving…' : 'saved · live now'}
        </span>
      </PanelTitle>
      <p className="-mt-3 mb-6 max-w-xl text-sm text-muted-foreground">
        Changes show on your Live Invitation straight away, for free. Guests always see the latest. To change the name or the date, message us.
      </p>

      {fileChanges.length > 0 && (
        <div role="alert" className="mb-6 flex flex-col gap-3 rounded-2xl border border-foil bg-foil/15 p-4 md:flex-row md:items-center md:justify-between">
          <p className="text-sm">
            <span className="font-semibold">Your image, reel and print PDF still show the old {fileChanges.join(' and ')}.</span> The Live Invitation is already up to date.
          </p>
          {freeFix ? (
            <button
              type="button"
              onClick={() => {
                const o = { ...order, fixesUsed: (order.fixesUsed ?? 0) + 1 }
                saveOrder(o)
                setOrder(o)
                up({ snapshot: { ...now, message: f.message } })
                flash('your files are being remade')
              }}
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-paper"
            >
              update my files · free fix ({fixesLeft} left)
            </button>
          ) : (
            <a href={rerender} target="_blank" rel="noopener" className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
              re-render files · ₱{prices.rerender}
            </a>
          )}
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-8">
          <Group title="when & where">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="d-time" className="mb-1.5 block text-sm font-semibold">
                  start time
                </label>
                <TimePicker id="d-time" label="start time" value={f.time} onChange={(v) => set('time', v)} />
              </div>
              <div>
                <label htmlFor="d-end" className="mb-1.5 block text-sm font-semibold">
                  end time (optional)
                </label>
                <TimePicker id="d-end" label="what time does it end?" value={f.endTime} onChange={(v) => set('endTime', v)} clearable />
              </div>
              <Text id="d-venue" label="venue" value={f.venue} max={60} onChange={(v) => set('venue', v)} className="sm:col-span-2" />
              <Text id="d-map" label="map link (optional)" value={f.mapLink} onChange={(v) => set('mapLink', v)} placeholder="paste a Google Maps link" className="sm:col-span-2" />
            </div>
            <div className="mt-5 rounded-2xl bg-card px-4 py-1 ring-1 ring-ink/10">
              <Switch on={draft.secondOn} onChange={(v) => editDraft((d) => ({ ...d, secondOn: v }))} label={`a second place: ${eventWords[template.occasion].second}`} description={eventWords[template.occasion].secondHint} />
              {draft.secondOn && (
                <div className="grid gap-4 pb-4 pt-2 sm:grid-cols-2">
                  <Text id="d-second" label="what is it?" value={f.secondName} max={24} onChange={(v) => set('secondName', v)} />
                  <div>
                    <label htmlFor="d-second-time" className="mb-1.5 block text-sm font-semibold">
                      its time
                    </label>
                    <TimePicker id="d-second-time" label="what time does it start?" value={f.secondTime} onChange={(v) => set('secondTime', v)} />
                  </div>
                  <Text id="d-second-venue" label="its venue" value={f.secondVenue} max={60} onChange={(v) => set('secondVenue', v)} className="sm:col-span-2" />
                  <Text id="d-second-map" label="its map link (optional)" value={f.secondMap} onChange={(v) => set('secondMap', v)} placeholder="paste a Google Maps link" className="sm:col-span-2" />
                  {!f.secondVenue.trim() && <p className="text-sm text-muted-foreground sm:col-span-2">It shows on your invitation once it has a venue.</p>}
                </div>
              )}
            </div>
          </Group>

          <Group title="who’s inviting">
            <div className="grid gap-4">
              {hostDefs.map((x) => (
                <Text key={x.key} id={`d-${x.key}`} label={labelOf(template, draft, x)} value={f[x.key]} max={x.max} onChange={(v) => set(x.key, v)} placeholder={x.placeholder} />
              ))}
            </div>
          </Group>

          <Group title="a short message">
            <textarea
              value={f.message}
              onChange={(e) => set('message', e.target.value.slice(0, 180))}
              rows={3}
              className="w-full resize-none rounded-2xl border border-ink/15 bg-card p-4 outline-none focus:border-ink"
              aria-label="Message"
            />
            <p className="mt-1 text-right text-xs text-muted-foreground">{f.message.length}/180</p>
          </Group>

          <Group title="the program" hint="Shown as a timeline on your invitation. Leave it empty to hide it.">
            <ProgramEditor template={template} draft={draft} onUpdate={editDraft} />
          </Group>

          <Group title="good to know" hint="Answer what guests keep asking in the GC. Pick only what you need.">
            <NotesEditor template={template} draft={draft} onUpdate={editDraft} />
          </Group>

          {template.lists.length > 0 && (
            <Group title={template.wording.listsHeading?.eyebrow ?? 'lists'} hint="One name per line. Names are optional.">
              <div className="rounded-2xl bg-card px-4 py-1 ring-1 ring-ink/10">
                <Switch on={draft.listsOn} onChange={(v) => editDraft((d) => ({ ...d, listsOn: v }))} label="show this section on the invitation" />
              </div>
              {draft.listsOn && (
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {template.lists.map((l) => {
                    const item = draft.lists[l.key]
                    return (
                      <label key={l.key} className="block">
                        <span className="mb-1.5 block text-sm font-semibold">{item.label || l.label}</span>
                        <textarea
                          value={item.names.join('\n')}
                          onChange={(e) => editDraft((d) => ({ ...d, lists: { ...d.lists, [l.key]: { ...d.lists[l.key], names: e.target.value.split('\n').slice(0, l.max) } } }))}
                          rows={5}
                          placeholder="one name per line"
                          className="w-full resize-y rounded-2xl border border-ink/15 bg-card p-3 text-sm outline-none focus:border-ink"
                        />
                      </label>
                    )
                  })}
                </div>
              )}
            </Group>
          )}

          <Group title="photos">
            <PhotoEditor
              frames={template.frames}
              photos={draft.photos}
              onChange={(id, p) => editDraft((d) => ({ ...d, photos: { ...d.photos, [id]: p } }))}
              errorKeys={[]}
              art={template.art}
              initial={initialsOf(f.name)}
            />
          </Group>

          <Group title="music">
            <div className="rounded-2xl bg-card px-4 py-1 ring-1 ring-ink/10">
              <Switch
                on={draft.music !== null}
                onChange={(v) => editDraft((d) => ({ ...d, music: v ? (template.sample.music ?? template.tracks[0]?.id ?? null) : null }))}
                label="play music on the invitation"
                description={draft.music ? template.tracks.find((t) => t.id === draft.music)?.name : 'off: the page stays quiet'}
              />
            </div>
          </Group>
        </div>

        <div className="hidden xl:block">
          <div className="sticky top-24">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">your invitation, now</p>
            <div className="h-[34rem]">
              <Preview template={template} draft={draft} tab="live" activeField={null} onEdit={noop} fullPreviewHref={viewHref} />
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="font-serif text-2xl">{title}</h2>
      {hint && <p className="mb-3 mt-0.5 text-sm text-muted-foreground">{hint}</p>}
      <div className={hint ? '' : 'mt-3'}>{children}</div>
    </section>
  )
}

function Text({ id, label, value, onChange, max, placeholder, className }: { id: string; label: string; value: string; onChange: (v: string) => void; max?: number; placeholder?: string; className?: string }) {
  return (
    <label htmlFor={id} className={cn('block', className)}>
      <span className="mb-1.5 flex justify-between text-sm font-semibold">
        {label}
        {max && <span className="font-normal text-muted-foreground">{value.length}/{max}</span>}
      </span>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(max ? e.target.value.slice(0, max) : e.target.value)}
        placeholder={placeholder}
        className="h-13 w-full rounded-2xl border border-ink/15 bg-card px-4 outline-none focus:border-ink"
      />
    </label>
  )
}

/* ─── settings ─────────────────────────────────────────────────────────── */

function SettingsPanel({ draft, dash, up, copy, inviteUrl }: PanelProps) {
  const st = dash.settings
  const set = (patch: Partial<DashState['settings']>) => up({ settings: { ...st, ...patch } })
  const today = phToday()
  const archive = new Date(eventStart(draft) + 60 * 864e5).toLocaleDateString('en-PH', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <>
      <PanelTitle eyebrow="settings" title="your page, " accent="your rules." />
      <div className="flex max-w-2xl flex-col gap-6">
        <div className="divide-y divide-ink/10 rounded-2xl bg-card px-4 ring-1 ring-ink/10">
          <Switch on={st.rsvpOn} onChange={(v) => set({ rsvpOn: v })} label="accept RSVPs" description={st.rsvpOn ? 'guests can reply until the deadline' : 'replies are closed; guests see a kind note'} />
          <Switch on={st.showGuests} onChange={(v) => set({ showGuests: v })} label="show “who’s coming” to guests" description="off by default, for privacy: only you see the list" />
          <div>
            <Switch on={st.password} onChange={(v) => set({ password: v })} label="password-protect the page" description="guests type it once before the invitation opens" />
            {st.password && (
              <label className="mb-4 block">
                <span className="sr-only">page password</span>
                <input
                  value={st.passwordValue}
                  onChange={(e) => set({ passwordValue: e.target.value.slice(0, 24) })}
                  placeholder="e.g. roses"
                  className={cn('h-12 w-full rounded-xl border bg-paper px-4 outline-none focus:border-ink', st.password && !st.passwordValue ? 'border-primary' : 'border-ink/15')}
                />
                {!st.passwordValue && <span className="mt-1 block text-xs text-primary">add a password, or switch this off</span>}
              </label>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="d-rsvpby" className="mb-1.5 block text-sm font-semibold">
            RSVP deadline
          </label>
          <DatePicker id="d-rsvpby" label="RSVP deadline" value={st.rsvpBy} onChange={(v) => set({ rsvpBy: v })} min={today} max={draft.fields.date} />
          <p className="mt-1.5 text-xs text-muted-foreground">on or before the party</p>
        </div>

        <div className="rounded-2xl bg-kraft/60 p-4 text-sm">
          <p className="font-semibold">your page address</p>
          <div className="mt-2 flex items-center gap-2 rounded-xl bg-card p-1.5 pl-3">
            <span className="min-w-0 flex-1 truncate">{inviteUrl.replace('https://', '')}</span>
            <button type="button" onClick={() => copy(inviteUrl, 'invitation link copied')} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 font-semibold text-paper">
              <Copy className="size-4" aria-hidden="true" /> copy
            </button>
          </div>
          <p className="mt-3 text-muted-foreground">After the party it switches to a thank-you page, and it goes private on {archive} (60 days later).</p>
        </div>
      </div>
    </>
  )
}

/* ─── RSVP Plus ────────────────────────────────────────────────────────── */

function PlusPanel(props: PanelProps) {
  const { prices } = useCatalog()
  const { dash, order } = props
  if (dash.plus) return <PlusTools {...props} />
  return (
    <>
      <PanelTitle eyebrow="RSVP Plus" title="the planner’s " accent="toolkit." />
      <div className="relative">
        <div aria-hidden="true" className="pointer-events-none select-none blur-[5px] saturate-50">
          <PlusTools {...props} />
        </div>
        <div className="absolute inset-x-0 top-6 mx-auto w-[min(100%,26rem)] rounded-[1.75rem] bg-ink p-6 text-paper shadow-2xl md:top-16 md:p-8">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-foil">
            <Lock className="size-3.5" aria-hidden="true" /> RSVP Plus
          </p>
          <p className="mt-2 font-serif text-3xl leading-tight">headcounts the caterer will love.</p>
          <ul className="mt-4 flex flex-col gap-2 text-sm text-paper/85">
            {['headcounts per part of the day', 'your own RSVP questions (meal, song…)', '“who hasn’t replied” from your guest list', 'ready-to-copy reminder messages', 'party size limits', 'CSV export for Excel or Google Sheets'].map((x) => (
              <li key={x} className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-foil" aria-hidden="true" /> {x}
              </li>
            ))}
          </ul>
          <a
            href={`/ph/pay/${order.code}?addon=rsvp-plus`}
            className="mt-6 flex min-h-13 items-center justify-center gap-2 rounded-full bg-paper font-semibold text-ink shadow-[0_3px_0_0_var(--foil)]"
          >
            upgrade · ₱{prices.rsvpPlusLater}
          </a>
          <p className="mt-2 text-center text-xs text-paper/60">pay with GCash, confirmed on Messenger</p>
        </div>
      </div>
    </>
  )
}

const tones = {
  sweet: (title: string, by: string, url: string) => `Hi! ✦ Just a sweet reminder to RSVP for ${title} by ${by}. We’d love to save you a seat: ${url}`,
  short: (title: string, by: string, url: string) => `Reminder: RSVP for ${title} by ${by} → ${url}`,
  tita: (title: string, by: string, url: string) => `Hello po! A gentle reminder to reply for ${title} on or before ${by}, so we can save you a seat 😊 ${url}`,
}

function PlusTools({ template, draft, dash, up, copy, title, inviteUrl, flash }: PanelProps) {
  const fns = functionsFor[template.occasion]
  const coming = dash.guests.filter((g) => g.reply !== 'no')
  const counts = fns.map((fn) => ({ fn, n: coming.filter((g) => (g.functions ?? fns).includes(fn)).reduce((a, g) => a + g.party, 0), kids: coming.filter((g) => (g.functions ?? fns).includes(fn)).reduce((a, g) => a + (g.kids ?? 0), 0) }))
  const maxN = Math.max(1, ...counts.map((c) => c.n))
  const notReplied = dash.invited.filter((n) => n.trim() && !dash.guests.some((g) => sameName(g.name, n)))
  const [tone, setTone] = useState<keyof typeof tones>('sweet')
  const by = (dateLabel(dash.settings.rsvpBy).split(' · ')[1] ?? dash.settings.rsvpBy).replace(/\b[a-z]/g, (c) => c.toUpperCase())
  const reminder = tones[tone](title, by, inviteUrl)

  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob(['﻿' + toCsv(dash.guests, dash.questions)], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `guest-list-${draft.fields.name.trim().toLowerCase().replace(/\s+/g, '-') || 'event'}.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    flash('guest list downloaded')
  }

  const setQ = (i: number, patch: Partial<Question>) => up({ questions: dash.questions.map((q, j) => (j === i ? { ...q, ...patch } : q)) })

  return (
    <div className="flex flex-col gap-10">
      {dash.plus && <PanelTitle eyebrow="RSVP Plus" title="the planner’s " accent="toolkit." />}

      <section aria-labelledby="p-fns">
        <h2 id="p-fns" className="font-serif text-2xl">
          headcount per part of the day
        </h2>
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {counts.map((c) => (
            <li key={c.fn} className="rounded-2xl bg-card p-4 ring-1 ring-ink/10">
              <div className="flex items-baseline justify-between">
                <span className="font-semibold">
                  {c.fn}
                  {c.kids > 0 && <span className="block text-sm font-normal text-muted-foreground">{c.kids} of them kids</span>}
                </span>
                <span className="font-serif text-4xl tabular-nums">{c.n}</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                <span className="block h-full origin-left rounded-full bg-foil" style={{ transform: `scaleX(${c.n / maxN})` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="p-q">
        <h2 id="p-q" className="font-serif text-2xl">
          your RSVP questions
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">Asked after the reply. Up to 3.</p>
        <ul className="mt-4 flex flex-col gap-3">
          {dash.questions.map((q, i) => {
            const answers = dash.guests.map((g) => g.answers?.[q.id]).filter(Boolean) as string[]
            return (
              <li key={q.id} className="rounded-2xl bg-card p-4 ring-1 ring-ink/10">
                <div className="flex items-center gap-2">
                  <input
                    value={q.text}
                    onChange={(e) => setQ(i, { text: e.target.value.slice(0, 60) })}
                    aria-label={`Question ${i + 1}`}
                    className="h-12 min-w-0 flex-1 rounded-xl border border-ink/15 bg-paper px-3 font-semibold outline-none focus:border-ink"
                  />
                  <button type="button" onClick={() => up({ questions: dash.questions.filter((_, j) => j !== i) })} aria-label={`Remove question ${i + 1}`} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted">
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  {(['choice', 'short'] as const).map((k) => (
                    <button key={k} type="button" aria-pressed={q.kind === k} onClick={() => setQ(i, { kind: k })} className={cn('min-h-9 rounded-full border px-3', q.kind === k ? 'border-ink bg-ink text-paper' : 'border-ink/15')}>
                      {k === 'choice' ? 'pick one' : 'short answer'}
                    </button>
                  ))}
                  {q.kind === 'choice' && (
                    <input
                      value={q.options.join(', ')}
                      onChange={(e) => setQ(i, { options: e.target.value.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 5) })}
                      placeholder="options, separated by commas"
                      aria-label="Options"
                      className="h-9 min-w-0 flex-1 rounded-full border border-ink/15 bg-paper px-3 outline-none focus:border-ink"
                    />
                  )}
                </div>
                {answers.length > 0 && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    {q.kind === 'choice'
                      ? q.options.map((o) => `${o}: ${answers.filter((a) => a === o).length}`).join(' · ')
                      : `${answers.length} answers · “${answers[0]}”…`}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
        {dash.questions.length < 3 && (
          <button
            type="button"
            onClick={() => up({ questions: [...dash.questions, { id: `q${Date.now()}`, text: 'your question', kind: 'short', options: [] }] })}
            className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary"
          >
            <Plus className="size-4" aria-hidden="true" /> add a question
          </button>
        )}
      </section>

      <section aria-labelledby="p-who" className="grid gap-6 md:grid-cols-2">
        <div>
          <h2 id="p-who" className="font-serif text-2xl">
            who hasn’t replied
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Paste your guest list, one name per line. We match it with the replies.</p>
          <textarea
            value={dash.invited.join('\n')}
            onChange={(e) => up({ invited: e.target.value.split('\n') })}
            rows={8}
            aria-label="Your guest list"
            className="mt-3 w-full resize-y rounded-2xl border border-ink/15 bg-card p-3 text-sm outline-none focus:border-ink"
          />
        </div>
        <div>
          <p className="font-serif text-xl">
            <span className="text-primary">{notReplied.length}</span> still to reply
          </p>
          <ul className="mt-3 flex max-h-72 flex-col gap-1.5 overflow-y-auto">
            {notReplied.map((n) => (
              <li key={n} className="flex items-center gap-2 rounded-xl bg-card p-2 pl-3 text-sm ring-1 ring-ink/5">
                <span className="flex-1">{n}</span>
                <button type="button" onClick={() => copy(reminder, `reminder for ${n} copied`)} className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-semibold hover:bg-muted">
                  <Copy className="size-3.5" aria-hidden="true" /> reminder
                </button>
              </li>
            ))}
            {notReplied.length === 0 && <li className="rounded-xl bg-leaf/10 p-3 text-sm text-leaf">Everyone on your list has replied ✦</li>}
          </ul>
        </div>
      </section>

      <section aria-labelledby="p-rem">
        <h2 id="p-rem" className="font-serif text-2xl">
          reminder message
        </h2>
        <div className="mt-3 flex gap-1.5">
          {(Object.keys(tones) as (keyof typeof tones)[]).map((k) => (
            <button key={k} type="button" aria-pressed={tone === k} onClick={() => setTone(k)} className={cn('min-h-10 rounded-full border px-4 text-sm font-semibold', tone === k ? 'border-ink bg-ink text-paper' : 'border-ink/15 bg-card')}>
              {k === 'tita' ? 'tita-approved' : k}
            </button>
          ))}
        </div>
        <p className="mt-3 rounded-2xl bg-card p-4 text-sm leading-relaxed ring-1 ring-ink/10">{reminder}</p>
        <button type="button" onClick={() => copy(reminder, 'reminder copied. Paste it in Messenger or Viber')} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-paper">
          <MessageCircle className="size-4" aria-hidden="true" /> copy for Messenger
        </button>
      </section>

      <section aria-labelledby="p-more" className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-card p-4 ring-1 ring-ink/10">
          <h2 id="p-more" className="font-semibold">
            party size limit
          </h2>
          <p className="text-sm text-muted-foreground">The most people one reply can bring.</p>
          <div className="mt-3 flex items-center gap-2">
            <button type="button" onClick={() => up({ settings: { ...dash.settings, maxParty: Math.max(1, dash.settings.maxParty - 1) } })} aria-label="Lower the limit" className="grid size-11 place-items-center rounded-full border border-ink/20 text-lg">
              −
            </button>
            <span className="w-10 text-center font-serif text-3xl tabular-nums">{dash.settings.maxParty}</span>
            <button type="button" onClick={() => up({ settings: { ...dash.settings, maxParty: Math.min(10, dash.settings.maxParty + 1) } })} aria-label="Raise the limit" className="grid size-11 place-items-center rounded-full border border-ink/20 text-lg">
              +
            </button>
          </div>
        </div>
        <div className="rounded-2xl bg-card p-4 ring-1 ring-ink/10">
          <p className="font-semibold">export your guest list</p>
          <p className="text-sm text-muted-foreground">A CSV with every reply and answer. Opens in Excel or Google Sheets.</p>
          <button type="button" onClick={exportCsv} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink px-5 text-sm font-semibold hover:bg-ink hover:text-paper">
            <Download className="size-4" aria-hidden="true" /> download CSV
          </button>
        </div>
      </section>
    </div>
  )
}

/* ─── no dashboard (file-only orders) ──────────────────────────────────── */

function NoDashboard({ order }: { order: Order }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-5 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-kraft">
        <Users className="size-7 text-primary" aria-hidden="true" />
      </span>
      <h1 className="mt-6 font-serif text-4xl leading-tight">
        the guest list comes with the <em className="text-primary">Live Invitation.</em>
      </h1>
      <p className="mt-3 text-muted-foreground">Your order has the files only, so there are no RSVPs to track. Upgrade to the complete set to get the Live Invitation and this dashboard.</p>
      <a href={`/ph/pay/${order.code}?upgrade=complete`} className="mt-6 inline-flex min-h-13 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_3px_0_0_var(--ink)]">
        upgrade to the complete set <ArrowRight className="size-5" aria-hidden="true" />
      </a>
      <a href={orderPath(order)} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold underline decoration-foil decoration-2 underline-offset-[6px]">
        back to my order
      </a>
    </main>
  )
}

/* ─── dev ──────────────────────────────────────────────────────────────── */

type DevState = 'plus' | 'empty' | 'sample' | 'after' | 'files'

function DevSwitcher({ onState }: { onState: (s: DevState) => void }) {
  const [open, setOpen] = useState(false)
  const dev = useDevTools()
  if (!dev) return null
  const states: { value: DevState; label: string }[] = [
    { value: 'plus', label: 'toggle RSVP Plus bought' },
    { value: 'empty', label: 'no replies yet' },
    { value: 'sample', label: 'sample replies' },
    { value: 'after', label: 'toggle after the event' },
    { value: 'files', label: 'file-only order (no dashboard)' },
  ]
  return (
    <div className="fixed bottom-3 right-3 z-[80] text-sm">
      {open && (
        <div className="mb-2 w-60 rounded-2xl border border-ink/15 bg-card p-2 shadow-xl">
          <p className="px-2 pb-1 pt-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary">dev · dashboard</p>
          {states.map((s) => (
            <button key={s.value} type="button" onClick={() => onState(s.value)} className="flex min-h-10 w-full items-center rounded-xl px-2 text-left hover:bg-muted">
              {s.label}
            </button>
          ))}
        </div>
      )}
      <button type="button" onClick={() => setOpen((o) => !o)} className="min-h-10 rounded-full bg-ink px-3 text-xs font-semibold text-paper shadow-lg">
        dev states
      </button>
    </div>
  )
}
