import type { Order, RealOrder, SlugState } from '@/lib/orders'
import { draftKey, type Draft } from '@/lib/templates'

// The browser's side of /api/shop (cms/shop-api.ts).

export type Answer<T> = { ok: true; data: T } | { ok: false; status: number; message: string; more: Record<string, unknown> }

export async function ask<T>(path: string, body?: unknown, init: RequestInit = {}): Promise<Answer<T>> {
  try {
    const res = await fetch(`/api/shop/${path}`, { cache: 'no-store', ...(body !== undefined && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), ...init })
    const data = (await res.json().catch(() => ({}))) as T & { message?: string }
    if (res.ok) return { ok: true, data }
    return { ok: false, status: res.status, message: data.message ?? 'Something went wrong. Please try again.', more: data as Record<string, unknown> }
  } catch {
    return { ok: false, status: 0, message: 'No connection. Check your internet, then try again.', more: {} }
  }
}

const sent = new Map<string, string>()

/** Sends one photo from this phone (a data URL) and gives back its private address. */
export async function sendPhoto(src: string): Promise<string> {
  if (!src.startsWith('data:')) return src
  const known = sent.get(src)
  if (known) return known
  const blob = await (await fetch(src)).blob()
  const res = await ask<{ src: string }>('photos', undefined, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob })
  if (!res.ok) throw new Error(res.message)
  sent.set(src, res.data.src)
  return res.data.src
}

/** The draft as the server keeps it: its photos sent ahead, two at a time so a slow phone keeps up. */
export async function sendPhotos(draft: Draft): Promise<Draft> {
  const photos = { ...draft.photos }
  const todo = Object.entries(photos).filter(([, p]) => p?.src)
  const work = async () => {
    for (let next = todo.shift(); next; next = todo.shift()) photos[next[0]] = { ...next[1]!, src: await sendPhoto(next[1]!.src) }
  }
  await Promise.all([work(), work()])
  return { ...draft, photos }
}

export const askLink = async (slug: string, mine: string | null): Promise<SlugState> => {
  const res = await ask<{ state: SlugState }>(`links?${new URLSearchParams({ slug, ...(mine && { mine }) })}`)
  return res.ok ? res.data.state : { kind: 'invalid', reason: res.message }
}

export const askOrder = (link: string) => ask<{ order: Order }>(`orders/${link}`)

/** The private link of the order this device made with a design, so going back and forth keeps one order. */
const mineKey = (design: string) => `starlit:mine:${design}`
export function myOrder(design: string): string | null {
  try {
    return localStorage.getItem(mineKey(design))
  } catch {
    return null
  }
}
export function rememberOrder(design: string, o: Pick<Order, 'id' | 'token'>) {
  try {
    localStorage.setItem(mineKey(design), `${o.id}-${o.token}`)
  } catch {}
}

/** An order opened on another phone brings its design along, so “edit my design” shows it there too. */
export function bringDraft({ order, draft }: RealOrder) {
  try {
    const key = draftKey(order.template)
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(draft))
  } catch {}
}
