'use client'

import { useState } from 'react'
import { ArrowRight, Check, ChevronDown, ChevronUp, ClipboardPaste, MapPin, Pause, Play, Plus, VolumeX, X } from 'lucide-react'
import type { Draft, DraftError, DraftList, DraftPhoto, EditorStep, FieldDef, FieldKey, ListKey, Template } from '@/lib/templates'
import { addDays, phToday } from '@/lib/dates'
import { eventWords } from '@/lib/event'
import { dressColorLibrary, initialsOf, labelOf, stepsFor } from '@/lib/templates'
import { cn } from '@/lib/utils'
import { PREVIEW_SECONDS, useTrackPreview } from './music-preview'
import { DatePicker, TimePicker } from './date-picker'
import { PhotoEditor } from './photo-frame'
import { NotesEditor, ProgramEditor } from './program-editor'

// The editor's controls (B3), generated from the template (FR-08): details · photos · look ·
// music · extras. Shared by the phone bottom sheet and the desktop side panel.

type Props = {
  template: Template
  draft: Draft
  step: EditorStep
  errors: DraftError[]
  activeField: string | null
  /** The one piece this order has, when an order is being fixed. */
  only?: string
  onStep: (s: EditorStep) => void
  onField: (key: FieldKey, value: string) => void
  onFocusField: (key: string | null) => void
  onPhoto: (id: string, p: DraftPhoto | null) => void
  onPalette: (id: string) => void
  onMusic: (id: string | null) => void
  /** Any other change to the draft (lists, dress colours…). */
  onUpdate: (fn: (d: Draft) => Draft) => void
}

export function StepChips({ template, step, onStep, errors, only }: Pick<Props, 'template' | 'step' | 'onStep' | 'errors' | 'only'>) {
  return (
    <nav aria-label="Editor steps" className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1 lg:mx-0 lg:px-0">
      {stepsFor(template, only).map((s, i) => {
        const bad = errors.some((e) => e.step === s.id)
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onStep(s.id)}
            aria-current={step === s.id ? 'step' : undefined}
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors',
              step === s.id ? 'border-ink bg-ink text-paper' : 'border-ink/15 hover:border-ink/40',
              bad && step !== s.id && 'border-primary text-primary',
            )}
          >
            <span className="font-serif text-xs italic opacity-70">{i + 1}</span>
            {s.label}
            {bad && <span className="size-1.5 rounded-full bg-primary" aria-label="needs attention" />}
          </button>
        )
      })}
    </nav>
  )
}

const todayPlus = (days: number) => addDays(phToday(), days)

function Field({
  def,
  value,
  error,
  active,
  onChange,
  onFocus,
  venue,
  maxDate,
}: {
  def: FieldDef
  value: string
  error?: string
  active: boolean
  onChange: (v: string) => void
  onFocus: (focused: boolean) => void
  venue: string
  /** For the RSVP deadline: no later than the party. */
  maxDate?: string
}) {
  const id = `field-${def.key}`
  const near = def.max ? value.length >= Math.floor(def.max * 0.85) : false
  const inputClass = cn(
    'w-full rounded-xl border bg-paper px-4 text-base outline-none transition-colors focus:border-ink',
    error ? 'border-primary ring-2 ring-primary/15' : active ? 'border-ink' : 'border-ink/20',
  )
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold">
          {def.label}
          {def.required && <span className="text-primary"> *</span>}
        </label>
        {def.max && (
          <span className={cn('font-mono text-xs tabular-nums', near ? 'font-semibold text-primary' : 'text-muted-foreground')} aria-live="polite">
            {value.length}/{def.max}
          </span>
        )}
      </div>
      {def.type === 'date' ? (
        <DatePicker
          id={id}
          label={def.key === 'rsvpBy' ? 'reply by when?' : 'when’s the party?'}
          value={value}
          onChange={onChange}
          min={todayPlus(1)}
          max={maxDate}
          invalid={Boolean(error)}
          onOpenChange={onFocus}
        />
      ) : def.type === 'time' ? (
        <TimePicker id={id} label={def.key === 'endTime' ? 'what time does it end?' : 'what time does it start?'} value={value} onChange={onChange} invalid={Boolean(error)} onOpenChange={onFocus} clearable={!def.required} />
      ) : def.type === 'longtext' ? (
        <textarea
          id={id}
          value={value}
          rows={3}
          maxLength={def.max}
          placeholder={def.placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-err` : undefined}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => onFocus(true)}
          onBlur={() => onFocus(false)}
          className={cn(inputClass, 'py-3')}
        />
      ) : (
        <input
          id={id}
          type={def.type === 'url' ? 'url' : def.type}
          value={value}
          maxLength={def.max}
          placeholder={def.placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-err` : undefined}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => onFocus(true)}
          onBlur={() => onFocus(false)}
          className={cn(inputClass, 'min-h-12')}
        />
      )}
      {error ? (
        <p id={`${id}-err`} className="text-sm text-primary">
          {error}
        </p>
      ) : (
        def.help && <p className="text-xs text-muted-foreground">{def.help}</p>
      )}
      {(def.key === 'venue' || def.key === 'secondVenue') && venue.trim() && (
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-9 w-fit items-center gap-1.5 text-xs font-semibold underline decoration-foil decoration-2 underline-offset-4"
        >
          <MapPin className="size-3.5" aria-hidden="true" /> check it on the map
        </a>
      )}
    </div>
  )
}

function NextStep({ template, step, onStep, only }: { template: Template; only?: string; step: EditorStep; onStep: (s: EditorStep) => void }) {
  const steps = stepsFor(template, only)
  const i = steps.findIndex((s) => s.id === step)
  const next = steps[i + 1]
  if (!next) return null
  return (
    <button
      type="button"
      onClick={() => onStep(next.id)}
      className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-ink px-5 text-sm font-semibold transition-colors hover:bg-ink hover:text-paper"
    >
      next: {next.label}
      <ArrowRight className="size-4" aria-hidden="true" />
    </button>
  )
}

/** An on/off switch (role="switch"); the knob moves with transform only. */
export function Switch({ on, onChange, label, description }: { on: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex min-h-12 w-full items-center justify-between gap-4 rounded-2xl text-left"
    >
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {description && <span className="block text-xs text-muted-foreground">{description}</span>}
      </span>
      <span className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-leaf' : 'bg-ink/20')}>
        <span
          className={cn(
            'absolute left-1 top-1 size-5 rounded-full bg-card shadow transition-transform duration-200 motion-reduce:transition-none',
            on ? 'translate-x-5' : 'translate-x-0',
          )}
        />
      </span>
    </button>
  )
}

function ListEditor({ template, draft, onUpdate }: Pick<Props, 'template' | 'draft' | 'onUpdate'>) {
  const [active, setActive] = useState<ListKey>(template.lists[0].key)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [paste, setPaste] = useState('')
  const def = template.lists.find((l) => l.key === active)!
  const list = draft.lists[active]
  const names = list.names
  const setList = (patch: Partial<DraftList>) =>
    onUpdate((d) => ({ ...d, lists: { ...d.lists, [active]: { ...d.lists[active], ...patch } } }))
  const set = (next: string[]) => setList({ names: next.slice(0, def.max) })
  const move = (i: number, d: -1 | 1) => {
    const j = i + d
    if (j < 0 || j >= names.length) return
    const next = [...names]
    ;[next[i], next[j]] = [next[j], next[i]]
    set(next)
  }
  // Names still exactly as in our sample aren't theirs: pasting a list replaces them.
  const sample = template.sample.lists[active] ?? []
  const isSample = names.length > 0 && names.length === sample.length && names.every((n, i) => n === sample[i])
  const kept = isSample ? [] : names.filter(Boolean)
  const room = def.max - kept.length
  const pasted = paste.split(/\r?\n|,/).map((x) => x.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean)

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl bg-paper px-4 py-1 ring-1 ring-ink/10">
        <Switch
          on={draft.listsOn}
          onChange={(v) => onUpdate((d) => ({ ...d, listsOn: v }))}
          label="show this section on the invitation"
          description={`${template.lists.map((l) => l.label.toLowerCase()).join(', ')}. Totally optional.`}
        />
      </div>

      {draft.listsOn && (
        <>
          <div role="tablist" aria-label="Lists" className="grid gap-1 rounded-full border border-ink/15 bg-paper p-1" style={{ gridTemplateColumns: `repeat(${template.lists.length}, minmax(0, 1fr))` }}>
            {template.lists.map((l) => {
              const item = draft.lists[l.key]
              return (
                <button
                  key={l.key}
                  type="button"
                  role="tab"
                  aria-selected={l.key === active}
                  onClick={() => setActive(l.key)}
                  className={cn(
                    'inline-flex min-h-11 items-center justify-center gap-1.5 truncate rounded-full px-2 text-sm font-semibold',
                    l.key === active ? 'bg-ink text-paper' : 'text-ink/70',
                    !item.on && 'line-through opacity-60',
                  )}
                >
                  {item.label || l.label}
                </button>
              )
            })}
          </div>

          <div className="rounded-2xl bg-paper px-4 py-1 ring-1 ring-ink/10">
            <Switch on={list.on} onChange={(v) => setList({ on: v })} label={`include ${list.label || def.label}`} />
          </div>

          {list.on && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-sm font-semibold">
                  title
                  <input
                    value={list.label}
                    maxLength={24}
                    onChange={(e) => setList({ label: e.target.value })}
                    placeholder={def.label}
                    className="min-h-11 rounded-xl border border-ink/20 bg-paper px-3 text-base font-normal outline-none focus:border-ink"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-semibold">
                  a short line
                  <input
                    value={list.hint}
                    maxLength={40}
                    onChange={(e) => setList({ hint: e.target.value })}
                    placeholder={def.hint}
                    className="min-h-11 rounded-xl border border-ink/20 bg-paper px-3 text-base font-normal outline-none focus:border-ink"
                  />
                </label>
              </div>

              <div>
                <p className="flex items-baseline justify-between text-sm">
                  <span className="font-semibold">names <span className="font-normal text-muted-foreground">(optional)</span></span>
                  <span className={cn('font-mono text-xs', names.length >= def.max ? 'font-semibold text-primary' : 'text-muted-foreground')}>
                    {names.length}/{def.max}
                  </span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Add as many as you like, or none. With no names, guests see “names revealed on the night”.
                </p>
              </div>

              {names.length > 0 && (
                <ol className="flex flex-col gap-1.5">
                  {names.map((n, i) => (
                    <li key={i} className="flex items-center gap-1">
                      <span className="w-6 shrink-0 text-right font-serif text-sm italic text-muted-foreground">{i + 1}</span>
                      <input
                        value={n}
                        maxLength={32}
                        onChange={(e) => set(names.map((x, k) => (k === i ? e.target.value : x)))}
                        aria-label={`${list.label} name ${i + 1}`}
                        className="min-h-11 min-w-0 flex-1 rounded-xl border border-ink/15 bg-paper px-3 text-[0.95rem] outline-none focus:border-ink"
                      />
                      <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="inline-flex size-10 items-center justify-center rounded-full hover:bg-muted disabled:opacity-25">
                        <ChevronUp className="size-4" aria-hidden="true" />
                        <span className="sr-only">Move up</span>
                      </button>
                      <button type="button" onClick={() => move(i, 1)} disabled={i === names.length - 1} className="inline-flex size-10 items-center justify-center rounded-full hover:bg-muted disabled:opacity-25">
                        <ChevronDown className="size-4" aria-hidden="true" />
                        <span className="sr-only">Move down</span>
                      </button>
                      <button type="button" onClick={() => set(names.filter((_, k) => k !== i))} className="inline-flex size-10 items-center justify-center rounded-full text-primary hover:bg-primary/10">
                        <X className="size-4" aria-hidden="true" />
                        <span className="sr-only">Remove</span>
                      </button>
                    </li>
                  ))}
                </ol>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={names.length >= def.max}
                  onClick={() => {
                    set([...names, ''])
                    requestAnimationFrame(() => {
                      const inputs = document.querySelectorAll<HTMLInputElement>(`input[aria-label^="${list.label} name"]`)
                      inputs[inputs.length - 1]?.focus()
                    })
                  }}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-paper disabled:opacity-40"
                >
                  <Plus className="size-4" aria-hidden="true" /> add a name
                </button>
                <button
                  type="button"
                  onClick={() => setPasteOpen((o) => !o)}
                  aria-expanded={pasteOpen}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-ink/20 px-4 text-sm font-semibold"
                >
                  <ClipboardPaste className="size-4" aria-hidden="true" /> paste many names
                </button>
                {names.length > 0 && (
                  <button type="button" onClick={() => set([])} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-muted-foreground underline underline-offset-4">
                    clear names
                  </button>
                )}
              </div>

              {pasteOpen && (
                <div className="rounded-2xl bg-muted p-3">
                  <label htmlFor="paste-names" className="text-sm font-semibold">
                    one name per line (copying from the family GC is fine)
                  </label>
                  <textarea
                    id="paste-names"
                    rows={5}
                    value={paste}
                    onChange={(e) => setPaste(e.target.value)}
                    placeholder={'Lolo Ramon\nTito Jun\nKuya Migs'}
                    className="mt-2 w-full rounded-xl border border-ink/15 bg-paper px-3 py-2 text-base outline-none focus:border-ink"
                  />
                  <p className="mt-1.5 text-sm" aria-live="polite">
                    {pasted.length > room ? (
                      <span className="text-primary">
                        This list holds {def.max}. {pasted.length - Math.max(0, room)} {pasted.length - room === 1 ? 'name won’t' : 'names won’t'} fit.
                      </span>
                    ) : isSample && pasted.length > 0 ? (
                      <span className="text-muted-foreground">Our sample names will be replaced.</span>
                    ) : null}
                  </p>
                  <button
                    type="button"
                    disabled={!pasted.length || room < 1}
                    onClick={() => {
                      set([...kept, ...pasted])
                      // nobody's tito goes missing: names that don't fit stay in the box
                      setPaste(pasted.slice(room).join('\n'))
                      setPasteOpen(pasted.length > room)
                    }}
                    className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-paper disabled:opacity-40"
                  >
                    <Check className="size-4" aria-hidden="true" /> add {pasted.length ? Math.max(0, Math.min(room, pasted.length)) : ''} names
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}

/** Dress code colours: free choice, not tied to the design's palette. */
function DressColors({ draft, onUpdate }: Pick<Props, 'draft' | 'onUpdate'>) {
  const chosen = draft.dressColors
  const has = (c: string) => chosen.some((x) => x.color.toLowerCase() === c.toLowerCase())
  const toggle = (label: string, color: string) =>
    onUpdate((d) => ({
      ...d,
      dressColors: has(color) ? d.dressColors.filter((x) => x.color.toLowerCase() !== color.toLowerCase()) : [...d.dressColors, { label, color }].slice(0, 6),
    }))

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold">dress code colours <span className="font-normal text-muted-foreground">(optional)</span></p>
        <span className="font-mono text-xs text-muted-foreground">{chosen.length}/6</span>
      </div>
      <p className="-mt-1 text-xs text-muted-foreground">Pick any colours you’d like guests to wear. They don’t have to match your design.</p>
      <ul className="grid grid-cols-5 gap-x-1 gap-y-2.5 sm:grid-cols-7" aria-label="Colours">
        {dressColorLibrary.map((c) => {
          const on = has(c.color)
          return (
            <li key={c.label}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(c.label, c.color)}
                className="flex w-full flex-col items-center gap-1 text-[0.68rem] leading-tight"
              >
                <span
                  className={cn(
                    'relative flex size-11 items-center justify-center rounded-full border border-ink/15 transition-transform duration-200 motion-reduce:transition-none',
                    on && 'scale-110 ring-2 ring-ink ring-offset-2 ring-offset-card',
                  )}
                  style={{ background: c.color }}
                >
                  {on && <Check className={cn('size-4', ['#ffffff', '#f7f1e3', '#ecd9b6', '#d8c6e8', '#c4c7cc'].includes(c.color) ? 'text-ink' : 'text-white')} aria-hidden="true" />}
                </span>
                {c.label}
              </button>
            </li>
          )
        })}
        <li>
          <label className="flex w-full cursor-pointer flex-col items-center gap-1 text-[0.68rem] leading-tight">
            <span className="relative flex size-11 items-center justify-center rounded-full border-2 border-dashed border-ink/30 bg-[conic-gradient(from_0deg,#e9b7bd,#c5944f,#a3b59a,#9cc3e4,#b9a7d6,#e9b7bd)]">
              <Plus className="size-4 text-ink" aria-hidden="true" />
              <input
                type="color"
                className="absolute inset-0 cursor-pointer opacity-0"
                onChange={(e) => toggle('custom', e.target.value)}
                aria-label="Add your own colour"
              />
            </span>
            your own
          </label>
        </li>
      </ul>
      {chosen.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {chosen.map((c) => (
            <button
              key={c.color}
              type="button"
              onClick={() => toggle(c.label, c.color)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-ink/15 bg-paper py-1 pl-1.5 pr-2.5 text-xs"
            >
              <span className="size-5 rounded-full border border-ink/10" style={{ background: c.color }} />
              {c.label}
              <X className="size-3" aria-hidden="true" />
              <span className="sr-only">remove</span>
            </button>
          ))}
          <button type="button" onClick={() => onUpdate((d) => ({ ...d, dressColors: [] }))} className="min-h-9 px-2 text-xs font-semibold underline underline-offset-4">
            any colour is fine
          </button>
        </div>
      )}
    </div>
  )
}

export function StepPanel(props: Props) {
  const { template, draft, step, errors, activeField, onStep, onField, onFocusField, onPhoto, onPalette, onMusic, onUpdate, only } = props
  const music = useTrackPreview()
  const errorFor = (key: string) => errors.find((e) => e.key === key)?.message

  return (
    <div>
      {step === 'details' && (
        <div className="flex flex-col gap-5">
          <h2 className="font-serif text-2xl">the details</h2>
          {template.fields.filter((def) => !def.second).map((def) => {
            const one = (def: FieldDef) => (
            <Field
              key={def.key}
              def={{ ...def, label: labelOf(template, draft, def) }}
              value={draft.fields[def.key] ?? ''}
              error={errorFor(def.key)}
              active={activeField === def.key}
              venue={def.key === 'secondVenue' ? draft.fields.secondVenue : draft.fields.venue}
              maxDate={def.key === 'rsvpBy' && draft.fields.date ? draft.fields.date : undefined}
              onChange={(v) => onField(def.key, v)}
              onFocus={(f) => onFocusField(f ? def.key : null)}
            />
            )
            if (def.key !== 'mapLink') return one(def)
            // the second place follows the first one's map
            const words = eventWords[template.occasion]
            return (
              <div key="places" className="flex flex-col gap-5">
                {one(def)}
                <div className="rounded-2xl bg-kraft/40 px-4 py-2 ring-1 ring-ink/10">
                  <Switch
                    on={draft.secondOn}
                    onChange={(v) => onUpdate((d) => ({ ...d, secondOn: v }))}
                    label={`a second place: ${words.second}`}
                    description={words.secondHint}
                  />
                  {draft.secondOn && <div className="flex flex-col gap-5 pb-3 pt-3">{template.fields.filter((x) => x.second).map(one)}</div>}
                </div>
              </div>
            )
          })}
          <div id="field-dressColors" tabIndex={-1} className="outline-none">
            <DressColors draft={draft} onUpdate={onUpdate} />
          </div>
        </div>
      )}

      {step === 'photos' && (
        <div>
          <h2 className="font-serif text-2xl">photos</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Every frame starts with this design’s <span className="font-semibold text-ink">animated artwork</span>. Keep it, or swap in your
            own photos, frame by frame.
          </p>
          <p className="mb-4 mt-2 rounded-xl bg-muted px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            No photo is required. Your photos stay on this phone until you order, and we shrink them first.
          </p>
          <PhotoEditor
            frames={template.frames}
            photos={draft.photos}
            onChange={onPhoto}
            errorKeys={errors.map((e) => e.key)}
            art={template.art}
            initial={initialsOf(draft.fields.name)}
          />
        </div>
      )}

      {step === 'look' && (
        <div>
          <h2 className="font-serif text-2xl">colours</h2>
          <p className="mt-1 text-sm text-muted-foreground">The whole set recolours at once: invitation, image, reel and print.</p>
          <div role="radiogroup" aria-label="Colour palette" className="mt-4 grid grid-cols-2 gap-3">
            {template.palettes.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={draft.palette === p.id}
                onClick={() => onPalette(p.id)}
                className={cn(
                  'flex flex-col items-start gap-3 rounded-2xl border-2 p-4 text-left transition-colors',
                  draft.palette === p.id ? 'border-ink bg-paper' : 'border-ink/10 hover:border-ink/30',
                )}
              >
                <span className="flex -space-x-2">
                  {p.swatches.map((c) => (
                    <span key={c} className="size-9 rounded-full border-2 border-card shadow-sm" style={{ background: c }} />
                  ))}
                </span>
                <span className="flex w-full items-center justify-between gap-2 text-sm font-semibold">
                  {p.name}
                  {draft.palette === p.id && <Check className="size-4" aria-hidden="true" />}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 'music' && (
        <div>
          <h2 className="font-serif text-2xl">music</h2>
          <p className="mt-1 text-sm text-muted-foreground">Plays on the Live Invitation after the guest taps, and on the reel.</p>
          <div role="radiogroup" aria-label="Music" className="mt-4 flex flex-col gap-2">
            {template.tracks.map((t) => {
              const selected = draft.music === t.id
              const playing = music.playing === t.id
              return (
                <div
                  key={t.id}
                  className={cn('flex items-center gap-3 rounded-2xl border-2 p-2 pl-4 transition-colors', selected ? 'border-ink bg-paper' : 'border-ink/10')}
                >
                  <button type="button" role="radio" aria-checked={selected} onClick={() => onMusic(t.id)} className="flex min-h-12 flex-1 flex-col items-start text-left">
                    <span className="font-semibold">{t.name}</span>
                    <span className="text-xs text-muted-foreground">{t.mood}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => (playing ? music.stop() : music.play(t.id))}
                    className="relative inline-flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ink text-paper"
                  >
                    {playing ? <Pause className="size-4 fill-current" aria-hidden="true" /> : <Play className="ml-0.5 size-4 fill-current" aria-hidden="true" />}
                    <span className="sr-only">{playing ? `Stop ${t.name}` : `Listen to 10 seconds of ${t.name}`}</span>
                    {playing && (
                      <span
                        aria-hidden="true"
                        className="animate-reel-progress absolute bottom-0 left-0 h-1 bg-foil"
                        style={{ '--reel-duration': `${PREVIEW_SECONDS * 1000}ms` } as React.CSSProperties}
                      />
                    )}
                  </button>
                </div>
              )
            })}
            <button
              type="button"
              role="radio"
              aria-checked={draft.music === null}
              onClick={() => {
                music.stop()
                onMusic(null)
              }}
              className={cn(
                'flex min-h-14 items-center gap-3 rounded-2xl border-2 px-4 text-left font-semibold transition-colors',
                draft.music === null ? 'border-ink bg-paper' : 'border-ink/10',
              )}
            >
              <VolumeX className="size-4" aria-hidden="true" /> no music
            </button>
          </div>
        </div>
      )}

      {step === 'extras' && template.lists.length > 0 && (
        <div id="field-lists" tabIndex={-1} className="mb-10 outline-none">
          <h2 className="font-serif text-2xl">{template.wording.listsHeading?.eyebrow ?? 'extras'}</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">
            {template.lists.length > 1 ? 'Keep them all, rename them, switch some off, or skip the whole section.' : 'Rename it, add names, or skip the whole section.'}
          </p>
          <ListEditor template={template} draft={draft} onUpdate={onUpdate} />
        </div>
      )}
      {step === 'extras' && (
        <div className="flex flex-col gap-10">
          <section>
            <h2 className="font-serif text-2xl">the program</h2>
            <p className="mb-4 mt-1 text-sm text-muted-foreground">What happens when, as a timeline on your invitation. Optional, and you can change it anytime.</p>
            <ProgramEditor template={template} draft={draft} onUpdate={onUpdate} />
          </section>
          <section>
            <h2 className="font-serif text-2xl">good to know</h2>
            <p className="mb-4 mt-1 text-sm text-muted-foreground">Answer what guests always ask in the GC. Pick only what you need.</p>
            <NotesEditor template={template} draft={draft} onUpdate={onUpdate} />
          </section>
        </div>
      )}

      <NextStep only={only} template={template} step={step} onStep={onStep} />
    </div>
  )
}
