import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Editor } from '@/components/editor/editor'
import { OrderNotFound } from '@/components/order/not-found'
import { fileKinds } from '@/lib/orders'
import { getOrder, takesOrders } from '@/lib/orders-server'

// Changing the words on finished files at /o/<private link>/fix (FR-34): the same editor, opened with
// what they ordered, on the design as it was that day.

export const metadata: Metadata = { title: 'change your files · starlit invites', robots: { index: false, follow: false } }

type Props = { params: Promise<{ orderToken: string }> }

export default async function Page({ params }: Props) {
  const link = (await params).orderToken
  const real = takesOrders() ? await getOrder(link) : null
  if (!real) return <OrderNotFound />
  const { order } = real
  if (order.status !== 'delivered' || order.remaking || order.extra || !fileKinds(order.product).length) redirect(`/o/${link}`)
  return <Editor template={real.template} fix={real} />
}
