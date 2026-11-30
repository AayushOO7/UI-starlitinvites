import { ImageResponse } from 'next/og'

// Home-screen icon: the foil star mark on ink, generated at build time.
export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#291817',
        }}
      >
        <svg width="120" height="120" viewBox="0 0 32 32">
          <defs>
            <linearGradient id="foil" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#e3c78f" />
              <stop offset="0.5" stopColor="#c5944f" />
              <stop offset="1" stopColor="#9d6d33" />
            </linearGradient>
          </defs>
          <path d="M14 3c.9 8.2 4.3 11.6 12.5 12.5C18.3 16.4 14.9 19.8 14 28c-.9-8.2-4.3-11.6-12.5-12.5C9.7 14.6 13.1 11.2 14 3Z" fill="url(#foil)" />
          <path d="M26 2c.3 2.6 1.4 3.7 4 4-2.6.3-3.7 1.4-4 4-.3-2.6-1.4-3.7-4-4 2.6-.3 3.7-1.4 4-4Z" fill="url(#foil)" />
        </svg>
      </div>
    ),
    size,
  )
}
