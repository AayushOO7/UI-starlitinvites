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
