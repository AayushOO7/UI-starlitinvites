import { notFound } from 'next/navigation'

// Any deeper address that no page answers, e.g. /bea-debut-2027/photos: our own "page not found".
export default function Missing() {
  notFound()
}
