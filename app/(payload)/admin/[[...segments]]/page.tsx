import config from '@payload-config'
import { generatePageMetadata, RootPage } from '@payloadcms/next/views'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { importMap } from '../importMap.js'

type Args = { params: Promise<{ segments: string[] }>; searchParams: Promise<{ [key: string]: string | string[] }> }

export const generateMetadata = async ({ params, searchParams }: Args): Promise<Metadata> =>
  process.env.DATABASE_URL ? { ...(await generatePageMetadata({ config, params, searchParams })), robots: { index: false, follow: false } } : {}

export default function AdminPage({ params, searchParams }: Args) {
  if (!process.env.DATABASE_URL) notFound()
  return RootPage({ config, params, searchParams, importMap })
}
