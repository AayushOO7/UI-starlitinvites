'use client'

import { ArrowLeft, Check, Lock } from 'lucide-react'
import { Logo } from '@/components/site-header'
import { cn } from '@/lib/utils'

const steps = ['design', 'details', 'pay'] as const
export type FlowStep = (typeof steps)[number] | 'done'

/**
 * The slim header of the ordering flow (checkout → pay → order page): a back link, the logo and
 * the steps design · details · pay. Fewer ways to wander off than the full site nav.
 */
export function FlowHeader({ step, back }: { step: FlowStep; back?: { href: string; label: string; short?: string } }) {
  const at = step === 'done' ? steps.length : steps.indexOf(step)
  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-3 md:px-8">
        <div className="w-24 md:w-40">
          {back && (
            <a href={back.href} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-semibold hover:bg-muted md:px-3">
              <ArrowLeft className="size-4" aria-hidden="true" /> <span className="hidden sm:inline">{back.label}</span>
              <span className="sm:hidden">{back.short ?? back.label}</span>
            </a>
          )}
        </div>
        <Logo className="scale-90" />
        <div className="flex w-24 justify-end md:w-auto">
          <ol aria-label="Steps" className="hidden items-center gap-2 text-sm md:flex">
            {steps.map((s, i) => (
              <li key={s} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden="true" className="h-px w-5 bg-ink/20" />}
                <span aria-current={i === at ? 'step' : undefined} className={cn('inline-flex items-center gap-1.5', i === at ? 'font-semibold' : 'text-muted-foreground')}>
                  {i < at && <Check className="size-4 text-leaf" aria-hidden="true" />}
                  {s}
                </span>
              </li>
            ))}
          </ol>
          {step !== 'done' && (
            <span className="inline-flex min-h-11 items-center gap-1 px-2 text-xs font-semibold text-muted-foreground md:hidden">
              <Lock className="size-3.5" aria-hidden="true" /> {at + 1} of 3
            </span>
          )}
        </div>
      </div>
    </header>
  )
}
