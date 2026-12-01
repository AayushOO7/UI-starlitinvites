import { flagColors } from '@/components/motifs'
import { cn } from '@/lib/utils'

// Template artwork (founder, 2026-12-01): designs come with their own animated, themed artwork
// instead of stock photos of strangers. Customers keep it or swap in their own photo, frame by
// frame. Each piece fills its parent, takes its colours from the template's theme tokens
// (--paper, --ink, --primary, --foil, --kraft…), animates only transform/opacity, and is still
// under reduced motion (the shared keyframes switch off).

export type ArtKind = 'capiz' | 'starry' | 'sampaguita' | 'monogram' | 'parol' | 'banderitas' | 'rings' | 'roses' | 'sunset' | 'pina' | 'nursery' | 'balloons' | 'house'

export const artLabels: Record<ArtKind, string> = {
  capiz: 'capiz window',
  starry: 'starry night',
  sampaguita: 'sampaguita',
  monogram: 'gold monogram',
  parol: 'parol lights',
  banderitas: 'banderitas',
  rings: 'golden rings',
  roses: '18 roses',
  sunset: 'golden hour',
  pina: 'piña lace',
  nursery: 'moon & clouds',
  balloons: 'party balloons',
  house: 'blessed home',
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

function Rose({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="animate-sway" style={{ animationDelay: `${delay}s`, transformBox: 'fill-box', transformOrigin: 'center bottom' }}>
        <ellipse cx="-7" cy="5" rx="6" ry="2.6" transform="rotate(25)" fill="var(--leaf)" opacity="0.75" />
        <ellipse cx="7" cy="5" rx="6" ry="2.6" transform="rotate(-25)" fill="var(--leaf)" opacity="0.6" />
        <circle r="7" fill="var(--primary)" />
        <circle r="7" fill="url(#rose-shade)" />
        <path d="M0 -1.5 a2 2 0 1 1 -2 2.2 a4 4 0 1 1 5.5 -3.8 a6 6 0 1 1 -9 4.6" fill="none" stroke="var(--ink)" strokeOpacity="0.35" strokeWidth="0.7" strokeLinecap="round" />
      </g>
    </g>
  )
}

function Cloud({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span aria-hidden="true" className={cn('absolute aspect-[5/2] w-[34%]', className)} style={style}>
      <span className="absolute inset-x-0 bottom-0 h-1/2 rounded-full bg-card" />
      <span className="absolute bottom-[22%] left-[14%] aspect-square w-[38%] rounded-full bg-card" />
      <span className="absolute bottom-[26%] left-[44%] aspect-square w-[30%] rounded-full bg-card" />
    </span>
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
        <svg viewBox="0 0 40 40" className="absolute right-[12%] top-[10%] w-[26%] drop-shadow-[0_0_14px_var(--foil)]">
          <path d="M26 4 A16 16 0 1 0 36 30 A13 13 0 1 1 26 4 Z" fill="var(--foil)" />
        </svg>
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

  if (kind === 'roses') {
    // 18 roses for the debutante: a rose garland across the top, a posy below, petals in the air.
    return (
      <div aria-hidden="true" className={cn(base, 'bg-paper bg-[radial-gradient(circle_at_50%_45%,var(--card),var(--paper)_60%,color-mix(in_oklch,var(--primary)_18%,var(--paper)))]')}>
        <svg viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice" className="size-full">
          <defs>
            <radialGradient id="rose-shade" cx="35%" cy="30%" r="75%">
              <stop offset="0" stopColor="white" stopOpacity="0.45" />
              <stop offset="1" stopColor="black" stopOpacity="0.2" />
            </radialGradient>
          </defs>
          <path d="M-4 10 Q50 44 104 10" fill="none" stroke="var(--foil)" strokeWidth="0.6" />
          {[[8, 14, 0.8], [22, 22, 1], [36, 27, 0.85], [50, 29, 1.1], [64, 27, 0.85], [78, 22, 1], [92, 14, 0.8]].map(([x, y, s], i) => (
            <Rose key={i} x={x} y={y} s={s} delay={-i * 0.7} />
          ))}
          {[[38, 100, 1.1], [50, 94, 1.3], [62, 100, 1.1], [44, 108, 0.9], [56, 108, 0.9]].map(([x, y, s], i) => (
            <Rose key={`p${i}`} x={x} y={y} s={s} delay={-i * 0.9} />
          ))}
          <path d="M50 112 L50 124 M46 113 L42 124 M54 113 L58 124" stroke="var(--leaf)" strokeWidth="0.8" />
          <text x="50" y="68" textAnchor="middle" fontSize="16" fill="var(--foil)" style={{ fontFamily: 'var(--font-script)' }}>18</text>
        </svg>
        {[[16, 40], [80, 46], [30, 62], [70, 66], [12, 80], [88, 82]].map(([x, y], i) => (
          <span
            key={i}
            className="animate-twinkle absolute size-2 rounded-[60%_0] bg-primary/70"
            style={{ left: `${x}%`, top: `${y}%`, rotate: `${i * 50}deg`, animationDelay: `${-i * 0.5}s`, '--twinkle-duration': '4s' } as React.CSSProperties}
          />
        ))}
      </div>
    )
  }

  if (kind === 'sunset') {
    // Golden hour: a low sun breathing over a shimmering horizon, two birds gliding home.
    return (
      <div aria-hidden="true" className={cn(base, 'bg-[linear-gradient(180deg,color-mix(in_oklch,var(--primary)_55%,var(--paper))_0%,color-mix(in_oklch,var(--foil)_70%,var(--paper))_55%,var(--paper)_56%,var(--kraft)_100%)]')}>
        <span className="animate-twinkle absolute left-1/2 top-[56%] size-[85%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--foil)_80%,white)_0%,transparent_65%)]" style={{ '--twinkle-duration': '6s' } as React.CSSProperties} />
        <span className="absolute left-1/2 top-[56%] size-[38%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_50%_40%,oklch(0.97_0.05_90),var(--foil))]" />
        <span className="absolute inset-x-0 top-[56%] bottom-0 bg-[linear-gradient(180deg,color-mix(in_oklch,var(--foil)_45%,var(--paper)),var(--kraft))]" />
        {[60, 66, 73, 81].map((top, i) => (
          <span
            key={top}
            className="animate-sway absolute left-1/2 h-[1.5%] -translate-x-1/2 rounded-full bg-card/70"
            style={{ top: `${top}%`, width: `${46 - i * 8}%`, animationDelay: `${-i * 0.8}s`, transformOrigin: 'center' }}
          />
        ))}
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
          <g className="animate-sway" style={{ transformOrigin: '30% 25%' }}>
            <path d="M22 24 q4 -4 8 0 q4 -4 8 0" fill="none" stroke="var(--ink)" strokeOpacity="0.55" strokeWidth="0.9" strokeLinecap="round" />
            <path d="M40 16 q3 -3 6 0 q3 -3 6 0" fill="none" stroke="var(--ink)" strokeOpacity="0.4" strokeWidth="0.8" strokeLinecap="round" />
          </g>
        </svg>
      </div>
    )
  }

  if (kind === 'pina') {
    // Piña: sheer embroidered lace, a diamond lattice with tiny flowers, and a cartouche of rings.
    return (
      <div aria-hidden="true" className={cn(base, 'bg-card')}>
        <svg viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice" className="size-full">
          <defs>
            <pattern id="pina-lace" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <path d="M0 0 H12 M0 0 V12" stroke="var(--ink)" strokeOpacity="0.13" strokeWidth="0.5" strokeDasharray="1 1" />
              <circle cx="6" cy="6" r="1.2" fill="none" stroke="var(--leaf)" strokeOpacity="0.45" strokeWidth="0.5" />
              <circle cx="6" cy="6" r="0.4" fill="var(--foil)" />
            </pattern>
            <linearGradient id="pina-foil" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="oklch(0.86 0.075 84)" />
              <stop offset="1" stopColor="var(--foil)" />
            </linearGradient>
          </defs>
          <rect width="100" height="125" fill="url(#pina-lace)" />
          <ellipse cx="50" cy="60" rx="28" ry="36" fill="var(--card)" stroke="var(--foil)" strokeWidth="0.6" />
          <ellipse cx="50" cy="60" rx="25" ry="33" fill="none" stroke="var(--leaf)" strokeOpacity="0.5" strokeWidth="0.4" strokeDasharray="1.2 1.2" />
          <g className="animate-sway" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
            <circle cx="45" cy="60" r="9" fill="none" stroke="url(#pina-foil)" strokeWidth="2" />
            <circle cx="55" cy="60" r="9" fill="none" stroke="url(#pina-foil)" strokeWidth="2" />
          </g>
          {[[50, 26], [50, 94], [24, 60], [76, 60]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              {[0, 90, 180, 270].map((r) => (
                <ellipse key={r} cx="0" cy="-1.8" rx="1" ry="1.8" transform={`rotate(${r})`} fill="var(--leaf)" opacity="0.55" />
              ))}
              <circle r="0.8" fill="var(--foil)" />
            </g>
          ))}
        </svg>
        <Twinkles count={6} className="opacity-70" />
      </div>
    )
  }

  if (kind === 'nursery') {
    // For the little one: a sleepy crescent moon, soft clouds and stars hanging like a crib mobile.
    return (
      <div aria-hidden="true" className={cn(base, '@container bg-[linear-gradient(180deg,color-mix(in_oklch,var(--primary)_30%,var(--paper)),var(--paper))]')}>
        <span className="absolute inset-x-[8%] top-[4%] h-px bg-ink/25" />
        {[[16, 16, 0], [38, 26, 1], [62, 20, 2], [84, 12, 3]].map(([x, len, i]) => (
          <div key={x} className="animate-sway absolute top-[4%]" style={{ left: `${x}%`, animationDelay: `${-i * 1.1}s`, transformOrigin: 'top center' }}>
            <span className="mx-auto block w-px bg-ink/25" style={{ height: `${len * 0.9}cqw`, minHeight: 10 }} />
            <span className={cn('block size-4 -translate-x-[45%] bg-foil', star)} />
          </div>
        ))}
        <span className="animate-twinkle absolute left-[22%] top-[26%] size-[56%] rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--foil)_45%,transparent),transparent_65%)]" style={{ '--twinkle-duration': '6s' } as React.CSSProperties} />
        <svg viewBox="0 0 40 40" className="absolute left-[30%] top-[33%] w-[40%] drop-shadow-[0_0_12px_var(--foil)]">
          <path d="M26 4 A16 16 0 1 0 36 30 A13 13 0 1 1 26 4 Z" fill="var(--foil)" />
          <circle cx="15" cy="21" r="1" fill="var(--ink)" opacity="0.35" />
          <path d="M12 27 q3 2 6 0" fill="none" stroke="var(--ink)" strokeOpacity="0.3" strokeWidth="0.8" strokeLinecap="round" />
        </svg>
        <Cloud className="animate-sway left-[6%] top-[66%]" style={{ animationDuration: '9s', transformOrigin: 'center' }} />
        <Cloud className="animate-sway right-[2%] top-[76%] scale-125" style={{ animationDuration: '11s', animationDelay: '-3s', transformOrigin: 'center' }} />
        <Cloud className="animate-sway left-[30%] top-[86%] scale-150" style={{ animationDuration: '13s', animationDelay: '-6s', transformOrigin: 'center' }} />
        <Twinkles count={8} className="opacity-60" />
      </div>
    )
  }

  if (kind === 'balloons') {
    // A birthday sky: balloons bobbing on their strings, confetti dots everywhere.
    const balloons = [
      [10, 30, 0], [28, 18, 1], [46, 26, 2], [64, 14, 3], [80, 24, 4],
    ] as const
    return (
      <div aria-hidden="true" className={cn(base, '@container bg-paper bg-[radial-gradient(circle_at_50%_30%,var(--card),var(--paper)_70%)]')}>
        {Array.from({ length: 22 }, (_, i) => (
          <span
            key={i}
            className={cn('absolute size-1.5 rounded-full opacity-70', flagColors[i % flagColors.length])}
            style={{ left: `${(i * 37) % 96}%`, top: `${(i * 53) % 96}%` }}
          />
        ))}
        {balloons.map(([x, y, i]) => (
          <div key={x} className="animate-sway absolute" style={{ left: `${x}%`, top: `${y}%`, width: '20%', animationDelay: `${-i * 0.9}s`, animationDuration: `${4 + i * 0.6}s`, transformOrigin: 'bottom center' }}>
            <span className={cn('relative block aspect-[4/5] w-full rounded-[50%_50%_48%_48%] shadow-[inset_-6px_-8px_0_rgba(0,0,0,0.12)]', flagColors[i % flagColors.length])}>
              <span className="absolute left-[22%] top-[16%] h-[22%] w-[14%] rotate-[25deg] rounded-full bg-white/45" />
            </span>
            <span className="mx-auto block h-0 w-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-ink/30" />
            <span className="mx-auto block h-[12cqw] w-px bg-ink/30" />
          </div>
        ))}
      </div>
    )
  }

  if (kind === 'house') {
    // A blessed home at dusk: lit capiz windows, the door open and glowing, a garland over it.
    return (
      <div aria-hidden="true" className={cn(base, 'bg-ink bg-[linear-gradient(180deg,var(--ink),color-mix(in_oklch,var(--ink)_60%,var(--primary)))]')}>
        <Twinkles count={9} className="opacity-80" />
        <svg viewBox="0 0 100 125" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 size-full">
          <path d="M14 66 L50 36 L86 66 Z" fill="color-mix(in oklch, var(--ink) 70%, black)" stroke="var(--foil)" strokeWidth="0.7" />
          <rect x="20" y="64" width="60" height="50" fill="var(--kraft)" />
          <rect x="20" y="64" width="60" height="50" fill="none" stroke="var(--foil)" strokeWidth="0.5" />
          {[[26, 72], [64, 72]].map(([x, y]) => (
            <g key={x}>
              <rect x={x} y={y} width="10" height="12" fill="oklch(0.93 0.07 85)" className="animate-twinkle" style={{ '--twinkle-duration': '5s' } as React.CSSProperties} />
              <path d={`M${x + 5} ${y} V${y + 12} M${x} ${y + 6} H${x + 10}`} stroke="oklch(0.42 0.06 45)" strokeWidth="0.8" />
            </g>
          ))}
          <path d="M43 114 V90 a7 7 0 0 1 14 0 V114 Z" fill="oklch(0.95 0.08 85)" />
          <path d="M43 114 V90 a7 7 0 0 1 3 -5.8 V114 Z" fill="oklch(0.42 0.06 45)" />
          <path d="M40 86 Q50 94 60 86" fill="none" stroke="var(--leaf)" strokeWidth="0.6" />
          {[41, 45, 50, 55, 59].map((x, i) => (
            <circle key={x} cx={x} cy={86 + Math.sin((i / 4) * Math.PI) * 4} r="1.3" fill="var(--card)" />
          ))}
          <rect x="0" y="114" width="100" height="11" fill="color-mix(in oklch, var(--leaf) 60%, var(--ink))" />
        </svg>
        <span className="absolute bottom-[8%] left-1/2 h-[18%] w-[30%] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,oklch(0.95_0.08_85/0.55),transparent_70%)]" />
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
