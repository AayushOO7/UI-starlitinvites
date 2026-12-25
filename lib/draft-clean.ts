import { normalizeDraft, type Draft, type DraftPhoto, type Template } from '@/lib/templates'

// A draft that arrives at our server can hold anything: this keeps only what the editor could have
// made, at the lengths the editor allows.

const photoUrl = /^\/api\/photos\/file\/[a-z0-9]{26}\.jpg$/
/** A customer's photo on our server (its name is the key to it). */
export const isPhotoUrl = (src: string) => photoUrl.test(src)
export const photoName = (src: string) => src.slice(src.lastIndexOf('/') + 1)

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
const num = (v: unknown, min: number, max: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : or)

export function cleanDraft(t: Template, raw: unknown): Draft | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  let d: Draft
  try {
    d = normalizeDraft(t, raw as Partial<Draft>)
  } catch {
    return null
  }
  const fields = Object.fromEntries(t.fields.map((f) => [f.key, text(d.fields[f.key], f.max ?? 300)]))
  const photos: Draft['photos'] = {}
  for (const f of t.frames) {
    const p = d.photos[f.id]
    if (p?.src && isPhotoUrl(p.src)) photos[f.id] = { src: p.src, zoom: num(p.zoom, 1, 3, 1), x: num(p.x, -50, 50, 0), y: num(p.y, -50, 50, 0) } as DraftPhoto
    else photos[f.id] = p === null ? null : t.art[f.id] ? { src: '', art: t.art[f.id], zoom: 1, x: 0, y: 0 } : null
  }
  return {
    template: t.slug,
    fields: { ...d.fields, ...fields } as Draft['fields'],
    palette: t.palettes.some((p) => p.id === d.palette) ? d.palette : t.sample.palette,
    music: t.tracks.some((m) => m.id === d.music) ? d.music : null,
    listsOn: d.listsOn === true,
    lists: Object.fromEntries(
      t.lists.map((l) => {
        const v = d.lists[l.key]
        return [l.key, { on: v.on === true, label: text(v.label, 24), hint: text(v.hint, 60), names: (Array.isArray(v.names) ? v.names : []).slice(0, l.max).map((n) => text(n, 60)) }]
      }),
    ),
    dressColors: d.dressColors.filter((c) => c && /^#[0-9a-f]{6}$/i.test(String(c.color))).slice(0, 6).map((c) => ({ color: c.color, label: text(c.label, 24) })),
    photos,
    secondOn: d.secondOn,
    schedule: d.schedule,
    notes: d.notes,
    adultsOnly: d.adultsOnly,
    kept: d.kept.slice(0, 40).map((k) => text(k, 60)),
    started: { date: text(d.started.date, 10), rsvpBy: text(d.started.rsvpBy, 10) },
    updatedAt: num(d.updatedAt, 0, 9e15, 0),
  }
}

const sorted = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, sorted(x)])) : v

/** Do two drafts say and show the same? (When it was saved, and which sample words were kept, doesn't count.) */
export function sameDraft(a: Draft, b: Draft) {
  const words = ({ updatedAt: _u, started: _s, kept: _k, ...d }: Draft) => JSON.stringify(sorted(d))
  return words(a) === words(b)
}

/** The draft of an order whose photos were deleted after 30 days: the design's own artwork takes their place. */
export const withoutPhotos = (t: Template, d: Draft): Draft => ({
  ...d,
  photos: Object.fromEntries(Object.entries(d.photos).map(([k, p]) => [k, p?.src ? (t.art[k] ? { src: '', art: t.art[k], zoom: 1, x: 0, y: 0 } : null) : p])) as Draft['photos'],
})
