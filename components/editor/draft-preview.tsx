'use client'

import { useEffect, useState } from 'react'
import { LiveInvitation } from '@/components/live-invitation/live-invitation'
import type { Draft, Template } from '@/lib/templates'
import { draftKey, draftToInvitation, newDraft, normalizeDraft } from '@/lib/templates'

/** Reads the draft saved on this device and shows it as the real Live Invitation, in preview mode. */
export function DraftPreview({ template }: { template: Template }) {
  const [draft, setDraft] = useState<Draft | null>(null)

  useEffect(() => {
    let d = newDraft(template)
    try {
      const raw = localStorage.getItem(draftKey(template.slug))
      if (raw) d = normalizeDraft(template, JSON.parse(raw))
    } catch {}
    setDraft(d)
  }, [template])

  if (!draft) return <div className="min-h-dvh bg-paper" />
  return <LiveInvitation config={draftToInvitation(template, draft)} forceState="preview" />
}
