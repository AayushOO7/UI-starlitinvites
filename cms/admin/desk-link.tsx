/** On an order in the lists: the way to the screen where its payment is confirmed. */
export function DeskLink({ data }: { data?: { code?: string } }) {
  return data?.code ? (
    <a className="desk-open" href={`/admin/payments?q=${encodeURIComponent(data.code)}`}>
      open {data.code} in payments
    </a>
  ) : null
}

type Drafted = { fields?: Record<string, string>; palette?: string; photos?: Record<string, { src?: string } | null> }
/** The customer's invitation in words and pictures, instead of the raw data. */
export function DraftLines({ data }: { data?: { details?: Drafted } }) {
  const { fields = {}, palette, photos = {} } = data?.details ?? {}
  const lines = [
    ['name', fields.name], ['line', fields.line], ['hosts', [fields.hosts, fields.hosts2].filter(Boolean).join(' · ')],
    ['when', [fields.date, fields.time].filter(Boolean).join(' · ')], ['where', fields.venue], ['message', fields.message], ['dress code', fields.dressCode], ['colours', palette?.replace(/-/g, ' ')],
  ].filter(([, v]) => v)
  const own = Object.values(photos).filter((p) => p?.src)
  if (!lines.length) return null
  return (
    <section className="desk-draft" aria-label="their invitation">
      <h2>their invitation</h2>
      <dl>
        {lines.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {/* eslint-disable-next-line @next/next/no-img-element -- private photos, shown to staff as they are */}
      {own.map((p) => <img key={p!.src} src={p!.src} alt="their photo" loading="lazy" />)}
    </section>
  )
}
