import { flagColors, Sparkle } from '@/components/motifs'
import type { NameStyle, OrnamentKind } from '@/lib/invitations'
import { cn } from '@/lib/utils'

// The pieces that give each design its own voice (see `Look` in lib/invitations.ts):
// NameText letters the names (script · editorial serif · playful party letters) and Ornament is
// the little drawing between sections. No new fonts: Pinyon Script and Fraunces carry all three.

const partyColors = ['text-primary', 'text-foil', 'text-leaf', 'text-[oklch(0.62_0.12_250)]', 'text-[oklch(0.68_0.13_10)]']

export function NameText({ name, style = 'script', className }: { name: string; style?: NameStyle; className?: string }) {
  if (style === 'script') return <span className={cn('font-script', className)}>{name}</span>
  if (style === 'serif') {
    return (
      <span className={cn('font-serif italic tracking-tight', className)} style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1, "opsz" 144' }}>
        {name}
      </span>
    )
  }
  // party: chunky Fraunces letters in the banderitas colours, each with a tiny tilt
  let n = 0
  return (
    <span aria-label={name} className={cn('font-serif font-black tracking-tight', className)} style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}>
      {name.split(' ').map((word, w) => (
        <span key={w} aria-hidden="true">
          {w > 0 && ' '}
          <span className="inline-block whitespace-nowrap">
            {Array.from(word).map((ch, i) => {
              const k = n++
              return (
                <span key={i} className={cn('inline-block', partyColors[k % partyColors.length])} style={{ transform: `rotate(${k % 2 ? 4 : -4}deg) translateY(${k % 3 === 0 ? -0.04 : 0.02}em)` }}>
                  {ch}
                </span>
              )
            })}
          </span>
        </span>
      ))}
    </span>
  )
}

function Mark({ kind }: { kind: OrnamentKind }) {
  switch (kind) {
    case 'rose':
      return (
        <svg viewBox="-10 -10 20 20" className="size-5">
          <ellipse cx="-6" cy="4" rx="4.5" ry="2" transform="rotate(25)" fill="var(--leaf)" opacity="0.8" />
          <ellipse cx="6" cy="4" rx="4.5" ry="2" transform="rotate(-25)" fill="var(--leaf)" opacity="0.6" />
          <circle r="5.5" fill="var(--primary)" />
          <path d="M0 -1 a1.6 1.6 0 1 1 -1.6 1.8 a3.2 3.2 0 1 1 4.4 -3 a4.8 4.8 0 1 1 -7.2 3.7" fill="none" stroke="var(--ink)" strokeOpacity="0.35" strokeWidth="0.7" />
        </svg>
      )
    case 'sampaguita':
      return (
        <svg viewBox="-10 -10 20 20" className="size-5">
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx="0" cy="-4.4" rx="2.8" ry="4.4" transform={`rotate(${r})`} fill="var(--card)" stroke="var(--ink)" strokeOpacity="0.2" strokeWidth="0.5" />
          ))}
          <circle r="1.8" fill="var(--foil)" />
        </svg>
      )
    case 'rings':
      return (
        <svg viewBox="0 0 24 14" className="h-3.5 w-6">
          <circle cx="9" cy="7" r="5.2" fill="none" stroke="var(--foil)" strokeWidth="1.4" />
          <circle cx="15" cy="7" r="5.2" fill="none" stroke="var(--foil)" strokeWidth="1.4" />
        </svg>
      )
    case 'moon':
      return (
        <span className="relative block size-4">
          <span className="absolute inset-0 rounded-full bg-foil" />
          <span className="absolute -right-1 -top-0.5 size-4 rounded-full bg-paper" />
        </span>
      )
    case 'flags':
      return (
        <span className="flex gap-1">
          {flagColors.map((c) => (
            <span key={c} className={cn('flag block h-3.5 w-3', c)} />
          ))}
        </span>
      )
    case 'parol':
      return (
        <span className="relative block size-5">
          <Sparkle className="absolute inset-0 size-5 text-primary" />
          <span className="absolute left-1/2 top-[85%] h-2.5 w-px -translate-x-1/2 bg-foil" />
        </span>
      )
    case 'leaf':
      return (
        <svg viewBox="0 0 24 12" className="h-3 w-6">
          <path d="M2 6 H22" stroke="var(--leaf)" strokeWidth="0.8" />
          {[6, 12, 18].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="3.8" rx="2.6" ry="1.2" transform={`rotate(-30 ${x} 3.8)`} fill="var(--leaf)" opacity="0.8" />
              <ellipse cx={x + 1.5} cy="8.2" rx="2.6" ry="1.2" transform={`rotate(30 ${x + 1.5} 8.2)`} fill="var(--leaf)" opacity="0.6" />
            </g>
          ))}
        </svg>
      )
    default:
      return <Sparkle className="size-3" />
  }
}

/** The divider between sections: hairline · the design's mark · hairline. */
export function Ornament({ kind = 'star', className }: { kind?: OrnamentKind; className?: string }) {
  return (
    <div aria-hidden="true" className={cn('flex items-center justify-center gap-3 text-foil', className)}>
      <span className="h-px w-12 bg-current opacity-50" />
      <span className="animate-twinkle inline-flex" style={{ '--twinkle-duration': '4s' } as React.CSSProperties}>
        <Mark kind={kind} />
      </span>
      <span className="h-px w-12 bg-current opacity-50" />
    </div>
  )
}
