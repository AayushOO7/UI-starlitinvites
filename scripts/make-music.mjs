// Makes files/public/waltz.mp3: a 24-second music-box waltz, our own tune, so there are no rights to
// buy. Replace the file when the founder picks a real track. Needs ffmpeg on this machine.
//   node scripts/make-music.mjs
import { execFileSync } from 'node:child_process'
import { rmSync, writeFileSync } from 'node:fs'

const RATE = 44100
const SECONDS = 24
const BEAT = 24 / 45 // 15 bars of three, ending exactly with the reel
const left = new Float64Array(RATE * SECONDS)
const right = new Float64Array(RATE * SECONDS)

/** One struck note: bright start, long soft tail. `pan` 0 = left, 1 = right. */
function strike(midi, beat, { level = 0.2, tail = 1.6, pan = 0.5, bright = 1 } = {}) {
  const hz = 440 * 2 ** ((midi - 69) / 12)
  const start = Math.round(beat * BEAT * RATE)
  const parts = [[1, 1, tail], [2, 0.32 * bright, tail * 0.6], [3.01, 0.14 * bright, tail * 0.35], [5.4, 0.07 * bright, 0.09]]
  for (let i = 0; i < tail * 3.2 * RATE && start + i < left.length; i++) {
    const t = i / RATE
    let v = 0
    for (const [mult, amp, fade] of parts) v += amp * Math.exp(-t / fade) * Math.sin(2 * Math.PI * hz * mult * t)
    v *= level * Math.min(1, t / 0.004)
    left[start + i] += v * Math.cos((pan * Math.PI) / 2)
    right[start + i] += v * Math.sin((pan * Math.PI) / 2)
  }
}

// chords per bar (G major): bass, then two soft chords, the waltz step
const bars = [[43, 59, 62], [40, 59, 64], [48, 60, 64], [50, 60, 66], [43, 59, 62], [47, 62, 66], [48, 60, 64], [50, 60, 66], [40, 59, 64], [45, 60, 64], [50, 57, 66], [43, 59, 62], [48, 60, 67], [50, 60, 66], [43, 59, 62]]
bars.forEach(([bass, a, b], bar) => {
  strike(bass, bar * 3, { level: 0.2, tail: 1.3, pan: 0.45, bright: 0.4 })
  if (bar === bars.length - 1) return
  for (const beat of [1, 2]) for (const n of [a, b]) strike(n, bar * 3 + beat, { level: 0.055, tail: 0.7, pan: n === a ? 0.3 : 0.7, bright: 0.4 })
})
// the tune: [note, beat, extra level]
const tune = [
  [74, 0], [79, 1], [83, 2], [86, 3], [83, 5], [84, 6], [88, 7], [86, 8], [81, 9], [79, 11],
  [83, 12], [86, 13], [91, 14], [90, 15], [86, 17], [88, 18], [84, 19], [81, 20], [86, 21], [84, 22], [81, 23],
  [83, 24], [88, 25], [91, 26], [88, 27], [84, 28], [81, 29], [78, 30], [81, 31], [84, 32], [83, 33], [79, 35],
  [88, 36], [91, 37], [96, 38], [93, 39], [90, 40], [86, 41], [91, 42],
]
tune.forEach(([n, beat], i) => strike(n, beat, { level: 0.17, tail: 1.5, pan: i % 2 ? 0.62 : 0.4 }))
for (const [i, n] of [79, 83, 86].entries()) strike(n, 42 + i * 0.12, { level: 0.09, tail: 2.2 })

// a little room around it, then soft edges and a safe volume
for (const [delay, gain] of [[0.031, 0.22], [0.047, 0.18], [0.083, 0.14], [0.131, 0.1], [0.211, 0.07]]) {
  const d = Math.round(delay * RATE)
  for (let i = d; i < left.length; i++) {
    const [l, r] = [left[i - d], right[i - d]]
    left[i] += r * gain
    right[i] += l * gain
  }
}
let peak = 0
for (let i = 0; i < left.length; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
const pcm = Buffer.alloc(left.length * 4)
for (let i = 0; i < left.length; i++) {
  const t = i / RATE
  const g = (0.8 / peak) * Math.min(1, t / 0.05) * Math.min(1, (SECONDS - t) / 1.4)
  pcm.writeInt16LE(Math.round(left[i] * g * 32767), i * 4)
  pcm.writeInt16LE(Math.round(right[i] * g * 32767), i * 4 + 2)
}
writeFileSync('files/public/waltz.pcm', pcm)
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', String(RATE), '-ac', '2', '-i', 'files/public/waltz.pcm', '-b:a', '160k', 'files/public/waltz.mp3'])
rmSync('files/public/waltz.pcm')
console.log('✓ files/public/waltz.mp3')
