import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import path from 'node:path'
import { Readable } from 'node:stream'
import { createLocalReq, type Payload, type PayloadRequest } from 'payload'
import type { File as FinishedFile, Photo } from './types'

// Opens a stored file wherever it is kept: in Cloudflare R2, or in a folder on this machine. Who may
// have it is decided by whoever calls this.

type Kept = Pick<FinishedFile | Photo, 'filename' | 'mimeType'>

/** "bytes=100-" → [100, last]; `null`: the whole file. */
export function rangeOf(header: string | null, size: number): [number, number] | null | 'wrong' {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header ?? '')
  if (!m || (!m[1] && !m[2])) return null
  const from = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]))
  const to = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1
  return from >= size || from > to ? 'wrong' : [from, to]
}

export async function openFile(req: PayloadRequest, collection: 'files' | 'photos', doc: Kept, more: Record<string, string> = {}): Promise<Response> {
  const filename = doc.filename!
  const { upload } = req.payload.collections[collection].config
  const extra = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff', ...more }
  for (const handler of upload.handlers ?? []) {
    const res = await handler(req, { doc: doc as never, headers: new Headers(), params: { collection, filename } })
    if (!(res instanceof Response)) continue
    const headers = new Headers(res.headers)
    Object.entries(extra).forEach(([k, v]) => headers.set(k, v))
    return new Response(res.body, { status: res.status, headers })
  }
  const file = path.resolve(upload.staticDir!, path.basename(filename))
  const { size } = await stat(file)
  const range = rangeOf(req.headers.get('range'), size)
  if (range === 'wrong') return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
  const [start, end] = range ?? [0, size - 1]
  return new Response(Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream, {
    status: range ? 206 : 200,
    headers: { 'Content-Type': doc.mimeType ?? 'application/octet-stream', 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes', ...(range && { 'Content-Range': `bytes ${start}-${end}/${size}` }), ...extra },
  })
}

/** A customer's photo as text inside the page, so the file maker needs no address to fetch it from. */
export async function photoAsData(payload: Payload, filename: string) {
  const { docs } = await payload.find({ collection: 'photos', where: { filename: { equals: filename } }, limit: 1, depth: 0, pagination: false, overrideAccess: true })
  const missing = 'One of the customer’s photos is missing. Ask them for it, or tell the owner.' // the partner reads this
  if (!docs[0]) throw new Error(missing)
  const req = await createLocalReq({}, payload)
  req.headers = new Headers()
  const res = await openFile(req, 'photos', docs[0]).catch(() => null)
  if (!res?.ok) throw new Error(missing)
  return `data:image/jpeg;base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`
}
