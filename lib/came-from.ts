// Which ad or invitation brought this visitor (FR-58): a few words from the link they tapped, kept on
// their phone for 30 days and sent along with an order. Nothing else about them is remembered.

const key = 'starlit:from'
const days = 30

/** "?utm_source=facebook&utm_campaign=debut" → "ad: facebook · debut"; "?ref=bea-debut-2027" → "invitation: bea-debut-2027". */
export function readFrom(search: string): string | null {
  const q = new URLSearchParams(search)
  const word = (k: string) => (q.get(k) ?? '').replace(/[^\w .,&+-]/g, '').trim().slice(0, 40)
  const ad = ['utm_source', 'utm_campaign', 'utm_content'].map(word).filter(Boolean)
  if (ad.length) return `ad: ${ad.join(' · ')}`
  if (word('ref')) return `invitation: ${word('ref')}`
  if (q.has('fbclid')) return 'a Facebook or Instagram link'
  if (q.has('ttclid')) return 'a TikTok link'
  return null
}

export function noteFrom(search: string, now = Date.now()) {
  const from = readFrom(search)
  if (!from) return
  try {
    localStorage.setItem(key, JSON.stringify({ from, at: now }))
  } catch {}
}

export function cameFrom(now = Date.now()): string {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as { from?: string; at?: number } | null
    return saved?.from && saved.at && now - saved.at < days * 864e5 ? saved.from : ''
  } catch {
    return ''
  }
}
