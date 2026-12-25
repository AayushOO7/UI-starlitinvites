import { useLayoutEffect, useRef, useState } from 'react'
import { Composition, continueRender, delayRender, Html5Audio, Still, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { ImageFace, PrintFace } from '@/components/files/faces'
import { ReelFrame, reelSeconds } from '@/components/files/reel'
import { scrub } from '@/components/files/scrub'
import { FileModeContext } from '@/components/files/shared'
import { themeStyle } from '@/lib/invitations'
import { getTemplate, newDraft, normalizeDraft, paletteOf, type Draft, type Template } from '@/lib/templates'

export type FileOrder = {
  design: string
  /** The customer's words, look and photos. `null`: the design's own sample. */
  draft: Draft | null
  /** The invitation's address for the QR code; `null` when the order has no Live Invitation. */
  link: string | null
  /** The design as it was on the day of the order. Without it: the design as it is now. */
  template?: Template
}

type Kind = 'feed' | 'story' | 'reel' | 'print'

const fps = 30
const fonts = ['italic 400 40px Fraunces', '400 40px Fraunces', '900 40px Fraunces', '400 40px "Pinyon Script"', '400 40px "Hanken Grotesk"', '600 40px "Hanken Grotesk"']

function File({ kind, design, draft, link, template: ordered }: FileOrder & { kind: Kind }) {
  const template = ordered ?? getTemplate(design)
  if (!template) throw new Error(`No design called "${design}"`)
  const d = draft ? normalizeDraft(template, draft) : newDraft(template)
  const face = { template, draft: d }

  // Wait for the fonts and the customer's photo: a picture taken too early would miss them.
  const [wait] = useState(() => delayRender('fonts and photos'))
  const root = useRef<HTMLDivElement>(null)
  const frame = useCurrentFrame()
  const { fps: rate } = useVideoConfig()
  const seconds = kind === 'reel' ? frame / rate : 2
  const known = useRef(new Set<Animation>())
  useLayoutEffect(() => {
    const words = Object.values(d.fields).join('')
    const photos = [...(root.current?.querySelectorAll('img') ?? [])].map((img) => img.decode())
    Promise.all([...fonts.map((f) => document.fonts.load(f, `₱ñ&${words}`)), ...photos]).then(async () => {
      // Remotion shows the page a moment after it is made, and only then do its animations exist.
      // Without this, the first picture of every worker would show the opening instead of its own moment.
      for (let i = 0; i < 40 && !root.current?.getAnimations({ subtree: true }).length; i++) await new Promise(requestAnimationFrame)
      if (root.current) scrub(root.current, seconds, known.current)
      // Paper doesn't twinkle: everything at rest and at full strength.
      if (kind === 'print') known.current.forEach((a) => a.cancel())
      continueRender(wait)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per page
  }, [])

  // Our artwork moves by itself in a browser. Here every frame puts it at its exact moment.
  useLayoutEffect(() => {
    if (root.current) scrub(root.current, seconds, known.current)
  }, [seconds])

  return (
    <FileModeContext.Provider value={{ plain: true, clean: true, link, bleed: kind === 'print' }}>
      <div ref={root} className="absolute inset-0" style={themeStyle(paletteOf(template, d).theme)}>
        {kind === 'feed' && <ImageFace {...face} className="w-full" />}
        {kind === 'story' && <ImageFace {...face} story className="w-full" />}
        {kind === 'print' && <PrintFace {...face} />}
        {kind === 'reel' && (
          <>
            <ReelFrame {...face} />
            <Html5Audio src={staticFile('waltz.mp3')} />
          </>
        )}
      </div>
    </FileModeContext.Provider>
  )
}

const kinds = {
  Feed: (p: FileOrder) => <File {...p} kind="feed" />,
  Story: (p: FileOrder) => <File {...p} kind="story" />,
  Reel: (p: FileOrder) => <File {...p} kind="reel" />,
  Print: (p: FileOrder) => <File {...p} kind="print" />,
}

/**
 * Pages are laid out at phone size (360 wide) and exported at 3×, so hairlines, stars and spacing
 * have the same proportions as in the editor. The print is laid out in real inches.
 */
export function Root() {
  const defaultProps: FileOrder = { design: 'capiz-at-dusk', draft: null, link: 'https://starlitinvites.com/bea-debut-2027' }
  return (
    <>
      <Still id="feed" component={kinds.Feed} width={360} height={450} defaultProps={defaultProps} />
      <Still id="story" component={kinds.Story} width={360} height={640} defaultProps={defaultProps} />
      <Composition id="reel" component={kinds.Reel} width={360} height={640} fps={fps} durationInFrames={reelSeconds * fps} defaultProps={defaultProps} />
      <Still id="print" component={kinds.Print} width={576} height={768} defaultProps={defaultProps} />
    </>
  )
}
