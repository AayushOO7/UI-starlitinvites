import { AlertCircle, Check, Loader2 } from 'lucide-react'
import type { SlugState } from '@/lib/orders'
import { cn } from '@/lib/utils'

/** The invitation's link, checked while typing (FR-23). Used at checkout and when upgrading. */
export function SlugField({ value, onChange, state, error }: { value: string; onChange: (v: string) => void; state: SlugState; error?: string }) {
  const bad = state.kind === 'taken' || state.kind === 'reserved' || state.kind === 'invalid'
  return (
    <div className="mt-4">
      <label htmlFor="co-slug" className="sr-only">
        your invitation link
      </label>
      <div
        className={cn(
          'flex min-h-13 items-center overflow-hidden rounded-2xl border bg-card transition-colors focus-within:border-ink',
          bad || error ? 'border-primary' : state.kind === 'available' ? 'border-leaf/60' : 'border-ink/15',
        )}
      >
        <span className="flex shrink-0 items-center self-stretch whitespace-nowrap bg-muted/60 pl-3.5 pr-1 text-sm text-muted-foreground">starlitinvites.com/</span>
        <input
          id="co-slug"
          value={value}
          onChange={(e) => onChange(e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').slice(0, 40))}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={bad}
          aria-describedby="co-slug-status"
          className="h-13 min-w-0 flex-1 bg-transparent pl-1 pr-3 font-semibold outline-none"
        />
        <span className="pr-4">
          {state.kind === 'checking' && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />}
          {state.kind === 'available' && <Check className="size-4 text-leaf" aria-hidden="true" />}
          {bad && <AlertCircle className="size-4 text-primary" aria-hidden="true" />}
        </span>
      </div>
      <p id="co-slug-status" role="status" className="mt-2 min-h-6 text-sm">
        {state.kind === 'checking' && <span className="text-muted-foreground">checking…</span>}
        {state.kind === 'available' && <span className="font-semibold text-leaf">available ✓ it’s yours once you pay</span>}
        {state.kind === 'taken' && (
          <span className="text-primary">
            taken. try{' '}
            <button type="button" onClick={() => onChange(state.suggestion)} className="inline-flex min-h-6 items-center gap-1 font-semibold underline underline-offset-4">
              {state.suggestion}
            </button>
          </span>
        )}
        {state.kind === 'reserved' && <span className="text-primary">that word is saved for our own pages. Try another.</span>}
        {state.kind === 'invalid' && <span className="text-primary">{state.reason}</span>}
      </p>
    </div>
  )
}
