import { CreateButton } from '@/components/create-sheet'
import { prices } from '@/lib/pricing'

export function StickyCta() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-paper/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md md:hidden">
      <div className="flex items-center gap-3">
        <p className="shrink-0 text-xs leading-tight text-muted-foreground">
          complete set
          <span className="block font-serif text-xl text-foreground">₱{prices.complete}</span>
        </p>
        <CreateButton className="flex-1">create yours</CreateButton>
      </div>
    </div>
  )
}
