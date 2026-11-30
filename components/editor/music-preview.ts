'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

// 10-second listens for the editor's music step (FR-12). Until the curated tracks exist, each
// track is a short synthesized snippet with its own character, made with the Web Audio API
// (no files, no packages). Swap `play()` for an <audio> element when real tracks arrive.

type Voice = { wave: OscillatorType; attack: number; release: number; level: number; harmonics?: [number, number][] }
type Pattern = { bpm: number; voice: Voice; melody: [number, number][]; bass?: [number, number][] }

const patterns: Record<string, Pattern> = {
  waltz: {
    bpm: 112,
    voice: { wave: 'sine', attack: 0.01, release: 1.2, level: 0.5, harmonics: [[2, 0.25], [3, 0.08]] },
    melody: [[79, 1], [83, 1], [86, 1], [84, 2], [83, 1], [81, 1], [79, 1], [78, 1], [79, 3], [76, 1], [79, 1], [83, 1], [81, 3]],
    bass: [[55, 3], [52, 3], [50, 3], [55, 3], [48, 3]],
  },
  strings: {
    bpm: 60,
    voice: { wave: 'triangle', attack: 0.5, release: 1.4, level: 0.28, harmonics: [[2, 0.2], [0.5, 0.3]] },
    melody: [[72, 2], [74, 1], [76, 3], [79, 2], [77, 1], [76, 2], [74, 2]],
    bass: [[48, 4], [53, 4], [55, 4]],
  },
  kundiman: {
    bpm: 72,
    voice: { wave: 'sine', attack: 0.005, release: 1.6, level: 0.42, harmonics: [[2, 0.35], [3, 0.12], [4, 0.06]] },
    melody: [[69, 1], [72, 1], [76, 1], [74, 1], [72, 2], [71, 1], [69, 1], [68, 2], [69, 2]],
    bass: [[45, 4], [50, 4], [52, 4]],
  },
  harana: {
    bpm: 96,
    voice: { wave: 'triangle', attack: 0.003, release: 0.7, level: 0.4, harmonics: [[2, 0.18]] },
    melody: [[62, 0.5], [66, 0.5], [69, 0.5], [74, 0.5], [66, 0.5], [69, 0.5], [71, 1], [69, 0.5], [67, 0.5], [66, 1], [64, 1], [62, 2]],
    bass: [[50, 2], [45, 2], [47, 2], [43, 2]],
  },
}

const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12)
export const PREVIEW_SECONDS = 10

export function useTrackPreview() {
  const ctxRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [playing, setPlaying] = useState<string | null>(null)

  const stop = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    ctxRef.current?.close()
    ctxRef.current = null
    setPlaying(null)
  }, [])

  const play = useCallback(
    (id: string) => {
      stop()
      const p = patterns[id]
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!p || !Ctor) return
      const ctx = new Ctor()
      ctxRef.current = ctx
      const master = ctx.createGain()
      master.gain.setValueAtTime(0, ctx.currentTime)
      master.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.4)
      master.gain.setValueAtTime(0.08, ctx.currentTime + PREVIEW_SECONDS - 1.2)
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + PREVIEW_SECONDS)
      master.connect(ctx.destination)
      const beat = 60 / p.bpm

      const note = (midi: number, at: number, beats: number, level: number) => {
        const parts: [number, number][] = [[1, 1], ...(p.voice.harmonics ?? [])]
        for (const [mult, amp] of parts) {
          const osc = ctx.createOscillator()
          const g = ctx.createGain()
          osc.type = p.voice.wave
          osc.frequency.value = hz(midi) * mult
          const peak = Math.max(0.0002, level * amp)
          g.gain.setValueAtTime(0.0001, at)
          g.gain.exponentialRampToValueAtTime(peak, at + p.voice.attack)
          g.gain.exponentialRampToValueAtTime(0.0001, at + beats * beat + p.voice.release)
          osc.connect(g).connect(master)
          osc.start(at)
          osc.stop(at + beats * beat + p.voice.release + 0.1)
        }
      }

      // schedule enough loops to fill the 10 seconds
      const loop = (seq: [number, number][], level: number) => {
        let t = ctx.currentTime + 0.1
        let i = 0
        while (t < ctx.currentTime + PREVIEW_SECONDS) {
          const [n, b] = seq[i % seq.length]
          note(n, t, b, level)
          t += b * beat
          i++
        }
      }
      loop(p.melody, p.voice.level)
      if (p.bass) loop(p.bass, p.voice.level * 0.6)

      setPlaying(id)
      timerRef.current = setTimeout(stop, PREVIEW_SECONDS * 1000)
    },
    [stop],
  )

  useEffect(() => stop, [stop])
  return { playing, play, stop }
}
