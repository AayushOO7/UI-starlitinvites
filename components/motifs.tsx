import { cn } from '@/lib/utils'

// Banderitas palette, also used for confetti.
export const flagColors = ['bg-primary', 'bg-foil', 'bg-leaf', 'bg-[oklch(0.62_0.12_250)]', 'bg-[oklch(0.75_0.1_10)]']

export function Banderitas({ count = 28, className }: { count?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn('relative flex justify-between overflow-hidden', className)}>
      <div className="absolute inset-x-0 top-0 h-px bg-ink/40" />
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={cn('flag block h-3.5 w-3 shrink-0 md:h-4 md:w-3.5', flagColors[i % flagColors.length])}
        />
      ))}
    </div>
  )
}

export function CapizWindow({ cols = 4, rows = 3, className }: { cols?: number; rows?: number; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('grid gap-[3px] rounded-md bg-[oklch(0.42_0.06_45)] p-[3px]', className)}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: cols * rows }, (_, i) => (
        <span
          key={i}
          className="aspect-square rounded-[2px] bg-[radial-gradient(circle_at_30%_25%,oklch(0.99_0.01_90),oklch(0.9_0.03_80)_60%,oklch(0.84_0.04_70))]"
        />
      ))}
    </div>
  )
}

export function CapizMark({ className }: { className?: string }) {
  return <CapizWindow cols={2} rows={2} className={cn('size-6 rounded-[5px] p-[2px] gap-[2px]', className)} />
}

// The brand mark: a foil four-point star with a small companion star ("starlit").
// Gradient ids come from useId so several marks can share a page.
export function StarMark({ className, id }: { className?: string; id: string }) {
  const grad = `star-foil-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('size-7 shrink-0', className)}>
      <defs>
        <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'oklch(0.84 0.075 84)' }} />
          <stop offset="0.5" style={{ stopColor: 'var(--foil)' }} />
          <stop offset="1" style={{ stopColor: 'oklch(0.58 0.1 66)' }} />
        </linearGradient>
      </defs>
      <path d="M14 3c.9 8.2 4.3 11.6 12.5 12.5C18.3 16.4 14.9 19.8 14 28c-.9-8.2-4.3-11.6-12.5-12.5C9.7 14.6 13.1 11.2 14 3Z" fill={`url(#${grad})`} />
      <path d="M26 2c.3 2.6 1.4 3.7 4 4-2.6.3-3.7 1.4-4 4-.3-2.6-1.4-3.7-4-4 2.6-.3 3.7-1.4 4-4Z" fill={`url(#${grad})`} />
    </svg>
  )
}

/** A tiny four-point star, used as the eyebrow bullet and as a divider ornament. */
export function Sparkle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 10" aria-hidden="true" className={cn('inline-block size-2.5 shrink-0', className)}>
      <path d="M5 0c.3 3.2 1.8 4.7 5 5-3.2.3-4.7 1.8-5 5-.3-3.2-1.8-4.7-5-5 3.2-.3 4.7-1.8 5-5Z" fill="currentColor" />
    </svg>
  )
}

/** A hairline rule with a sparkle in the middle, between sections. */
export function StarDivider({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('flex items-center justify-center gap-3 text-foil', className)}>
      <span className="h-px w-12 bg-current opacity-50" />
      <Sparkle className="animate-twinkle size-3" />
      <span className="h-px w-12 bg-current opacity-50" />
    </div>
  )
}
