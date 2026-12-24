'use client'

import { Clock, Plus, X } from 'lucide-react'
import { adultsOnlyText, clock, minutesOf, moveProgram, noteMax, noteTopics, programDrift, programMax, readTime, starterProgram, type NoteKey } from '@/lib/event'
import { timeLabel, type Draft, type Template } from '@/lib/templates'
import { cn } from '@/lib/utils'
import { Switch } from './controls'

// The program and the "good to know" notes. Used before paying (the editor's extras) and after
// (the dashboard's edit page), so the host meets the same thing twice. Both are optional.

type Props = { template: Template; draft: Draft; onUpdate: (fn: (d: Draft) => Draft) => void }

const box = 'rounded-xl border border-ink/20 bg-paper px-3 text-base outline-none focus:border-ink'

export function ProgramEditor({ template, draft, onUpdate }: Props) {
  const items = draft.schedule
  const set = (schedule: Draft['schedule']) => onUpdate((d) => ({ ...d, schedule }))
  const patch = (i: number, p: Partial<Draft['schedule'][number]>) => set(items.map((x, j) => (j === i ? { ...x, ...p } : x)))
  const drift = programDrift(items, draft.fields.time)

  if (!items.length)
    return (
      <div id="field-program" tabIndex={-1} className="flex flex-col gap-2 outline-none sm:flex-row">
        <button type="button" onClick={() => set(starterProgram(template, draft.fields.time))} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-paper">
          <Clock className="size-4" aria-hidden="true" /> start with a ready-made program
        </button>
        <button type="button" onClick={() => set([{ time: timeLabel(draft.fields.time), title: '' }])} className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full border border-ink/20 px-5 text-sm font-semibold">
          <Plus className="size-4" aria-hidden="true" /> write my own
        </button>
      </div>
    )

  return (
    <div id="field-program" tabIndex={-1} className="outline-none">
      {drift > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-kraft/60 px-3 py-2 text-sm">
          <span>Your party starts at {timeLabel(draft.fields.time)}, but the program starts earlier.</span>
          <button type="button" onClick={() => set(moveProgram(items, drift))} className="inline-flex min-h-11 items-center font-semibold underline decoration-foil decoration-2 underline-offset-4">
            move the program
          </button>
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {items.map((x, i) => (
          <li key={i} className="flex items-center gap-2">
            <input
              value={x.time}
              onChange={(e) => patch(i, { time: e.target.value.slice(0, 10) })}
              onBlur={() => {
                const m = readTime(x.time, minutesOf(draft.fields.time))
                if (m !== null) patch(i, { time: clock(m) })
              }}
              placeholder="6:00pm"
              aria-label={`Time for item ${i + 1}`}
              className={cn(box, 'h-12 w-[5.75rem] shrink-0 font-serif italic')}
            />
            <input
              value={x.title}
              onChange={(e) => patch(i, { title: e.target.value.slice(0, 40) })}
              placeholder="what happens"
              aria-label={`Item ${i + 1}`}
              className={cn(box, 'h-12 min-w-0 flex-1')}
            />
            <button type="button" onClick={() => set(items.filter((_, j) => j !== i))} aria-label={`Remove item ${i + 1}`} className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted">
              <X className="size-4" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4">
        {items.length < programMax ? (
          <button type="button" onClick={() => set([...items, { time: '', title: '' }])} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary">
            <Plus className="size-4" aria-hidden="true" /> add to the program
          </button>
        ) : (
          <span className="text-sm text-muted-foreground">that’s the most it can hold</span>
        )}
        <button type="button" onClick={() => set([])} className="inline-flex min-h-11 items-center text-sm text-muted-foreground underline underline-offset-4">
          remove the program
        </button>
      </div>
    </div>
  )
}

export function NotesEditor({ template, draft, onUpdate }: Props) {
  const topics = noteTopics(template.occasion)
  const left = topics.filter((t) => !draft.notes.some((n) => n.key === t.key))
  const setText = (key: NoteKey, text: string) => onUpdate((d) => ({ ...d, notes: d.notes.map((n) => (n.key === key ? { ...n, text } : n)) }))
  const kidsStart = topics.find((t) => t.key === 'kids')?.start ?? ''

  return (
    <div id="field-notes" tabIndex={-1} className="flex flex-col gap-3 outline-none">
      {draft.notes.map((n) => {
        const topic = topics.find((t) => t.key === n.key)
        if (!topic) return null
        return (
          <div key={n.key} className="rounded-2xl bg-card p-3 ring-1 ring-ink/10">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={`note-${n.key}`} className="text-sm font-semibold">
                {topic.label}
              </label>
              <div className="flex items-center gap-1">
                <span className="text-xs tabular-nums text-muted-foreground">
                  {n.text.length}/{noteMax}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdate((d) => ({ ...d, notes: d.notes.filter((x) => x.key !== n.key), adultsOnly: n.key === 'kids' ? false : d.adultsOnly }))}
                  aria-label={`Remove the note about ${topic.label}`}
                  className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-muted"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <textarea
              id={`note-${n.key}`}
              value={n.text}
              rows={3}
              maxLength={noteMax}
              placeholder={topic.hint}
              onChange={(e) => setText(n.key, e.target.value)}
              className={cn(box, 'w-full resize-none py-2.5')}
            />
            {n.key === 'kids' && (
              <Switch
                on={draft.adultsOnly}
                onChange={(v) =>
                  onUpdate((d) => ({
                    ...d,
                    adultsOnly: v,
                    // swap our own sentence, never the host's words
                    notes: d.notes.map((x) => (x.key === 'kids' && ['', kidsStart, adultsOnlyText].includes(x.text.trim()) ? { ...x, text: v ? adultsOnlyText : kidsStart } : x)),
                  }))
                }
                label="grown-ups only"
                description="the reply won’t ask how many kids"
              />
            )}
          </div>
        )
      })}
      {left.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {left.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                onUpdate((d) => ({ ...d, notes: [...d.notes, { key: t.key, text: t.start }] }))
                requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(`note-${t.key}`)?.focus()))
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-ink/20 bg-card px-4 text-sm font-semibold hover:border-ink/50"
            >
              <Plus className="size-4 text-primary" aria-hidden="true" /> {t.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
