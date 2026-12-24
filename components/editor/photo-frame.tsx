'use client'

import { useRef, useState } from 'react'
import { ImagePlus, Loader2, Minus, Move, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { Art, artLabels, type ArtKind } from '@/components/art'
import type { DraftPhoto, FrameDef } from '@/lib/templates'
import { cn } from '@/lib/utils'

// Photo frames for the editor (FR-10). Photos are compressed on the phone before they're kept
// (max 1600 px JPEG), then positioned inside the frame: drag to pan, zoom 1–3×. The same
// <ShapedPhoto> draws them in the preview, so what you set is what guests see.

const MAX_EDGE = 1600

/** Compress on the device. Throws a friendly message if the browser can't read the file. */
export async function compressPhoto(file: File): Promise<string> {
  const heic = /heic|heif/i.test(file.type) || /\.hei[cf]$/i.test(file.name)
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error(
      heic
        ? 'This iPhone photo (HEIC) can’t be opened here. Take a screenshot of it, or set your camera to “Most Compatible”, then try again.'
        : 'We couldn’t open this photo. Try a JPG or PNG.',
    )
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.82)
}

/** How far the photo may pan (in % of the frame) at a zoom level, so the frame stays covered. */
export const panLimit = (zoom: number) => ((zoom - 1) / (2 * zoom)) * 100
const clamp = (v: number, lim: number) => Math.max(-lim, Math.min(lim, v))

const shapeClass: Record<FrameDef['shape'], string> = {
  arch: 'aspect-[4/5] rounded-t-full rounded-b-2xl',
  circle: 'aspect-square rounded-full',
  capiz: 'aspect-[4/5] rounded-md',
  rect: 'aspect-[4/5] rounded-2xl',
}

export function ShapedPhoto({
  shape,
  photo,
  className,
  style,
  initial,
  children,
}: {
  shape: FrameDef['shape']
  photo: DraftPhoto | null
  className?: string
  style?: React.CSSProperties
  /** For the monogram artwork. */
  initial?: string
  children?: React.ReactNode
}) {
  const isArt = Boolean(photo?.art && !photo.src)
  return (
    <div className={cn('relative overflow-hidden bg-muted', shapeClass[shape], className)} style={style}>
      {isArt && photo?.art && <Art kind={photo.art} initial={initial} />}
      {photo?.src && (
        // eslint-disable-next-line @next/next/no-img-element -- device photos are data URLs
        <img
          src={photo.src}
          alt=""
          draggable={false}
          className="absolute inset-0 size-full select-none object-cover"
          style={{ transform: `scale(${photo.zoom}) translate(${photo.x}%, ${photo.y}%)` }}
        />
      )}
      {shape === 'capiz' && !isArt && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,oklch(0.42_0.06_45)_3px,transparent_3px),linear-gradient(0deg,oklch(0.42_0.06_45)_3px,transparent_3px)] bg-[length:33.4%_25%] bg-[position:-1.5px_-1.5px] ring-4 ring-inset ring-[oklch(0.42_0.06_45)]"
        />
      )}
      {children}
    </div>
  )
}

type Status = { state: 'idle' } | { state: 'compressing' } | { state: 'error'; message: string }

export function PhotoEditor({
  frames,
  photos,
  onChange,
  errorKeys,
  art,
  initial,
}: {
  frames: FrameDef[]
  photos: Record<string, DraftPhoto | null>
  onChange: (id: string, photo: DraftPhoto | null) => void
  errorKeys: string[]
  /** The template's artwork per frame (what "back to the artwork" restores). */
  art: Record<string, ArtKind>
  initial: string
}) {
  const [active, setActive] = useState(frames[0].id)
  const [status, setStatus] = useState<Record<string, Status>>({})
  const inputRef = useRef<HTMLInputElement>(null)
  const dragRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null)
  const frame = frames.find((f) => f.id === active)!
  const photo = photos[active]
  const hasPhoto = Boolean(photo?.src)
  const frameArt = art[active]
  const st = status[active] ?? { state: 'idle' }

  const pick = async (file: File | undefined) => {
    if (!file) return
    const id = active
    setStatus((s) => ({ ...s, [id]: { state: 'compressing' } }))
    try {
      const [src] = await Promise.all([compressPhoto(file), new Promise((r) => setTimeout(r, 500))])
      onChange(id, { src, zoom: 1, x: 0, y: 0 })
      setStatus((s) => ({ ...s, [id]: { state: 'idle' } }))
    } catch (e) {
      setStatus((s) => ({ ...s, [id]: { state: 'error', message: (e as Error).message } }))
    }
  }

  const setZoom = (z: number) => {
    if (!photo?.src) return
    const zoom = Math.max(1, Math.min(3, Math.round(z * 10) / 10))
    const lim = panLimit(zoom)
    onChange(active, { ...photo, zoom, x: clamp(photo.x, lim), y: clamp(photo.y, lim) })
  }

  return (
    <div>
      {/* frame picker */}
      <ul className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Photo frames">
        {frames.map((f) => {
          const p = photos[f.id]
          const hasError = errorKeys.includes(`photo:${f.id}`)
          return (
            <li key={f.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setActive(f.id)}
                aria-pressed={active === f.id}
                className={cn(
                  'flex w-[4.5rem] flex-col items-center gap-1.5 rounded-2xl p-1.5 text-[0.7rem] transition-colors',
                  active === f.id ? 'bg-ink text-paper' : 'hover:bg-muted',
                  hasError && active !== f.id && 'ring-2 ring-primary',
                )}
              >
                <ShapedPhoto shape={f.shape} photo={p} initial={initial} className="w-full">
                  {!p && <ImagePlus className="absolute inset-0 m-auto size-5 text-muted-foreground" aria-hidden="true" />}
                </ShapedPhoto>
                <span className="leading-tight">
                  {f.label}
                  {f.required && <span aria-label="required"> *</span>}
                </span>
                <span className={cn('text-[0.6rem] leading-none', active === f.id ? 'text-paper/70' : 'text-muted-foreground')}>
                  {p?.src ? 'your photo' : p?.art ? 'artwork' : 'empty'}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {/* the active frame: drag to position, zoom */}
      <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,15rem)_1fr] sm:items-start">
        <div className="mx-auto w-full max-w-[15rem]">
          <ShapedPhoto
            shape={frame.shape}
            photo={photo}
            initial={initial}
            className={cn('w-full touch-none', hasPhoto && 'cursor-grab active:cursor-grabbing', errorKeys.includes(`photo:${active}`) && 'ring-2 ring-primary ring-offset-2')}
          >
            {photo?.src && (
              <div
                className="absolute inset-0"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  dragRef.current = { x: e.clientX, y: e.clientY, px: photo.x, py: photo.y }
                }}
                onPointerMove={(e) => {
                  const start = dragRef.current
                  if (!start) return
                  const rect = e.currentTarget.getBoundingClientRect()
                  const lim = panLimit(photo.zoom)
                  const x = clamp(start.px + ((e.clientX - start.x) / rect.width) * (100 / photo.zoom), lim)
                  const y = clamp(start.py + ((e.clientY - start.y) / rect.height) * (100 / photo.zoom), lim)
                  onChange(active, { ...photo, x, y })
                }}
                onPointerUp={() => (dragRef.current = null)}
                onPointerCancel={() => (dragRef.current = null)}
              />
            )}
            {!hasPhoto && photo?.art && (
              <span className="pointer-events-none absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-ink/75 px-2.5 py-1 text-[0.7rem] font-semibold text-paper">
                design artwork · animated
              </span>
            )}
            {st.state === 'compressing' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-paper/80 text-sm" role="status">
                <Loader2 className="size-6 motion-safe:animate-spin" aria-hidden="true" />
                compressing…
              </div>
            )}
            {!photo && st.state !== 'compressing' && (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground"
              >
                <ImagePlus className="size-7" aria-hidden="true" />
                add a photo
              </button>
            )}
          </ShapedPhoto>
        </div>

        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            {hasPhoto ? (
              <span className="inline-flex items-center gap-1.5">
                <Move className="size-4" aria-hidden="true" /> drag the photo to position it
              </span>
            ) : photo?.art ? (
              <>
                This frame shows the design’s <span className="font-semibold text-ink">{artLabels[photo.art]}</span> artwork. Keep it, or use
                your own photo.
              </>
            ) : (
              'JPG, PNG or iPhone photos. We shrink them on your phone first.'
            )}
          </p>

          {photo?.src && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoom(photo.zoom - 0.2)}
                className="inline-flex size-11 items-center justify-center rounded-full border border-ink/20"
              >
                <Minus className="size-4" aria-hidden="true" />
                <span className="sr-only">Zoom out</span>
              </button>
              <label className="flex-1">
                <span className="sr-only">Zoom</span>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={photo.zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full accent-[var(--primary)]"
                />
              </label>
              <button
                type="button"
                onClick={() => setZoom(photo.zoom + 0.2)}
                className="inline-flex size-11 items-center justify-center rounded-full border border-ink/20"
              >
                <Plus className="size-4" aria-hidden="true" />
                <span className="sr-only">Zoom in</span>
              </button>
            </div>
          )}

          {st.state === 'error' && (
            <p role="alert" className="rounded-xl bg-primary/10 px-3 py-2.5 text-sm text-primary">
              {st.message}
            </p>
          )}
          {errorKeys.includes(`photo:${active}`) && st.state !== 'error' && (
            <p role="alert" className="text-sm text-primary">
              This frame needs a photo or the design’s artwork.
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-paper"
            >
              {hasPhoto ? <RefreshCw className="size-4" aria-hidden="true" /> : <ImagePlus className="size-4" aria-hidden="true" />}
              {hasPhoto ? 'replace photo' : 'use my photo'}
            </button>
            {frameArt && (hasPhoto || !photo) && (
              <button
                type="button"
                onClick={() => onChange(active, { src: '', art: frameArt, zoom: 1, x: 0, y: 0 })}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/20 px-4 text-sm font-semibold"
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                {photo ? 'back to the artwork' : 'use the artwork'}
              </button>
            )}
            {photo && !frame.required && (
              <button
                type="button"
                onClick={() => onChange(active, null)}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/20 px-4 text-sm font-semibold"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                remove
              </button>
            )}
          </div>
          <input
            ref={inputRef}
            type="file"
            aria-label="Choose a photo"
            accept="image/jpeg,image/png,image/heic,image/heif,.heic,.heif"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              pick(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>
      </div>
    </div>
  )
}
