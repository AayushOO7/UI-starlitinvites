import { flagColors } from '@/components/motifs'
import { cn } from '@/lib/utils'

// Template artwork (founder, 2026-12-01): designs come with their own animated, themed artwork
// instead of stock photos of strangers. Customers keep it or swap in their own photo, frame by
// frame. Each piece fills its parent, takes its colours from the template's theme tokens
// (--paper, --ink, --primary, --foil, --kraft…), animates only transform/opacity, and is still
// under reduced motion (the shared keyframes switch off).

export type ArtKind = 'capiz' | 'starry' | 'sampaguita' | 'monogram' | 'parol' | 'banderitas' | 'rings'

export const artLabels: Record<ArtKind, string> = {
  capiz: 'capiz window',
  starry: 'starry night',
  sampaguita: 'sampaguita',
  monogram: 'gold monogram',
  parol: 'parol lights',
  banderitas: 'banderitas',
  rings: 'golden rings',
}

const star = '[clip-path:polygon(50%_0,61%_39%,100%_50%,61%_61%,50%_100%,39%_61%,0_50%,39%_39%)]'
const spots = [
  [8, 10], [24, 22], [40, 8], [62, 16], [80, 6], [92, 24], [14, 38], [34, 46], [70, 40], [88, 52],
  [6, 62], [28, 74], [52, 66], [74, 78], [94, 70], [16, 88], [46, 92], [84, 90],
] as const

function Twinkles({ count = 12, className }: { count?: number; className?: string }) {
  return (
    <>
      {spots.slice(0, count).map(([x, y], i) => (
        <span
          key={i}
          className={cn('animate-twinkle absolute bg-foil', star, i % 4 === 0 ? 'size-2.5' : 'size-1.5', className)}
          style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-i * 0.37}s`, '--twinkle-duration': `${2.4 + (i % 4) * 0.5}s` } as React.CSSProperties}
        />
      ))}
    </>
  )
}

function Flower({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="animate-sway" style={{ animationDelay: `${delay}s`, transformBox: 'fill-box', transformOrigin: 'center' }}>
        <ellipse cx="-6" cy="5" rx="5" ry="2.2" transform="rotate(30)" fill="var(--leaf)" opacity="0.7" />
        {[0, 72, 144, 216, 288].map((r) => (
          <ellipse key={r} cx="0" cy="-4.2" rx="2.8" ry="4.4" transform={`rotate(${r})`} fill="var(--card)" stroke="var(--ink)" strokeOpacity="0.12" strokeWidth="0.4" />
        ))}
        <circle r="1.7" fill="var(--foil)" />
      </g>
    </g>
  )
}

function Parol({ x, y, size, delay }: { x: number; y: number; size: number; delay: number }) {
  return (
    <div className="animate-sway absolute" style={{ left: `${x}%`, top: 0, animationDelay: `${delay}s`, transformOrigin: 'top center' }}>
      <span className="mx-auto block w-px bg-foil/60" style={{ height: `${y}%`, minHeight: 12 }} />
      <div className="relative" style={{ width: size, height: size }}>
        <span className="animate-twinkle absolute -inset-3 rounded-full bg-[radial-gradient(circle,var(--foil)_0%,transparent_70%)] opacity-60" style={{ animationDelay: `${delay}s` }} />
        <span className={cn('absolute inset-0 bg-[linear-gradient(135deg,var(--foil),var(--primary))]', star)} />
        <span className={cn('absolute inset-[28%] bg-card/80', star)} />
        <span className="absolute left-1/2 top-[92%] h-6 w-1 -translate-x-1/2 bg-[linear-gradient(var(--primary),transparent)]" />
      </div>
    </div>
  )
}

export function Art({ kind, initial = '✦', className }: { kind: ArtKind; initial?: string; className?: string }) {
  const base = cn('absolute inset-0 overflow-hidden', className)

  if (kind === 'capiz') {
    // An arched capiz window at dusk: narra frame, shell panes lit warm from inside, stars beyond.
    return (
      <div aria-hidden="true" className={cn(base, 'bg-ink bg-[linear-gradient(180deg,var(--ink),color-mix(in_oklch,var(--ink)_65%,var(--primary)))]')}>
        <Twinkles count={8} className="opacity-80" />
        <div className="absolute inset-x-[12%] bottom-[-2%] top-[7%] overflow-hidden rounded-t-[999px] bg-[oklch(0.34_0.05_45)] p-[3.5%] shadow-[0_0_60px_-10px_var(--foil)] ring-2 ring-foil/50">
          <div className="relative grid size-full grid-cols-4 grid-rows-6 gap-[2.5%] overflow-hidden rounded-t-[999px]">
            <span className="absolute inset-0 bg-[radial-gradient(circle_at_50%_55%,oklch(0.97_0.06_85),oklch(0.86_0.08_70)_45%,oklch(0.62_0.08_55))]" />
            {Array.from({ length: 24 }, (_, i) => (
              <span
                key={i}
                className="animate-twinkle relative rounded-[2px] bg-[radial-gradient(circle_at_35%_30%,oklch(1_0_0/0.75),oklch(0.97_0.02_90/0.25)_45%,oklch(0.9_0.03_80/0.1))] ring-1 ring-[oklch(0.34_0.05_45/0.9)]"
                style={{ animationDelay: `${-i * 0.37}s`, '--twinkle-duration': `${4 + (i % 3)}s` } as React.CSSProperties}
              />
            ))}
          </div>
          <span className="absolute inset-y-[3.5%] left-1/2 w-[3%] -translate-x-1/2 bg-[oklch(0.34_0.05_45)]" />
        </div>
      </div>
    )
  }

  if (kind === 'starry') {
    return (
      <div aria-hidden="true" className={cn(base, 'bg-ink bg-[linear-gradient(180deg,var(--ink),color-mix(in_oklch,var(--ink)_70%,var(--primary)))]')}>
        <Twinkles count={18} />
        <span className="absolute right-[16%] top-[14%] size-[22%] rounded-full bg-foil shadow-[0_0_40px_var(--foil)]" />
        <span className="absolute right-[11%] top-[11%] size-[20%] rounded-full bg-ink" />
        <span className="absolute inset-x-0 bottom-0 h-1/3 bg-[linear-gradient(transparent,color-mix(in_oklch,var(--ink)_85%,black))]" />
      </div>
    )
  }

  if (kind === 'sampaguita') {
    return (
      <div aria-hidden="true" className={cn(base, 'bg-kraft')}>
        <svg viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice" className="size-full">
          <path d="M-5 20 Q50 70 105 18" fill="none" stroke="var(--leaf)" strokeOpacity="0.5" strokeWidth="0.6" />
          <path d="M-5 92 Q50 52 105 96" fill="none" stroke="var(--leaf)" strokeOpacity="0.5" strokeWidth="0.6" />
          {[[12, 30, 1.1], [30, 40, 0.9], [50, 44, 1.2], [70, 39, 0.9], [88, 29, 1.1], [14, 86, 1], [34, 76, 0.8], [52, 72, 1.1], [72, 78, 0.85], [90, 88, 1]].map(([x, y, s], i) => (
            <Flower key={i} x={x} y={y} s={s} delay={-i * 0.6} />
          ))}
        </svg>
      </div>
    )
  }

  if (kind === 'monogram') {
    return (
      <div aria-hidden="true" className={cn(base, '@container flex items-center justify-center bg-ink bg-[radial-gradient(circle_at_50%_40%,color-mix(in_oklch,var(--primary)_70%,var(--ink)),var(--ink)_75%)]')}>
        <Twinkles count={10} />
        <span className="absolute size-[62%] rounded-full border border-foil/70" />
        <span className="absolute size-[54%] rounded-full border border-dashed border-foil/40" />
        <span className="animate-pop relative font-script text-[clamp(2.5rem,22cqw,6rem)] leading-none text-foil drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]">{initial}</span>
      </div>
    )
  }

  if (kind === 'parol') {
    return (
      <div aria-hidden="true" className={cn(base, 'bg-ink bg-[linear-gradient(180deg,var(--ink),color-mix(in_oklch,var(--ink)_75%,var(--primary)))]')}>
        <Twinkles count={10} className="opacity-70" />
        <Parol x={14} y={18} size={44} delay={0} />
        <Parol x={44} y={30} size={60} delay={-1.3} />
        <Parol x={74} y={12} size={40} delay={-2.4} />
      </div>
    )
  }

  if (kind === 'banderitas') {
    return (
      <div aria-hidden="true" className={cn(base, 'bg-paper bg-[linear-gradient(180deg,var(--paper),var(--kraft))]')}>
        {[8, 34, 60].map((top, row) => (
          <div key={top} className="animate-sway absolute inset-x-[-6%] flex justify-between" style={{ top: `${top}%`, animationDelay: `${-row * 1.2}s` }}>
            <span className="absolute inset-x-0 top-0 h-px bg-ink/30" />
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} className={cn('flag block h-[2.2rem] w-[1.6rem] shrink-0', flagColors[(i + row) % flagColors.length])} />
            ))}
          </div>
        ))}
        <Twinkles count={8} />
      </div>
    )
  }

  // rings
  return (
    <div aria-hidden="true" className={cn(base, 'flex items-center justify-center bg-kraft bg-[radial-gradient(circle_at_50%_45%,var(--card),var(--kraft)_70%)]')}>
      <Twinkles count={10} />
      <svg viewBox="0 0 100 70" className="animate-sway w-[70%]" style={{ transformOrigin: 'center' }}>
        <defs>
          <linearGradient id="ring-foil" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="oklch(0.86 0.075 84)" />
            <stop offset="0.5" stopColor="var(--foil)" />
            <stop offset="1" stopColor="oklch(0.58 0.1 66)" />
          </linearGradient>
        </defs>
        <circle cx="38" cy="38" r="22" fill="none" stroke="url(#ring-foil)" strokeWidth="4" />
        <circle cx="62" cy="38" r="22" fill="none" stroke="url(#ring-foil)" strokeWidth="4" />
        <path d="M58 12 l4 -6 l4 6 z" fill="var(--card)" stroke="url(#ring-foil)" strokeWidth="1" />
      </svg>
    </div>
  )
}
