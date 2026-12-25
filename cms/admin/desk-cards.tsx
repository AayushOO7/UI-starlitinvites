'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { formatMobile, stateWords } from '@/lib/orders'

export type DeskOrder = {
  id: number; code: string; status: string; name: string; mobile: string; party: string; design: string; what: string; total: number; received: number
  link: string; slug: string; reason: string; madeAt: string; saidAt: string | null; paidAt: string | null; cameFrom: string
  changed: string[]; extras: { code: string; what: string; total: number; status: string }[]; problem: string; canMake: boolean; canRefund: boolean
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
  const [open, setOpen] = useState<'yes' | 'no' | 'again' | 'refund' | null>(null)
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
        {o.changed.length > 0 && <div><dt>changes</dt><dd>{o.changed.map((c) => <span key={c} className="desk-line">{c}</span>)}</dd></div>}
        {o.extras.map((e) => (
          <div key={e.code}><dt>{e.what}</dt><dd>₱{e.total} · <a href={`/admin/payments?q=${e.code}`}>{e.code}</a> · {stateWords[e.status]}</dd></div>
        ))}
        {o.problem && <div><dt>files</dt><dd className="desk-problem">{o.problem}</dd></div>}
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
      {paid && !done && open === null && (o.canMake || o.canRefund) && (
        <Rest open={o.status === 'render_failed'}>
          {o.canMake && <button className={o.status === 'render_failed' ? 'desk-yes' : 'desk-no'} onClick={() => setOpen('again')}>make the files again</button>}
          {o.canRefund && <button className="desk-no" onClick={() => setOpen('refund')}>I refunded this</button>}
        </Rest>
      )}
      {(open === 'again' || open === 'refund') && !done && (
        <AfterForm
          key={open}
          o={o}
          kind={open}
          onClose={() => setOpen(null)}
          onDone={(d) => {
            setOpen(null)
            setDone(d)
          }}
        />
      )}
      {(open === 'yes' || open === 'no') && !done && (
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
      {done && <button className="desk-link" onClick={() => router.refresh()}>{paid ? 'back to the list' : 'next payment'}</button>}
    </li>
  )
}

/** What to answer in the chat (FR-32). */
function replyFor(o: DeskOrder) {
  if (o.status === 'refunded') return `Hi ${o.name.split(' ')[0]}! We sent your money for ${o.code} back to your GCash. Sorry it didn’t work out.`
  if (o.status === 'render_failed') return `Hi ${o.name.split(' ')[0]}! Your files for ${o.code} are taking longer than usual. We’re on it, and we’ll message you here when they’re ready.`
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

/** What she rarely needs on a finished order stays folded away; on a failed one it's right there. */
function Rest({ open, children }: { open: boolean; children: React.ReactNode }) {
  const buttons = <div className="desk-buttons">{children}</div>
  return open ? buttons : (
    <details className="desk-rest">
      <summary>something else</summary>
      {buttons}
    </details>
  )
}

function AfterForm({ o, kind, onClose, onDone }: { o: DeskOrder; kind: 'again' | 'refund'; onClose: () => void; onDone: (d: Done) => void }) {
  const all = o.total + o.extras.filter((e) => e.status === 'delivered').reduce((a, e) => a + e.total, 0)
  const [reference, setReference] = useState('')
  const [received, setReceived] = useState(String(all))
  const [problem, setProblem] = useState<{ message: string; field?: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const first = o.name.split(' ')[0]
  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setProblem(null)
    try {
      const res = await fetch(`/api/desk/${o.id}/${kind}`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reference, received }) })
      const data = (await res.json()) as { message?: string; field?: string; already?: boolean }
      if (!res.ok) setProblem({ message: data.message ?? 'That didn’t work. Try again.', field: data.field })
      else if (data.already) onDone({ title: 'Somebody already did this. Nothing was changed.', reply: '' })
      else if (kind === 'again') onDone({ title: 'The files are being made again, in about 3 minutes.', reply: '' })
      else onDone({ title: `${o.code} is marked as refunded. Tell ${first}:`, reply: `Hi ${first}! We sent ₱${received} for ${o.code} back to your GCash (ref. ${reference}). Sorry it didn’t work out.` })
    } catch {
      setProblem({ message: 'No connection. Nothing was changed. Check your internet, then try again.' })
    }
    setBusy(false)
  }
  return (
    <form onSubmit={send} className="desk-form" noValidate>
      {kind === 'again' ? (
        <p>We make all files again with the same words. It takes about 3 minutes, and it’s free for the customer.</p>
      ) : (
        <>
          <p>First send the money back in <b>GCash</b> to 0{formatMobile(o.mobile)}. This button only writes it down{o.what.startsWith('new files') || o.what.startsWith('upgrade') ? '.' : ', and the customer’s files and link stop working.'}</p>
          <label htmlFor={`back-${o.id}`}>amount you sent back</label>
          <input id={`back-${o.id}`} value={received} onChange={(e) => { setReceived(e.target.value.replace(/[^\d.]/g, '')); setProblem(null) }} inputMode="decimal" autoComplete="off" aria-invalid={problem?.field === 'received'} aria-describedby={`after-${o.id}`} />
          <label htmlFor={`backref-${o.id}`}>GCash reference number</label>
          <input id={`backref-${o.id}`} value={reference} onChange={(e) => { setReference(e.target.value.slice(0, 40)); setProblem(null) }} inputMode="numeric" autoComplete="off" placeholder="13 digits" aria-invalid={problem?.field === 'reference'} aria-describedby={`after-${o.id}`} />
        </>
      )}
      <p id={`after-${o.id}`} role="alert" className="desk-problem">{problem?.message}</p>
      <div className="desk-buttons">
        <button className="desk-yes" disabled={busy || (kind === 'refund' && !(reference && received))}>{busy ? 'saving…' : kind === 'again' ? 'yes, make them again' : 'yes, I sent it back'}</button>
        <button type="button" className="desk-no" onClick={onClose}>go back</button>
      </div>
    </form>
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
