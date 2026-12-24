import { describe, expect, it } from 'vitest'
import { codeFor, matchCode, newSecret, setupLink, stepAt } from '@/cms/totp'

// the published test secret of RFC 6238, "12345678901234567890"
const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'

describe('6-digit codes', () => {
  it.each([[59, '287082'], [1111111109, '081804'], [1111111111, '050471'], [1234567890, '005924'], [2000000000, '279037'], [20000000000, '353130']])('match the standard at %i s', (seconds, code) => {
    expect(codeFor(secret, stepAt(seconds * 1000))).toBe(code)
  })

  it('forgive a clock that is 30 seconds off, not more', () => {
    const now = 1_800_000_000_000
    const at = (off: number) => matchCode(secret, codeFor(secret, stepAt(now) + off), now)
    expect([at(-1), at(0), at(1)]).toEqual([stepAt(now) - 1, stepAt(now), stepAt(now) + 1])
    expect([at(-2), at(2)]).toEqual([null, null])
  })

  it('anything that is not 6 digits is wrong', () => {
    for (const x of ['', '12345', '1234567', 'abcdef', '１２３４５６', '-12345']) expect(matchCode(secret, x)).toBeNull()
  })

  it('every person gets their own long secret', () => {
    const many = new Set(Array.from({ length: 200 }, newSecret))
    expect(many.size).toBe(200)
    for (const s of many) expect(s).toMatch(/^[A-Z2-7]{32}$/)
  })

  it('the QR code names us, and survives odd characters in an address', () => {
    expect(setupLink('ABC', 'a+b@test.invalid')).toBe('otpauth://totp/Starlit%20Invites:a%2Bb%40test.invalid?secret=ABC&issuer=Starlit%20Invites')
  })
})
