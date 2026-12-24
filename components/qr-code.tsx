import { qrMatrix } from '@/lib/qr'

export const siteLink = 'https://starlitinvites.com'

const paths = new Map<string, { d: string; n: number }>()

function qrPath(value: string) {
  let hit = paths.get(value)
  if (!hit) {
    const m = qrMatrix(value)
    let d = ''
    m.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (!row[x]) continue
        let w = 1
        while (row[x + w]) w++
        d += `M${x} ${y}h${w}v1h-${w}z`
        x += w
      }
    })
    hit = { d, n: m.length }
    paths.set(value, hit)
  }
  return hit
}

/** A real QR code, drawn in the current colour. Give it light space around it. Without a link it opens our site. */
export function QrCode({ value = siteLink }: { value?: string }) {
  const { d, n } = qrPath(value)
  return (
    <svg viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" className="size-full" aria-hidden="true">
      <path d={d} fill="currentColor" />
    </svg>
  )
}
