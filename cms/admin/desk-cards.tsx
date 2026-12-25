'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { formatMobile, stateWords } from '@/lib/orders'

export type DeskOrder = {
  id: number; code: string; status: string; name: string; mobile: string; party: string; design: string; what: string; total: number; received: number
  link: string; slug: string; reason: string; madeAt: string; saidAt: string | null; paidAt: string | null; cameFrom: string
  payments: { id: number; status: string; received: number | null; reference: string; by: string; at: string }[]
}

const isPaid = (s: string) => ['paid', 'rendering', 'render_failed', 'delivered', 'refunded'].includes(s)
const when = (iso: string) => new Date(iso).toLocaleString('en-PH', { timeZone: 'Asia/Manila', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

function wait(iso: string, now: number) {
  const min = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 6e4))
  return min < 1 ? 'just now' : min < 60 ? `${min} min` : min < 1440 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${Math.floor(min / 1440)} day${min >= 2880 ? 's' : ''}`
}

/** New payments appear without tapping: looked up again every 30 seconds, but never while she is typing. */
export function KeepFresh() {
  const router = useRouter()
  useEffect(() => {
    const t = setInterval(() => {
      if (!document.hidden && !document.querySelector('.desk-card form')) router.refresh()
    }, 30_000)
    return () => clearInterval(t)
  }, [router])
  return null
}

export const DeskCards = ({ orders }: { orders: DeskOrder[] }) => (
  <ul className="desk-list">
    {orders.map((o) => (
      <Card key={o.id} o={o} />
    ))}
  </ul>
)

type Done = { title: string; reply: string }

function Card({ o }: { o: DeskOrder }) {
  const router = useRouter()
  const [now, setNow] = useState<number | null>(null)
  const [open, setOpen] = useState<'yes' | 'no' | null>(null)
  const [done, setDone] = useState<Done | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])
  const paid = isPaid(o.status)
  const due = Math.max(0, o.total - o.received)
  const waiting = o.status === 'awaiting_verification' && o.saidAt && now ? now - new Date(o.saidAt).getTime() : 0
  const reply = done?.reply ?? replyFor(o)

  return (
    <li className="desk-card" data-order={o.code}>
      <div className="desk-top">
        <h2>{o.code}</h2>
        {o.status === 'awaiting_verification' && now && o.saidAt ? (
          <span className="desk-wait" data-long={waiting > 36e5 || undefined}>{waiting < 6e4 ? 'just now' : `waiting ${wait(o.saidAt, now)}`}</span>
        ) : (
          <span className="desk-status">{stateWords[o.status]}</span>
        )}
      </div>
      <p className="desk-due">
        <strong>₱{paid ? o.total : due}</strong>{' '}
        <span>{paid ? 'paid' : o.received > 0 ? `still to pay · ₱${o.received} of ₱${o.total} arrived` : 'to look for in GCash'}</span>
      </p>
      <dl>
        <div><dt>customer</dt><dd>{o.name} · <a href={`tel:+63${o.mobile}`}>0{formatMobile(o.mobile)}</a></dd></div>
        <div><dt>order</dt><dd>{o.what} · {o.design}{o.party && ` · ${o.party}`}</dd></div>
        <div><dt>ordered</dt><dd suppressHydrationWarning>{when(o.madeAt)}{o.cameFrom && ` · ${o.cameFrom}`}</dd></div>
        {o.status === 'rejected' && <div><dt>told them</dt><dd>{o.reason}</dd></div>}
        {o.payments.map((p) => (
          <div key={p.id}><dt>{p.status}</dt><dd suppressHydrationWarning>{p.received !== null && `₱${p.received} · `}{p.reference && `ref. ${p.reference} · `}{p.by}, {when(p.at)}</dd></div>
        ))}
      </dl>

      {done && <p className="desk-done" role="status">{done.title}</p>}
      {!paid && !done && open === null && (
        <div className="desk-buttons">
          <button className="desk-yes" onClick={() => setOpen('yes')}>the money arrived</button>
          {['awaiting_verification', 'pending_payment'].includes(o.status) && <button className="desk-no" onClick={() => setOpen('no')}>something’s wrong</button>}
        </div>
      )}
      {open && !done && (
        <CheckForm
          key={open}
          o={o}
          due={due}
          kind={open}
          onClose={() => setOpen(null)}
          onDone={(d) => {
            setOpen(null)
            setDone(d)
            // the card stays until she has copied the reply; the list behind is fresh on the next visit
          }}
        />
      )}
      {reply && <Reply text={reply} fresh={!!done} />}
      {done && <button className="desk-link" onClick={() => router.refresh()}>next payment</button>}
    </li>
  )
}

/** What to answer in the chat (FR-32). */
function replyFor(o: DeskOrder) {
  if (isPaid(o.status)) return `Hi ${o.name.split(' ')[0]}! Your payment for ${o.code} is confirmed ✦ Everything is on your order page: ${o.link}`
  if (o.status === 'rejected') return `Hi ${o.name.split(' ')[0]}! About ${o.code}: ${o.reason} You can sort it out here: ${o.link}`
  return `Hi ${o.name.split(' ')[0]}! Here is your order ${o.code}: ${o.link}`
}

function Reply({ text, fresh }: { text: string; fresh: boolean }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt('Copy this reply:', text)
    }
  }
  return (
    <div className="desk-reply">
      {fresh && <p>{text}</p>}
      <button onClick={copy}>{copied ? 'copied ✓' : fresh ? 'copy this reply for the chat' : 'copy a reply with the order link'}</button>
    </div>
  )
}

type Why = 'short' | 'missing' | 'other'

function CheckForm({ o, due, kind, onClose, onDone }: { o: DeskOrder; due: number; kind: 'yes' | 'no'; onClose: () => void; onDone: (d: Done) => void }) {
  const [reference, setReference] = useState('')
  const [received, setReceived] = useState('')
  const [why, setWhy] = useState<Why | null>(null)
  const [note, setNote] = useState('')
  const [more, setMore] = useState(false)
  const [problem, setProblem] = useState<{ message: string; field?: string; over?: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const money = kind === 'yes' || why === 'short'
  const ready = kind === 'yes' ? reference && received : why && (why === 'missing' || (why === 'short' ? reference && received : note.trim()))
  const first = o.name.split(' ')[0]

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setProblem(null)
    try {
      const res = await fetch(`/api/desk/${o.id}/${kind === 'yes' ? 'confirm' : 'reject'}`, {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reference, received, why, note, more }),
      })
      const data = (await res.json()) as { message?: string; field?: string; over?: number; already?: boolean }
      if (!res.ok) setProblem({ message: data.message ?? 'That didn’t work. Try again.', field: data.field, over: data.over })
      else if (data.already) onDone({ title: 'Somebody already did this one. Nothing was changed.', reply: '' })
      else if (kind === 'yes') onDone({ title: `${o.code} is paid. Tell ${first}:`, reply: `Hi ${first}! Your payment for ${o.code} is confirmed ✦ Everything is on your order page: ${o.link}` })
      else {
        const said = why === 'missing' ? 'we couldn’t find this payment in GCash yet. Can you check it, or send us the screenshot?' : why === 'short' ? `₱${received} arrived, so ₱${due - Number(received)} is still missing.` : note.trim()
        onDone({ title: `${o.code} is back with the customer. Tell ${first}:`, reply: `Hi ${first}! About ${o.code}: ${said} You can sort it out here: ${o.link}` })
      }
    } catch {
      setProblem({ message: 'No connection. Nothing was changed. Check your internet, then try again.' })
    }
    setBusy(false)
  }

  return (
    <form onSubmit={send} className="desk-form" noValidate>
      {kind === 'yes' ? (
        <p>Open <b>GCash</b> and find the money there. A screenshot alone is not enough.</p>
      ) : (
        <fieldset>
          <legend>what’s wrong?</legend>
          {([['missing', 'I can’t find the money in GCash'], ['short', 'not enough arrived'], ['other', 'something else']] as const).map(([id, label]) => (
            <label key={id}><input type="radio" name={`why-${o.id}`} checked={why === id} onChange={() => { setWhy(id); setProblem(null) }} /> {label}</label>
          ))}
        </fieldset>
      )}
      {money && (
        <>
          <label htmlFor={`got-${o.id}`}>amount that arrived in GCash</label>
          <input id={`got-${o.id}`} value={received} onChange={(e) => { setReceived(e.target.value.replace(/[^\d.]/g, '')); setMore(false); setProblem(null) }} inputMode="decimal" autoComplete="off" autoFocus={kind === 'yes'} aria-invalid={problem?.field === 'received'} aria-describedby={`problem-${o.id}`} />
          <label htmlFor={`ref-${o.id}`}>GCash reference number</label>
          <input id={`ref-${o.id}`} value={reference} onChange={(e) => { setReference(e.target.value.slice(0, 40)); setProblem(null) }} inputMode="numeric" autoComplete="off" placeholder="13 digits" aria-invalid={problem?.field === 'reference'} aria-describedby={`problem-${o.id}`} />
        </>
      )}
      {why === 'other' && (
        <>
          <label htmlFor={`note-${o.id}`}>tell the customer (they’ll read this)</label>
          <textarea id={`note-${o.id}`} value={note} onChange={(e) => setNote(e.target.value.slice(0, 200))} rows={3} />
        </>
      )}
      <p id={`problem-${o.id}`} role="alert" className="desk-problem">{problem?.message}</p>
      {problem?.over && (
        <label className="desk-more"><input type="checkbox" checked={more} onChange={(e) => setMore(e.target.checked)} /> yes, ₱{received} is right. I’ll send ₱{problem.over} back.</label>
      )}
      <div className="desk-buttons">
        <button className="desk-yes" disabled={busy || !ready || (!!problem?.over && !more)}>{busy ? 'saving…' : kind === 'yes' ? 'confirm the payment' : 'tell the customer'}</button>
        <button type="button" className="desk-no" onClick={onClose}>go back</button>
      </div>
    </form>
  )
}
