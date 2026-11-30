// A decorative, fake QR code (21×21 with the three finder squares). Real codes come with renders.
export function QrCode() {
  const size = 21
  const finder = (x: number, y: number) => {
    const inBox = (ox: number, oy: number) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7
    const ring = (ox: number, oy: number) => {
      const dx = x - ox
      const dy = y - oy
      return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4)
    }
    if (inBox(0, 0)) return ring(0, 0) ? 1 : 0
    if (inBox(14, 0)) return ring(14, 0) ? 1 : 0
    if (inBox(0, 14)) return ring(0, 14) ? 1 : 0
    return -1
  }
  const cells: { x: number; y: number }[] = []
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const f = finder(x, y)
      const on = f === -1 ? (x * 7 + y * 13 + x * y * 3) % 5 < 2 : f === 1
      if (on) cells.push({ x, y })
    }
  }
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="size-full" aria-hidden="true">
      {cells.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width="1" height="1" fill="currentColor" />
      ))}
    </svg>
  )
}
