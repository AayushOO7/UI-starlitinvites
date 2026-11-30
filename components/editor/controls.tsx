'use client'

import { useState } from 'react'
import { ArrowRight, Check, ChevronDown, ChevronUp, ClipboardPaste, MapPin, Pause, Play, Plus, VolumeX, X } from 'lucide-react'
import type { Draft, DraftError, DraftPhoto, EditorStep, FieldDef, FieldKey, ListKey, Template } from '@/lib/templates'
import { editorSteps } from '@/lib/templates'
import { cn } from '@/lib/utils'
import { PREVIEW_SECONDS, useTrackPreview } from './music-preview'
import { PhotoEditor } from './photo-frame'

// The editor's controls (B3), generated from the template (FR-08): details · photos · look ·
// music · extras. Shared by the phone bottom sheet and the desktop side panel.

type Props = {
  template: Template
  draft: Draft
  step: EditorStep
  errors: DraftError[]
  activeField: string | null
  onStep: (s: EditorStep) => void
  onField: (key: FieldKey, value: string) => void
  onFocusField: (key: string | null) => void
  onPhoto: (id: string, p: DraftPhoto | null) => void
  onPalette: (id: string) => void
  onMusic: (id: string | null) => void
  onList: (key: ListKey, names: string[]) => void
}

export function StepChips({ step, onStep, errors }: Pick<Props, 'step' | 'onStep' | 'errors'>) {
  return (
    <nav aria-label="Editor steps" className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1 lg:mx-0 lg:px-0">
      {editorSteps.map((s, i) => {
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

const todayPlus = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

function Field({
  def,
  value,
  error,
  active,
  onChange,
  onFocus,
  venue,
}: {
  def: FieldDef
  value: string
  error?: string
  active: boolean
  onChange: (v: string) => void
  onFocus: (focused: boolean) => void
  venue: string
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
      {def.type === 'longtext' ? (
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
          min={def.type === 'date' ? todayPlus(1) : undefined}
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
      {def.key === 'venue' && venue.trim() && (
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

function NextStep({ step, onStep }: { step: EditorStep; onStep: (s: EditorStep) => void }) {
  const i = editorSteps.findIndex((s) => s.id === step)
  const next = editorSteps[i + 1]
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

function ListEditor({ template, draft, onList }: Pick<Props, 'template' | 'draft' | 'onList'>) {
  const [active, setActive] = useState<ListKey>(template.lists[0].key)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [paste, setPaste] = useState('')
  const def = template.lists.find((l) => l.key === active)!
  const names = draft.lists[active]
  const set = (next: string[]) => onList(active, next.slice(0, def.max))
  const move = (i: number, d: -1 | 1) => {
    const j = i + d
    if (j < 0 || j >= names.length) return
    const next = [...names]
    ;[next[i], next[j]] = [next[j], next[i]]
    set(next)
  }

  return (
    <div>
      <div role="tablist" aria-label="Lists" className="grid grid-cols-3 gap-1 rounded-full border border-ink/15 bg-paper p-1">
        {template.lists.map((l) => (
          <button
            key={l.key}
            type="button"
            role="tab"
            aria-selected={l.key === active}
            onClick={() => setActive(l.key)}
            className={cn('min-h-11 rounded-full px-2 text-sm font-semibold', l.key === active ? 'bg-ink text-paper' : 'text-ink/70')}
          >
            {l.label}
          </button>
        ))}
      </div>
      <p className="mt-3 flex items-baseline justify-between text-sm">
        <span className="text-muted-foreground">{def.hint}</span>
        <span className={cn('font-mono text-xs', names.length >= def.max ? 'font-semibold text-primary' : 'text-muted-foreground')}>
          {names.length}/{def.max}
        </span>
      </p>

      <ol className="mt-3 flex flex-col gap-1.5">
        {names.map((n, i) => (
          <li key={i} className="flex items-center gap-1.5">
            <span className="w-6 shrink-0 text-right font-serif text-sm italic text-muted-foreground">{i + 1}</span>
            <input
              value={n}
              maxLength={32}
              onChange={(e) => set(names.map((x, k) => (k === i ? e.target.value : x)))}
              aria-label={`${def.label} name ${i + 1}`}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-ink/15 bg-paper px-3 text-[0.95rem] outline-none focus:border-ink"
            />
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="inline-flex size-9 items-center justify-center rounded-full hover:bg-muted disabled:opacity-25">
              <ChevronUp className="size-4" aria-hidden="true" />
              <span className="sr-only">Move up</span>
            </button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === names.length - 1} className="inline-flex size-9 items-center justify-center rounded-full hover:bg-muted disabled:opacity-25">
              <ChevronDown className="size-4" aria-hidden="true" />
              <span className="sr-only">Move down</span>
            </button>
            <button type="button" onClick={() => set(names.filter((_, k) => k !== i))} className="inline-flex size-9 items-center justify-center rounded-full text-primary hover:bg-primary/10">
              <X className="size-4" aria-hidden="true" />
              <span className="sr-only">Remove</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={names.length >= def.max}
          onClick={() => {
            set([...names, ''])
            requestAnimationFrame(() => {
              const inputs = document.querySelectorAll<HTMLInputElement>(`input[aria-label^="${def.label} name"]`)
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
      </div>

      {pasteOpen && (
        <div className="mt-3 rounded-2xl bg-muted p-3">
          <label htmlFor="paste-names" className="text-sm font-semibold">
            one name per line (from the family GC is fine)
          </label>
          <textarea
            id="paste-names"
            rows={5}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder={'Lolo Ramon\nTito Jun\nKuya Migs'}
            className="mt-2 w-full rounded-xl border border-ink/15 bg-paper px-3 py-2 text-base outline-none focus:border-ink"
          />
          <button
            type="button"
            onClick={() => {
              const added = paste
                .split(/\r?\n|,/)
                .map((s) => s.replace(/^\s*\d+[.)]\s*/, '').trim())
                .filter(Boolean)
              set([...names.filter(Boolean), ...added])
              setPaste('')
              setPasteOpen(false)
            }}
            className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-paper"
          >
            <Check className="size-4" aria-hidden="true" /> add {Math.min(def.max - names.filter(Boolean).length, paste.split(/\r?\n|,/).filter((s) => s.trim()).length) || ''} names
          </button>
        </div>
      )}
    </div>
  )
}

export function StepPanel(props: Props) {
  const { template, draft, step, errors, activeField, onStep, onField, onFocusField, onPhoto, onPalette, onMusic, onList } = props
  const music = useTrackPreview()
  const errorFor = (key: string) => errors.find((e) => e.key === key)?.message

  return (
    <div>
      {step === 'details' && (
        <div className="flex flex-col gap-5">
          <h2 className="font-serif text-2xl">the details</h2>
          {template.fields.map((def) => (
            <Field
              key={def.key}
              def={def}
              value={draft.fields[def.key]}
              error={errorFor(def.key)}
              active={activeField === def.key}
              venue={draft.fields.venue}
              onChange={(v) => onField(def.key, v)}
              onFocus={(f) => onFocusField(f ? def.key : null)}
            />
          ))}
        </div>
      )}

      {step === 'photos' && (
        <div>
          <h2 className="font-serif text-2xl">photos</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">Up to {template.frames.length}. The main photo is needed; the rest are optional.</p>
          <PhotoEditor frames={template.frames} photos={draft.photos} onChange={onPhoto} errorKeys={errors.map((e) => e.key)} />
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

      {step === 'extras' && (
        <div>
          <h2 className="font-serif text-2xl">the eighteens</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">Up to 18 names each. Use the arrows to reorder.</p>
          <ListEditor template={template} draft={draft} onList={onList} />
        </div>
      )}

      <NextStep step={step} onStep={onStep} />
    </div>
  )
}
