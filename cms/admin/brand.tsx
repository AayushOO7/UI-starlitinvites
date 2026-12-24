import { StarMark } from '@/components/motifs'

export function AdminLogo() {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 26, fontStyle: 'italic', fontFamily: 'Georgia, serif' }}>
      <span style={{ width: 34, height: 34, display: 'block' }}>
        <StarMark id="admin-logo" />
      </span>
      starlit admin
    </span>
  )
}

export function AdminIcon() {
  return (
    <span style={{ width: 24, height: 24, display: 'block' }}>
      <StarMark id="admin-icon" />
    </span>
  )
}
