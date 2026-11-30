'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

// Background music for a Live Invitation. Browsers only allow sound after a tap, so `start()` is
// called from the opener tap. With a real `src` it loops an <audio> file (loaded only on that tap,
// so it never weighs on the first load). With `src: null` it plays a quiet placeholder music-box
// waltz made with the Web Audio API, until the curated tracks exist.
// Music pauses when the tab is hidden (e.g. the guest switches back to Messenger).

type AudioContextCtor = typeof AudioContext

// A short waltz in G (MIDI notes, length in beats). Three beats to a bar.
const MELODY: [number, number][] = [
  [79, 1], [83, 1], [86, 1], [84, 2], [83, 1], [81, 1], [79, 1], [78, 1], [79, 3],
  [76, 1], [79, 1], [83, 1], [81, 2], [79, 1], [78, 1], [76, 1], [74, 1], [78, 3],
  [79, 1], [83, 1], [86, 1], [88, 2], [86, 1], [84, 1], [83, 1], [81, 1], [83, 3],
  [81, 1], [79, 1], [78, 1], [76, 2], [78, 1], [79, 3], [79, 3],
]
const BASS = [55, 52, 50, 55, 55, 48, 50, 50, 55, 55, 52, 50]
const BEAT = 0.52 // seconds

const midiToHz = (n: number) => 440 * Math.pow(2, (n - 69) / 12)

export function useMusic({ src, enabled }: { src: string | null; enabled: boolean }) {
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const wantRef = useRef(false)

  const startSynth = useCallback(() => {
    const Ctor: AudioContextCtor | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext
    if (!Ctor) return false
    const ctx = new Ctor()
    ctxRef.current = ctx
    const master = ctx.createGain()
    master.gain.setValueAtTime(0, ctx.currentTime)
    master.gain.linearRampToValueAtTime(0.07, ctx.currentTime + 2)
    master.connect(ctx.destination)

    const pluck = (midi: number, at: number, length: number, level: number) => {
      const freq = midiToHz(midi)
      for (const [mult, amp] of [[1, 1], [2, 0.25], [3, 0.08]] as const) {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.value = freq * mult
        gain.gain.setValueAtTime(0.0001, at)
        gain.gain.exponentialRampToValueAtTime(level * amp, at + 0.01)
        gain.gain.exponentialRampToValueAtTime(0.0001, at + Math.min(1.6, length + 0.8))
        osc.connect(gain).connect(master)
        osc.start(at)
        osc.stop(at + 1.8)
      }
    }

    // A small lookahead scheduler: queue notes ~0.3 s ahead, check every 100 ms.
    let index = 0
    let bar = 0
    let beatInBar = 0
    let next = ctx.currentTime + 0.1
    timerRef.current = setInterval(() => {
      while (next < ctx.currentTime + 0.3) {
        const [note, beats] = MELODY[index]
        pluck(note, next, beats * BEAT, 0.5)
        for (let b = 0; b < beats; b++) {
          if (beatInBar === 0) pluck(BASS[bar % BASS.length], next + b * BEAT, BEAT * 2, 0.35)
          beatInBar = (beatInBar + 1) % 3
          if (beatInBar === 0) bar++
        }
        next += beats * BEAT
        index = (index + 1) % MELODY.length
      }
    }, 100)
    return true
  }, [])

  /** Call from a tap (the opener). */
  const start = useCallback(() => {
    if (!enabled || started) return
    setStarted(true)
    wantRef.current = true
    if (src) {
      const audio = new Audio(src)
      audio.loop = true
      audio.volume = 0.6
      audioRef.current = audio
      audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    } else {
      setPlaying(startSynth())
    }
  }, [enabled, started, src, startSynth])

  const pause = useCallback(() => {
    audioRef.current?.pause()
    ctxRef.current?.suspend()
    setPlaying(false)
  }, [])

  const resume = useCallback(() => {
    if (audioRef.current) audioRef.current.play().then(() => setPlaying(true)).catch(() => {})
    else if (ctxRef.current) ctxRef.current.resume().then(() => setPlaying(true))
  }, [])

  /** The floating mute button. Starts the music if it never started (e.g. after "skip"). */
  const toggle = useCallback(() => {
    if (!started) return start()
    wantRef.current = !playing
    if (playing) pause()
    else resume()
  }, [started, playing, start, pause, resume])

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        audioRef.current?.pause()
        ctxRef.current?.suspend()
      } else if (wantRef.current) {
        audioRef.current?.play().catch(() => {})
        ctxRef.current?.resume()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(
    () => () => {
      if (timerRef.current) clearInterval(timerRef.current)
      audioRef.current?.pause()
      ctxRef.current?.close()
    },
    [],
  )

  return { enabled, started, playing, start, toggle }
}
