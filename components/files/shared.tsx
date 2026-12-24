'use client'

import { createContext, useContext } from 'react'
import { NameText } from '@/components/look'
import { StarMark } from '@/components/motifs'
import { QrCode } from '@/components/qr-code'
import { eventWords } from '@/lib/event'
import { hostNames, type Draft, type FieldKey, type Template } from '@/lib/templates'
import { cn } from '@/lib/utils'

// Shared by everything that draws a customer's design: the editor preview, the order page, the
// quick look and the real files (files/, made with Remotion). One drawing, so what they see while
// editing is what they download.

export type EditTarget = FieldKey | 'photos' | 'extras' | 'look' | 'dressColors' | 'program' | 'notes'

export type EditProps = { activeField: string | null; onEdit: (target: EditTarget) => void }

export type FaceProps = { template: Template; draft: Draft } & Partial<EditProps>

/** How a file is being drawn. Default: the editor's preview (watermark, tap to edit). */
export type FileMode = {
  /** Only a picture: nothing to tap. */
  plain?: boolean
  /** No watermark. */
  clean?: boolean
  /** The invitation's address, for the QR code. `null`: the order has no Live Invitation, so a small credit instead. */
  link?: string | null
  /** The print with its extra edge and cutting marks (the real PDF). */
  bleed?: boolean
}

export const FileModeContext = createContext<FileMode>({})
export const useFileMode = () => useContext(FileModeContext)

/** A piece of text on the preview that opens its field when tapped. On a real file it's just text. */
export function Editable({
  field,
  activeField,
  onEdit,
  label,
  className,
  children,
}: {
  field: EditTarget
  label: string
  className?: string
  children: React.ReactNode
} & Partial<EditProps>) {
  const { plain } = useFileMode()
  if (plain) return <div className={cn('relative px-1.5', className)}>{children}</div>
  return (
    <button
      type="button"
      onClick={() => onEdit?.(field)}
      aria-label={`Edit ${label}`}
      className={cn(
        'group/edit relative rounded-lg px-1.5 outline-none transition-shadow',
        'hover:outline-1 hover:outline-dashed hover:outline-primary/60 focus-visible:ring-2 focus-visible:ring-primary',
        activeField === field && 'ring-2 ring-primary ring-offset-2 ring-offset-paper',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Watermark() {
  const { clean } = useFileMode()
  if (clean) return null
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex select-none items-center justify-center overflow-hidden">
      <div className="flex -rotate-[24deg] flex-col items-center gap-3">
        {[0, 1, 2].map((i) => (
          <span key={i} className="whitespace-nowrap text-[clamp(1rem,7cqw,2.4rem)] font-semibold uppercase tracking-[0.35em] text-ink/15 mix-blend-multiply">
            preview · starlit invites
          </span>
        ))}
      </div>
    </div>
  )
}

/** Who's inviting, on every format: "together with their parents / Rey & Lorna · Dante & Mila". */
export function Hosts({ template, draft, className, nameClass, ...common }: FaceProps & { className?: string; nameClass?: string }) {
  const names = hostNames(draft)
  if (!names.length) return null
  return (
    <Editable field="hosts" label="who’s inviting" {...common} className={className}>
      <span className="block opacity-70">{eventWords[template.occasion].hostsLine}</span>
      {names.map((n) => (
        <span key={n} className={cn('block font-serif italic', nameClass)}>
          {n}
        </span>
      ))}
    </Editable>
  )
}

const SIZES: [number, string][] = [
  [5.5, 'text-[5.5cqw]'], [6.5, 'text-[6.5cqw]'], [7.5, 'text-[7.5cqw]'], [9, 'text-[9cqw]'], [10, 'text-[10cqw]'], [11, 'text-[11cqw]'], [12, 'text-[12cqw]'], [13.5, 'text-[13.5cqw]'], [15, 'text-[15cqw]'], [18, 'text-[18cqw]'],
]

/** The name in the design's lettering. Its size is in % of the file's width; long names get smaller, so everything always fits. */
export function FileName({ template, draft, script, other, className }: FaceProps & { script: number; other: number; className?: string }) {
  const name = draft.fields.name || 'Your Name'
  const longest = Math.max(...name.split(' ').map((w) => w.length))
  const long = name.length > 24 || longest > 13 ? 0.72 : name.length > 16 || longest > 10 ? 0.82 : 1
  const size = (template.look.name === 'script' ? script : other) * long
  const text = SIZES.reduce((a, b) => (Math.abs(b[0] - size) < Math.abs(a[0] - size) ? b : a))[1]
  return (
    <span className={cn('block text-balance', text, template.look.name === 'script' ? 'pt-[0.1em] leading-[1.05]' : 'leading-[1.08]', className)}>
      <NameText name={name} style={template.look.name} />
    </span>
  )
}

/** The scannable corner, or our small credit when the order has no Live Invitation to open. */
export function LinkMark({ className, creditClass }: { className?: string; creditClass?: string }) {
  const { link } = useFileMode()
  if (link === null) return <Credit className={creditClass} />
  return (
    <span className={cn('block rounded-[1.4cqw] bg-card p-[1.6cqw] text-[oklch(0.2_0.02_20)] shadow-[0_4px_12px_-6px_rgba(0,0,0,0.5)]', className)}>
      <QrCode value={link} />
    </span>
  )
}

export function Credit({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-[1cqw] whitespace-nowrap text-[2.3cqw]', className)}>
      <StarMark id="credit" className="size-[3.4cqw]" /> made with starlitinvites.com
    </span>
  )
}

/** "starlitinvites.com/bea-debut-2027" */
export const shortLink = (link: string) => link.replace(/^https?:\/\//, '')
