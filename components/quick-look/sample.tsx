'use client'

import { useEffect } from 'react'
import { LiveInvitation } from '@/components/live-invitation/live-invitation'
import type { InvitationConfig } from '@/lib/invitations'

export function Sample({ config }: { config: InvitationConfig }) {
  // Escape pressed inside the frame closes the quick look around it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && window.parent !== window) window.parent.postMessage('starlit:close-look', window.location.origin)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return <LiveInvitation config={config} forceState="preview" sample />
}
