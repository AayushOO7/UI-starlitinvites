import type { CollectionConfig, Field } from 'payload'
import { nobody, staff } from './access'

// Orders, the invitations they made and the guests' replies. Section 2 only makes the place for them:
// checkout fills it from Section 3 and guests from Section 5. Until then nothing can be written here.

/** docs/functional-requirements.md §7 */
export const orderStates = ['pending_payment', 'awaiting_verification', 'rejected', 'expired', 'paid', 'rendering', 'render_failed', 'delivered', 'refunded'] as const

const closed = { read: staff, create: nobody, update: nobody, delete: nobody }
const words = (name: string) => name.replace(/([A-Z])/g, ' $1').toLowerCase()
const f = (name: string, type: 'text' | 'number' | 'date' | 'checkbox' | 'json' | 'textarea', more: object = {}): Field => ({ name, label: words(name), type, ...more }) as Field

export const Orders: CollectionConfig = {
  slug: 'orders',
  labels: { singular: 'order', plural: 'orders' },
  admin: { group: 'orders', useAsTitle: 'code', defaultColumns: ['code', 'status', 'customerName', 'total', 'createdAt'], listSearchableFields: ['code', 'customerName', 'mobile', 'gcashReference'], description: 'Orders arrive here when checkout is connected (Section 3).', hideAPIURL: true },
  defaultSort: '-createdAt',
  access: closed,
  fields: [
    f('code', 'text', { required: true, unique: true, index: true }),
    f('token', 'text', { required: true, unique: true, index: true, hidden: true }),
    { name: 'status', type: 'select', required: true, index: true, defaultValue: 'pending_payment', options: [...orderStates] },
    { name: 'design', type: 'relationship', relationTo: 'designs', required: true },
    { name: 'product', type: 'select', required: true, options: ['complete', 'live', 'image', 'reel'] },
    f('rsvpPlus', 'checkbox', { defaultValue: false }),
    f('total', 'number', { required: true, min: 0 }),
    f('prices', 'json', { required: true, admin: { description: 'The price list on the day of the order.' } }),
    f('customerName', 'text', { required: true, index: true }),
    f('mobile', 'text', { required: true, index: true }),
    f('email', 'text'),
    f('details', 'json', { required: true, admin: { description: 'What the customer filled in.' } }),
    f('gcashReference', 'text', { unique: true }),
    f('amountReceived', 'number', { min: 0 }),
    f('rejectReason', 'textarea'),
    f('paidTapAt', 'date'),
    f('paidAt', 'date'),
    f('deliveredAt', 'date'),
    f('fixesUsed', 'number', { defaultValue: 0, min: 0 }),
    f('cameFrom', 'text', { admin: { description: 'The ad or invitation that brought them.' } }),
  ],
}

export const Invitations: CollectionConfig = {
  slug: 'invitations',
  labels: { singular: 'invitation', plural: 'invitations' },
  admin: { group: 'orders', useAsTitle: 'slug', defaultColumns: ['slug', 'published', 'archiveAt'], description: 'Live Invitations customers ordered.', hideAPIURL: true },
  access: closed,
  fields: [
    f('slug', 'text', { required: true, unique: true, index: true }),
    { name: 'order', type: 'relationship', relationTo: 'orders', required: true, index: true },
    f('details', 'json', { required: true }),
    f('published', 'checkbox', { defaultValue: false }),
    f('password', 'text', { hidden: true }),
    f('rsvpOpen', 'checkbox', { defaultValue: true }),
    f('rsvpBy', 'date'),
    f('archiveAt', 'date'),
  ],
}

export const Replies: CollectionConfig = {
  slug: 'replies',
  labels: { singular: 'reply', plural: 'replies' },
  admin: { group: 'orders', useAsTitle: 'name', defaultColumns: ['name', 'answer', 'grownUps', 'kids', 'invitation'], description: 'What guests answered.', hideAPIURL: true },
  defaultSort: '-createdAt',
  access: closed,
  fields: [
    { name: 'invitation', type: 'relationship', relationTo: 'invitations', required: true, index: true },
    f('name', 'text', { required: true, maxLength: 60 }),
    { name: 'answer', type: 'select', required: true, options: ['yes', 'maybe', 'no'] },
    f('grownUps', 'number', { required: true, min: 0 }),
    f('kids', 'number', { defaultValue: 0, min: 0 }),
    f('message', 'textarea', { maxLength: 300 }),
    f('consentAt', 'date', { required: true }),
    f('addedByHost', 'checkbox', { defaultValue: false }),
  ],
}
