// A small QR code maker (byte mode, error correction M, up to 213 letters: plenty for a link).
// No package needed. M survives about 15% damage: a fold or a smudge on a printed invitation.

/** Per version 1–10: error-correction bytes per block, then [blocks, data bytes] groups. */
const VERSIONS: [number, [number, number][]][] = [
  [10, [[1, 16]]],
  [16, [[1, 28]]],
  [26, [[1, 44]]],
  [18, [[2, 32]]],
  [24, [[2, 43]]],
  [16, [[4, 27]]],
  [18, [[4, 31]]],
  [22, [[2, 38], [2, 39]]],
  [22, [[3, 36], [2, 37]]],
  [26, [[4, 43], [1, 44]]],
]
const ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]]

// GF(256) tables for Reed–Solomon
const EXP: number[] = []
const LOG: number[] = []
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x
  LOG[x] = i
  x = x & 128 ? (x << 1) ^ 0x11d : x << 1
}
const mul = (a: number, b: number) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0)

function errorBytes(data: number[], n: number) {
  let gen = [1]
  for (let i = 0; i < n; i++) {
    const next = new Array(gen.length + 1).fill(0)
    gen.forEach((g, k) => {
      next[k] ^= g
      next[k + 1] ^= mul(g, EXP[i])
    })
    gen = next
  }
  const rest = [...data, ...new Array(n).fill(0)]
  for (let i = 0; i < data.length; i++) {
    const f = rest[i]
    if (f) gen.forEach((g, k) => (rest[i + k] ^= mul(g, f)))
  }
  return rest.slice(data.length)
}

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
]

/** Remainder bits that protect the format and version numbers. */
function protect(value: number, bits: number, poly: number) {
  let v = value << bits
  for (let i = 31; i >= bits; i--) if ((v >>> i) & 1) v ^= poly << (i - bits)
  return (value << bits) | v
}

/** How hard a pattern is to scan (the standard's four rules); the lowest wins. */
function penalty(m: boolean[][]) {
  const n = m.length
  let score = 0
  let dark = 0
  const lines = [m, m.map((_, x) => m.map((row) => row[x]))]
  for (const dir of lines) {
    for (const row of dir) {
      let run = 1
      for (let i = 1; i <= n; i++) {
        if (i < n && row[i] === row[i - 1]) run++
        else {
          if (run >= 5) score += run - 2
          run = 1
        }
      }
      const s = row.map((v) => (v ? 1 : 0)).join('')
      for (let i = 0; i + 11 <= n; i++) {
        const w = s.slice(i, i + 11)
        if (w === '10111010000' || w === '00001011101') score += 40
      }
    }
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (m[y][x]) dark++
      if (y && x && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) score += 3
    }
  return score + Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10
}

/** The QR code of a text as rows of dark (true) and light squares, without the quiet border. */
export function qrMatrix(text: string): boolean[][] {
  const bytes = [...new TextEncoder().encode(text)]
  const v = VERSIONS.findIndex(([, groups], i) => {
    const room = groups.reduce((n, [b, d]) => n + b * d, 0)
    return bytes.length + (i >= 9 ? 3 : 2) <= room
  })
  if (v < 0) throw new Error('Too long for a QR code')
  const [ecSize, groups] = VERSIONS[v]
  const room = groups.reduce((n, [b, d]) => n + b * d, 0)

  // the message: "bytes" marker, length, text, then padding
  let bits = '0100' + bytes.length.toString(2).padStart(v >= 9 ? 16 : 8, '0') + bytes.map((b) => b.toString(2).padStart(8, '0')).join('')
  bits += '0'.repeat(Math.min(4, room * 8 - bits.length))
  bits += '0'.repeat((8 - (bits.length % 8)) % 8)
  const data = (bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2))
  for (let i = 0; data.length < room; i++) data.push(i % 2 ? 17 : 236)

  // split in blocks, add error correction, weave them together
  const blocks: number[][] = []
  let at = 0
  for (const [count, size] of groups) for (let i = 0; i < count; i++) blocks.push(data.slice(at, (at += size)))
  const ec = blocks.map((b) => errorBytes(b, ecSize))
  const woven: number[] = []
  for (let i = 0; i < Math.max(...blocks.map((b) => b.length)); i++) for (const b of blocks) if (i < b.length) woven.push(b[i])
  for (let i = 0; i < ecSize; i++) for (const b of ec) woven.push(b[i])
  const stream = woven.map((b) => b.toString(2).padStart(8, '0')).join('')

  // the fixed parts: corners, timing lines, alignment squares, version number
  const n = 21 + v * 4
  const m: boolean[][] = Array.from({ length: n }, () => new Array(n).fill(false))
  const fixed: boolean[][] = Array.from({ length: n }, () => new Array(n).fill(false))
  const put = (x: number, y: number, on: boolean) => {
    if (x < 0 || y < 0 || x >= n || y >= n) return
    m[y][x] = on
    fixed[y][x] = true
  }
  for (let i = 0; i < n; i++) {
    put(i, 6, i % 2 === 0)
    put(6, i, i % 2 === 0)
  }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]])
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const ring = Math.max(Math.abs(dx), Math.abs(dy))
        put(cx + dx, cy + dy, ring !== 2 && ring !== 4)
      }
  const spots = ALIGN[v]
  for (const cy of spots)
    for (const cx of spots) {
      if ((cx === 6 && cy === 6) || (cx === 6 && cy === n - 7) || (cx === n - 7 && cy === 6)) continue
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) put(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
    }
  if (v >= 6) {
    const info = protect(v + 1, 12, 0x1f25)
    for (let i = 0; i < 18; i++) {
      const on = ((info >>> i) & 1) === 1
      put(n - 11 + (i % 3), Math.floor(i / 3), on)
      put(Math.floor(i / 3), n - 11 + (i % 3), on)
    }
  }
  const format = (mask: number, grid: boolean[][]) => {
    const info = protect(mask, 10, 0x537) ^ 0x5412 // level M is 00
    for (let i = 0; i < 15; i++) {
      const on = ((info >>> i) & 1) === 1
      const [x1, y1] = i < 6 ? [8, i] : i === 6 ? [8, 7] : i === 7 ? [8, 8] : i === 8 ? [7, 8] : [14 - i, 8]
      const [x2, y2] = i < 8 ? [n - 1 - i, 8] : [8, n - 15 + i]
      for (const [x, y] of [[x1, y1], [x2, y2]]) {
        grid[y][x] = on
        fixed[y][x] = true
      }
    }
    grid[n - 8][8] = true
    fixed[n - 8][8] = true
  }
  format(0, m)

  // the message, in columns of two, up and down from the bottom right
  let k = 0
  for (let right = n - 1; right > 0; right -= 2) {
    if (right === 6) right = 5
    const up = ((right + 1) & 2) === 0
    for (let i = 0; i < n; i++)
      for (const x of [right, right - 1]) {
        const y = up ? n - 1 - i : i
        if (!fixed[y][x]) m[y][x] = stream[k++] === '1'
      }
  }

  let best: boolean[][] | null = null
  let low = Infinity
  MASKS.forEach((mask, i) => {
    const grid = m.map((row, y) => row.map((on, x) => (fixed[y][x] ? on : on !== mask(x, y))))
    format(i, grid)
    const p = penalty(grid)
    if (p < low) [best, low] = [grid, p]
  })
  return best!
}
