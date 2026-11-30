'use client'

import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

type BottomSheetProps = {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
}

export function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[88dvh] w-full max-w-none overflow-y-auto rounded-t-[1.75rem] bg-card p-0 text-foreground shadow-2xl backdrop:bg-ink/55 backdrop:backdrop-blur-[2px] open:animate-in open:slide-in-from-bottom open:duration-300 md:inset-0 md:m-auto md:h-fit md:max-w-lg md:rounded-[1.75rem] md:open:zoom-in-95 md:open:slide-in-from-bottom-0"
    >
      <div className="px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 md:px-7 md:pt-6">
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-border md:hidden" aria-hidden="true" />
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-serif text-2xl leading-tight text-balance">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="-mr-2 -mt-1 inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-muted"
          >
            <X className="size-5" aria-hidden="true" />
            <span className="sr-only">Close</span>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
