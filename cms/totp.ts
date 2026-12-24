import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

// The 6-digit codes of Google Authenticator and friends (RFC 6238: SHA-1, 30 seconds, 6 digits).

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function newSecret() {
  return Array.from(randomBytes(32), (b) => alphabet[b & 31]).join('')
}

function decode(secret: string) {
  let bits = 0
  let value = 0
  const out: number[] = []
  for (const c of secret.toUpperCase().replace(/[^A-Z2-7]/g, '')) {
    value = ((value << 5) | alphabet.indexOf(c)) & 0xffff
    bits += 5
    if (bits >= 8) {
      bits -= 8
      out.push((value >> bits) & 0xff)
    }
  }
  return Buffer.from(out)
}

export const stepAt = (now: number) => Math.floor(now / 30_000)

export function codeFor(secret: string, step: number) {
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(step))
  const mac = createHmac('sha1', decode(secret)).update(counter).digest()
  const at = mac[mac.length - 1] & 15
  return String((mac.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, '0')
}

/** The time step a code belongs to (this one, or one either side for a clock that's a bit off), or null. */
export function matchCode(secret: string, code: string, now: number = Date.now()) {
  const typed = code.replace(/\s/g, '')
  if (!/^\d{6}$/.test(typed)) return null
  for (const step of [stepAt(now), stepAt(now) - 1, stepAt(now) + 1]) {
    if (timingSafeEqual(Buffer.from(codeFor(secret, step)), Buffer.from(typed))) return step
  }
  return null
}

/** What the QR code says to the authenticator app. */
export const setupLink = (secret: string, account: string) =>
  `otpauth://totp/${encodeURIComponent('Starlit Invites')}:${encodeURIComponent(account)}?secret=${secret}&issuer=${encodeURIComponent('Starlit Invites')}`
