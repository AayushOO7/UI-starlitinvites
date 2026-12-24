import { dateLabel, type Draft, type EditorStep, type Template, timeLabel } from '@/lib/templates'

// Every design starts with our sample words, so the preview looks alive. None of them may reach a real
// invitation by accident: before checkout the host changes, removes or knowingly keeps each one.

export type SampleLeft = { key: string; step: EditorStep; field: string; label: string; value: string; removable: boolean }

export function sampleLeft(t: Template, d: Draft): SampleLeft[] {
  const s = t.sample.fields
  const f = d.fields
  const same = (k: keyof typeof s) => Boolean((f[k] ?? '').trim()) && (f[k] ?? '').trim() === (s[k] ?? '').trim()
  const found: SampleLeft[] = []
  const add = (key: string, label: string, value: string, removable: boolean, field = key, step: EditorStep = 'details') => found.push({ key, step, field, label, value, removable })
  const wedding = t.occasion === 'wedding'

  if (same('name')) add('name', wedding ? 'names' : 'name', f.name, false)
  // only a birthday line says something about this one person ("is turning seven!")
  if (t.occasion === 'birthday' && same('line')) add('line', 'line under the name', f.line, false)
  if (same('hosts') || same('hosts2')) add('hosts', t.occasion === 'parties' ? 'who’s hosting' : 'parents', [same('hosts') && f.hosts, same('hosts2') && f.hosts2].filter(Boolean).join(' · '), true)
  if (f.date && [s.date, d.started.date].includes(f.date)) add('date', 'date', caps(dateLabel(f.date)), false)
  if (same('time')) add('time', 'start time', timeLabel(f.time), false)
  if (same('endTime')) add('endTime', 'end time', timeLabel(f.endTime), true)
  if (same('venue')) add('venue', 'venue', f.venue, false)
  if (d.secondOn && (same('secondVenue') || same('secondTime'))) add('second', f.secondName, [timeLabel(f.secondTime), f.secondVenue].filter(Boolean).join(' · '), true, same('secondVenue') ? 'secondVenue' : 'secondTime')
  if (same('message')) add('message', 'message', `“${f.message}”`, true)
  if (f.rsvpBy && [s.rsvpBy, d.started.rsvpBy].includes(f.rsvpBy)) add('rsvpBy', 'RSVP deadline', caps(dateLabel(f.rsvpBy)), false)
  if (same('dressCode')) add('dressCode', 'dress code', f.dressCode, true)
  const colours = (list: Draft['dressColors']) => list.map((c) => c.label).join(', ')
  if (d.dressColors.length && colours(d.dressColors) === colours(t.sample.dressColors)) add('dressColors', 'dress code colours', colours(d.dressColors), true)
  if (d.listsOn)
    for (const l of t.lists) {
      const item = d.lists[l.key]
      if (!item?.on) continue
      const ours = ourNames(t, d, l.key)
      if (ours.length) add(`list:${l.key}`, item.label || l.label, ours.slice(0, 2).join(', ') + (ours.length > 2 ? ` and ${ours.length - 2} more` : ''), true, 'lists', 'extras')
    }
  return found.filter((x) => !d.kept.includes(x.key))
}

const caps = (v: string) => v.replace(/\b[a-z]/g, (c) => c.toUpperCase())
const ourNames = (t: Template, d: Draft, key: string) => d.lists[key].names.filter((n) => n.trim() && (t.sample.lists[key] ?? []).includes(n))

export const keepSample = (d: Draft, key: string): Draft => ({ ...d, kept: [...new Set([...d.kept, key])] })

/** Take our words off the invitation. Whatever the host typed themselves stays. */
export function removeSample(t: Template, d: Draft, key: string): Draft {
  if (key.startsWith('list:')) {
    const k = key.slice(5)
    const ours = ourNames(t, d, k)
    return { ...d, lists: { ...d.lists, [k]: { ...d.lists[k], names: d.lists[k].names.filter((n) => !ours.includes(n)) } } }
  }
  if (key === 'second') return { ...d, secondOn: false }
  if (key === 'dressColors') return { ...d, dressColors: [] }
  if (key === 'hosts') {
    const keep = (k: 'hosts' | 'hosts2') => (d.fields[k] === t.sample.fields[k] ? '' : d.fields[k])
    return { ...d, fields: { ...d.fields, hosts: keep('hosts'), hosts2: keep('hosts2') } }
  }
  return { ...d, fields: { ...d.fields, [key]: '' } }
}
