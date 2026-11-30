import type { ParticleStyle } from '@/lib/invitations'
import { cn } from '@/lib/utils'

// Ambient particles over the invitation column: stars twinkle in place, petals and snow drift
// down. Capped at 12–14 pieces, transform/opacity only, and positions are fixed (no Math.random)
// so the server and client render the same. Reduced motion hides the falling ones.

const star = '[clip-path:polygon(50%_0,61%_39%,100%_50%,61%_61%,50%_100%,39%_61%,0_50%,39%_39%)]'

const spots = [
  [6, 10], [22, 34], [38, 6], [54, 52], [70, 18], [86, 42], [94, 8], [14, 70], [30, 88], [48, 76], [64, 92], [80, 66], [90, 84], [4, 46],
] as const

export function Particles({ style }: { style: ParticleStyle }) {
  if (style === 'none') return null

  if (style === 'stars') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {spots.map(([x, y], i) => (
          <span
            key={i}
            className={cn('animate-twinkle absolute bg-foil', star, i % 3 === 0 ? 'size-2.5' : 'size-1.5')}
            style={
              {
                left: `${x}%`,
                top: `${y}%`,
                opacity: 0.5,
                animationDelay: `${-(i * 0.7)}s`,
                '--twinkle-duration': `${2.6 + (i % 4) * 0.6}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    )
  }

  const pieces = style === 'petals' ? spots.slice(0, 10) : spots.slice(0, 14)
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {pieces.map(([x], i) => (
        <span
          key={i}
          className={cn(
            'animate-fall absolute -top-6',
            style === 'petals'
              ? 'h-3.5 w-2.5 rounded-[70%_0_70%_0] bg-[oklch(0.75_0.1_10)]/80'
              : 'size-1.5 rounded-full bg-card shadow-[0_0_4px_oklch(0.978_0.011_85)]',
            style === 'snow' && i % 3 === 0 && 'size-2',
          )}
          style={
            {
              left: `${x}%`,
              animationDelay: `${-(i * 1.7)}s`,
              '--fall-duration': `${style === 'petals' ? 11 + (i % 4) * 2 : 9 + (i % 5) * 2}s`,
              '--sway': `${(i % 2 ? 1 : -1) * (16 + (i % 3) * 14)}px`,
              '--spin': `${style === 'petals' ? 200 + (i % 3) * 120 : 0}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}
