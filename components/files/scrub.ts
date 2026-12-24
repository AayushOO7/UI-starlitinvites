/**
 * Puts every animation inside `root` at an exact moment, and holds it there. This is how a video is
 * made from the same artwork the browser animates by itself: one still per frame, always the same.
 * Starts and delays count, so an animation that begins at 5 s hasn't started at 4 s.
 */
export function scrub(root: Element | Document, seconds: number, known: Set<Animation> = new Set()) {
  const now = root instanceof Document ? root.getAnimations() : root.getAnimations({ subtree: true })
  for (const a of now) known.add(a)
  for (const a of known) {
    a.pause()
    a.currentTime = seconds * 1000
  }
  return known
}
