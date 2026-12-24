import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { qrMatrix } from '@/lib/qr'

const link = 'https://starlitinvites.com/bea-debut-2027'
const finder = ['1111111', '1000001', '1011101', '1011101', '1011101', '1000001', '1111111']
const corner = (m: boolean[][], y: number, x: number) => finder.map((_, i) => m[y + i].slice(x, x + 7).map(Number).join(''))

describe('the QR code on every image, reel and print', () => {
  it('is square, a real QR size, and has its three corner eyes', () => {
    for (const text of ['a', link, `https://starlitinvites.com/${'x'.repeat(40)}`, 'z'.repeat(213)]) {
      const m = qrMatrix(text)
      expect((m.length - 17) % 4).toBe(0)
      expect(m.every((row) => row.length === m.length)).toBe(true)
      for (const [y, x] of [[0, 0], [0, m.length - 7], [m.length - 7, 0]]) expect(corner(m, y, x)).toEqual(finder)
    }
  })

  it('stays small enough to scan from a 5×7 print, even with the longest link', () => {
    expect(qrMatrix(`https://starlitinvites.com/${'x'.repeat(40)}`).length).toBeLessThanOrEqual(37)
  })

  // This exact drawing was read back by two separate QR readers (2026-12-24). If it changes, scan it again.
  it('draws the same code that was scanned', () => {
    const drawn = qrMatrix(link).map((r) => r.map(Number).join('')).join('\n')
    expect(createHash('sha256').update(drawn).digest('hex').slice(0, 16)).toBe('d3505ce973088409')
  })

  it('refuses a link that is too long instead of drawing a broken code', () => {
    expect(() => qrMatrix('z'.repeat(214))).toThrow()
  })
})
