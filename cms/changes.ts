import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionConfig, GlobalAfterChangeHook, PayloadRequest } from 'payload'
import { nobody, staff } from './access'

// The log of who changed what. Written by the system in the same step as the change itself; nobody
// can add, edit or remove a line, not even the owner.

export const Changes: CollectionConfig = {
  slug: 'changes',
  labels: { singular: 'change', plural: 'change log' },
  admin: {
    group: 'people',
    useAsTitle: 'where',
    defaultColumns: ['createdAt', 'details', 'where', 'who', 'what'],
    description: 'Who changed what, and when. This list writes itself and can’t be edited.',
    hideAPIURL: true,
  },
  defaultSort: '-createdAt',
  access: { read: staff, create: nobody, update: nobody, delete: nobody },
  fields: [
    { name: 'who', label: 'who', type: 'text', required: true, index: true },
    { name: 'what', label: 'what', type: 'text', required: true },
    { name: 'where', label: 'where', type: 'text', required: true, index: true },
    { name: 'details', label: 'details', type: 'textarea' },
  ],
}

const quiet = new Set(['id', 'updatedAt', 'createdAt', 'globalType', '_status', 'sessions', 'loginAttempts', 'lockUntil', 'collection', 'resetPasswordToken', 'resetPasswordExpiration', 'hash', 'salt', '_verified', 'password', 'token', 'details', 'prices', 'expiresAt'])

type Doc = Record<string, unknown>
const isDoc = (v: unknown): v is Doc => !!v && typeof v === 'object' && !Array.isArray(v)

function short(v: unknown): string {
  if (v === null || v === undefined || v === '') return 'empty'
  if (v === true) return 'yes'
  if (v === false) return 'no'
  if (Array.isArray(v)) return v.length ? v.map(short).join(', ') : 'empty'
  if (isDoc(v)) return 'id' in v && ('email' in v || 'filename' in v) ? String(v.name ?? v.filename ?? v.id) : Object.entries(v).filter(([k, x]) => k !== 'id' && x).map(([, x]) => short(x)).join(' · ')
  return String(v)
}
const cut = (s: string) => (s.length > 120 ? `${s.slice(0, 117)}…` : s)
const words = (key: string) => key.replace(/([A-Z])/g, ' $1').toLowerCase()

/** "complete: 499 → 549", one line per changed field. */
export function differences(before: Doc, after: Doc, path = ''): string[] {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter((k) => !quiet.has(k))
    .flatMap((k) => {
      const [a, b] = [before[k], after[k]]
      const name = path + words(k)
      if (isDoc(a) && isDoc(b) && !('id' in a)) return differences(a, b, `${name} › `)
      return short(a) === short(b) ? [] : [`${name}: ${cut(short(a))} → ${cut(short(b))}`]
    })
}

async function write(req: PayloadRequest, what: string, where: string, lines: string[]) {
  const user = req.user as unknown as { name?: string; email?: string } | null
  await req.payload.create({
    collection: 'changes',
    data: { who: user?.name || user?.email || String(req.context.who ?? 'the system'), what, where, details: lines.join('\n') },
    overrideAccess: true,
    req, // same transaction: no change without its line, no line without its change
  })
}

const title = (label: string, doc: Doc) => `${label} · ${String(doc.name ?? doc.code ?? doc.alt ?? doc.email ?? doc.id)}`

export const logChange = (label: string): CollectionAfterChangeHook => async ({ doc, previousDoc, operation, req }) => {
  if (req.context.quiet) return doc
  const lines = operation === 'create' ? [] : differences(previousDoc ?? {}, doc)
  if (req.context.newPassword) lines.push('password: changed')
  if (req.context.newPhone) lines.push('two-step login: must be set up again')
  if (operation === 'create' || lines.length) await write(req, operation === 'create' ? 'added' : 'changed', title(label, doc), lines)
  return doc
}
export const logDelete = (label: string): CollectionAfterDeleteHook => async ({ doc, req }) => {
  await write(req, 'removed', title(label, doc), [])
  return doc
}
export const logGlobal = (label: string): GlobalAfterChangeHook => async ({ doc, previousDoc, req }) => {
  if (req.context.quiet) return doc
  const lines = differences(previousDoc ?? {}, doc)
  if (lines.length) await write(req, 'changed', label, lines)
  return doc
}
