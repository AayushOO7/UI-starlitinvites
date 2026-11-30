import { ImageResponse } from 'next/og'

// Home-screen icon: the 2×2 capiz mark on warm paper, generated at build time.
export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

const pearl = 'radial-gradient(circle at 30% 25%, #fdfaf2, #ece0cb 60%, #dcc8aa)'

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
          background: '#f4ece0',
        }}
      >
        <div
          style={{
            width: 120,
            height: 120,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            padding: 8,
            borderRadius: 24,
            background: '#6b4934',
          }}
        >
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ width: 48, height: 48, borderRadius: 8, backgroundImage: pearl }} />
          ))}
        </div>
      </div>
    ),
    size,
  )
}
