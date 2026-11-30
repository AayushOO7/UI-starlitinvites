import { cn } from '@/lib/utils'

export function SectionHeading({
  eyebrow,
  title,
  children,
  id,
  className,
  tone = 'light',
}: {
  eyebrow: string
  title: React.ReactNode
  children?: React.ReactNode
  id?: string
  className?: string
  tone?: 'light' | 'dark'
}) {
  return (
    <div className={cn('max-w-2xl', className)}>
      <p
        className={cn(
          'mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em]',
          tone === 'light' ? 'text-primary' : 'text-foil',
        )}
      >
        <span className="inline-block size-1.5 rotate-45 bg-current" aria-hidden="true" />
        {eyebrow}
      </p>
      <h2
        id={id}
        className="font-serif text-[2.35rem] leading-[1.02] tracking-tight text-balance md:text-6xl"
        style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
      >
        {title}
      </h2>
      {children && (
        <p
          className={cn(
            'mt-4 text-base leading-relaxed text-pretty md:text-lg',
            tone === 'light' ? 'text-muted-foreground' : 'text-paper/70',
          )}
        >
          {children}
        </p>
      )}
    </div>
  )
}
