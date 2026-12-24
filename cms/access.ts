import type { Access, FieldAccess, PayloadRequest } from 'payload'

// Who may do what. Owner: everything. Admin (the partner): everything except people's logins.
// A password alone opens nothing: every rule here also needs the 6-digit code of this very login
// (cms/two-step.ts), so there is no way around the code screen.

type Person = { id: number; role?: string; _sid?: string }

const checked = new WeakMap<object, Promise<boolean>>()

/** Has the person behind this request given their 6-digit code since signing in? */
export function passed(req: PayloadRequest): Promise<boolean> {
  const user = req.user as unknown as Person | null
  if (!user?._sid) return Promise.resolve(false)
  let answer = checked.get(user)
  if (!answer) {
    answer = req.payload
      .find({ collection: 'login-checks', where: { person: { equals: user.id } }, limit: 1, depth: 0, pagination: false, overrideAccess: true })
      .then(({ docs: [d] }) => !!d?.confirmed && Array.isArray(d.sessions) && d.sessions.includes(user._sid!))
    checked.set(user, answer)
  }
  return answer
}

export const staff: Access = ({ req }) => passed(req)
export const owner: Access = async ({ req }) => (req.user as unknown as Person | null)?.role === 'owner' && (await passed(req))
export const ownerField: FieldAccess = ({ req }) => owner({ req }) as Promise<boolean>
export const nobody: Access = () => false
/** Owners reach everyone, others only themselves. */
export const ownerOrSelf: Access = async ({ req }) => {
  if (!(await passed(req))) return false
  const user = req.user as unknown as Person
  return user.role === 'owner' || { id: { equals: user.id } }
}
