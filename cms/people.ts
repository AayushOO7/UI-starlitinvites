import { APIError, type CollectionConfig } from 'payload'
import { owner, ownerField, ownerOrSelf, nobody } from './access'
import { logChange, logDelete } from './changes'
import { twoStepEndpoints } from './two-step'

// People who can open the admin. Customers never have a login.

export const Staff: CollectionConfig = {
  slug: 'staff',
  labels: { singular: 'person', plural: 'people' },
  auth: {
    tokenExpiration: 12 * 60 * 60, // a working day
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    cookies: { sameSite: 'Strict', secure: (process.env.SITE_URL ?? '').startsWith('https://') },
  },
  admin: {
    group: 'people',
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role'],
    description: 'Who can open this admin. Only an owner can add, change or remove people.',
    hideAPIURL: true,
  },
  access: {
    // Signing in shows the code screen; everything behind it is closed until the code is right.
    admin: ({ req }) => !!req.user,
    read: ownerOrSelf,
    create: owner,
    update: ownerOrSelf,
    delete: owner,
    unlock: owner,
    readVersions: nobody,
  },
  endpoints: twoStepEndpoints,
  fields: [
    { name: 'name', label: 'name', type: 'text', required: true, maxLength: 40 },
    {
      name: 'role',
      label: 'role',
      type: 'select',
      required: true,
      defaultValue: 'admin',
      saveToJWT: true,
      options: [
        { value: 'owner', label: 'owner · everything' },
        { value: 'admin', label: 'admin · everything except people' },
      ],
      access: { create: ownerField, update: ownerField },
    },
    {
      name: 'newPhone',
      label: 'lost phone: let them set up two-step login again',
      type: 'checkbox',
      virtual: true,
      access: { create: () => false, read: ownerField, update: ownerField },
      admin: { description: 'Tick and save. They are signed out, and get a new QR code at their next login.' },
    },
  ],
  hooks: {
    beforeOperation: [
      ({ args, operation, req }) => {
        // The very first owner is made with `pnpm admin:owner`, never by whoever opens /admin first.
        if (operation === 'create' && !req.user && !req.context.script) throw new APIError('Make the first owner with: pnpm admin:owner', 403, undefined, true)
        // no email is set up, so a reset link would only end up in the server's log
        if (operation === 'forgotPassword') throw new APIError('Ask an owner for a new password.', 403, undefined, true)
        if (operation === 'update' && args?.data?.password) req.context.newPassword = true
        return args
      },
    ],
    beforeValidate: [
      ({ data, req, operation }) => {
        const password = data?.password
        if ((operation === 'create' || req.context.newPassword) && typeof password === 'string' && password.length < 12) {
          throw new APIError('Use a password of at least 12 characters.', 400, undefined, true)
        }
        return data
      },
    ],
    beforeChange: [
      async ({ data, originalDoc, operation, req }) => {
        if (operation !== 'update') return data
        if (originalDoc.role === 'owner' && data.role && data.role !== 'owner') await keepAnOwner(req.payload, originalDoc.id)
        if (data.newPhone) {
          req.context.newPhone = true
          await req.payload.delete({ collection: 'login-checks', where: { person: { equals: originalDoc.id } }, overrideAccess: true, req })
        }
        return { ...data, newPhone: undefined }
      },
    ],
    beforeDelete: [
      async ({ id, req }) => {
        await keepAnOwner(req.payload, id)
        await req.payload.delete({ collection: 'login-checks', where: { person: { equals: id } }, overrideAccess: true, req })
      },
    ],
    afterChange: [logChange('person')],
    afterDelete: [logDelete('person')],
  },
}

async function keepAnOwner(payload: import('payload').Payload, leaving: number | string) {
  const { totalDocs } = await payload.count({ collection: 'staff', where: { and: [{ role: { equals: 'owner' } }, { id: { not_equals: leaving } }] }, overrideAccess: true })
  const person = await payload.findByID({ collection: 'staff', id: leaving, depth: 0, overrideAccess: true, disableErrors: true })
  if (person?.role === 'owner' && !totalDocs) throw new APIError('There must always be one owner. Make someone else an owner first.', 400, undefined, true)
}
