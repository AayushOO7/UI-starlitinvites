import { catalogTag } from '@/lib/catalog'

/**
 * After a change in the admin: the site forgets what it knew and reads the shop again. We do it once
 * the answer has gone out, because only then is the change really in the database; a visitor in
 * between would otherwise make the site remember the old price.
 */
export async function refreshSite() {
  try {
    const [{ revalidateTag }, { after }] = await Promise.all([import('next/cache'), import('next/server')])
    after(() => revalidateTag(catalogTag, { expire: 0 }))
  } catch {
    // outside the website (the setup script): there is no page to remake
  }
}

export const refreshHook = async <T extends { doc: unknown; req: { context: Record<string, unknown> } }>({ doc, req }: T) => {
  if (!req.context.quiet) await refreshSite()
  return doc
}
