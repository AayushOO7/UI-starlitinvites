import type { CollectionConfig, Field, GlobalConfig } from 'payload'
import { nobody, staff } from './access'
import { stateWords } from '@/lib/orders'
import { logChange, logGlobal } from './changes'

// Orders, their payments, the invitations they made, customers' photos and Custom Touch requests.
// None of it can be changed through the admin's lists or API: orders only move through cms/till.ts,
// which checks every step. Guests' replies stay empty until Section 5.

/** docs/functional-requirements.md §7 */
export const orderStates = ['pending_payment', 'awaiting_verification', 'rejected', 'expired', 'paid', 'rendering', 'render_failed', 'delivered', 'refunded'] as const

const closed = { read: staff, create: nobody, update: nobody, delete: nobody }
const words = (name: string) => name.replace(/([A-Z])/g, ' $1').toLowerCase()
const f = (name: string, type: 'text' | 'number' | 'date' | 'checkbox' | 'json' | 'textarea', more: object = {}): Field => ({ name, label: words(name), type, ...(type === 'date' && { admin: { date: { pickerAppearance: 'dayAndTime' } } }), ...more }) as Field
/** The raw draft and price list are for the server; people read `draftLines`. */
const raw = { admin: { disabled: true } }
const draftLines: Field = { name: 'draft', type: 'ui', admin: { components: { Field: '/cms/admin/desk-link#DraftLines' } } }

export const Orders: CollectionConfig = {
  slug: 'orders',
  labels: { singular: 'order', plural: 'orders' },
  admin: {
    group: 'orders',
    useAsTitle: 'code',
    defaultColumns: ['code', 'status', 'customerName', 'total', 'createdAt'],
    listSearchableFields: ['code', 'customerName', 'mobile', 'slug'],
    description: 'Every order, to look things up. To confirm a payment, use “payments” in the menu.',
    hideAPIURL: true,
  },
  defaultSort: '-createdAt',
  access: closed,
  hooks: { afterChange: [logChange('order')] },
  fields: [
    { name: 'desk', type: 'ui', admin: { components: { Field: '/cms/admin/desk-link#DeskLink' } } },
    f('code', 'text', { required: true, unique: true, index: true }),
    f('token', 'text', { required: true, unique: true, index: true, hidden: true }),
    { name: 'status', type: 'select', required: true, index: true, defaultValue: 'pending_payment', options: orderStates.map((value) => ({ value, label: stateWords[value] })) },
    { name: 'design', type: 'relationship', relationTo: 'designs', required: true },
    { name: 'product', type: 'select', required: true, options: ['complete', 'live', 'image', 'reel'] },
    f('rsvpPlus', 'checkbox', { defaultValue: false }),
    f('slug', 'text', { index: true, label: 'invitation link' }),
    f('total', 'number', { required: true, min: 0 }),
    f('received', 'number', { required: true, defaultValue: 0, min: 0, label: 'money received' }),
    f('prices', 'json', { required: true, ...raw }), // the price list on the day of the order
    f('customerName', 'text', { required: true, index: true }),
    f('mobile', 'text', { required: true, index: true }),
    f('email', 'text'),
    draftLines,
    f('details', 'json', { required: true, ...raw }),
    f('rejectReason', 'textarea', { label: 'why the payment wasn’t confirmed' }),
    f('expiresAt', 'date', { index: true }),
    f('consentAt', 'date', { required: true, label: 'agreed to the terms at' }),
    f('paidTapAt', 'date', { label: 'said “I’ve paid” at' }),
    f('paidAt', 'date', { label: 'payment confirmed at' }),
    f('deliveredAt', 'date'),
    f('fixesUsed', 'number', { defaultValue: 0, min: 0 }),
    // A ₱49 re-render or an upgrade is a small order of its own, with its own code and payment.
    { name: 'extra', type: 'select', options: ['rerender', 'upgrade'], label: 'extra for an earlier order' },
    { name: 'parent', type: 'relationship', relationTo: 'orders', index: true, label: 'the earlier order' },
    // The design as it was when they ordered (colours, words, artwork), so files made again look the same.
    f('look', 'json', raw),
    f('photosGone', 'checkbox', { defaultValue: false, label: 'their photos were deleted (30 days after delivery)' }),
    f('cameFrom', 'text', { admin: { description: 'The ad or invitation that brought them.' } }),
  ],
}

/** One line per payment a customer said they made, or that the partner found in GCash. */
export const Payments: CollectionConfig = {
  slug: 'payments',
  labels: { singular: 'payment', plural: 'GCash payments' },
  admin: { group: 'orders', useAsTitle: 'reference', defaultColumns: ['createdAt', 'order', 'status', 'received', 'reference', 'checkedBy'], listSearchableFields: ['reference'], description: 'Every payment we checked, with its GCash reference number.', hideAPIURL: true },
  defaultSort: '-createdAt',
  access: closed,
  fields: [
    { name: 'order', type: 'relationship', relationTo: 'orders', required: true, index: true },
    { name: 'status', type: 'select', required: true, defaultValue: 'to check', options: ['to check', 'confirmed', 'too little', 'not found', 'other problem', 'sent back'] },
    f('due', 'number', { required: true, min: 0, label: 'amount to pay' }),
    f('received', 'number', { min: 0, label: 'amount received' }),
    f('reference', 'text', { unique: true, label: 'GCash reference number' }),
    f('checkedAt', 'date'),
    f('checkedBy', 'text'),
  ],
}

/** The file maker's to-do list (cms/queue.ts). One open line per order at most. */
export const Jobs: CollectionConfig = {
  slug: 'jobs',
  labels: { singular: 'file job', plural: 'file jobs' },
  admin: { group: 'orders', useAsTitle: 'id', defaultColumns: ['createdAt', 'order', 'why', 'status', 'tries', 'problem'], description: 'Every time files were made, and what went wrong if it did.', hideAPIURL: true },
  defaultSort: '-createdAt',
  access: closed,
  fields: [
    { name: 'order', type: 'relationship', relationTo: 'orders', required: true, index: true },
    { name: 'why', type: 'select', required: true, options: ['paid', 'fix', 'rerender', 'upgrade', 'again'] },
    { name: 'status', type: 'select', required: true, defaultValue: 'waiting', index: true, options: ['waiting', 'working', 'done', 'failed', 'replaced'] },
    f('tries', 'number', { defaultValue: 0, min: 0 }),
    f('runAt', 'date', { label: 'not before' }),
    f('lockedUntil', 'date', { label: 'the file maker has it until' }),
    f('worker', 'text', { label: 'file maker' }),
    f('problem', 'textarea', { label: 'what went wrong' }),
    f('finishedAt', 'date'),
  ],
}

/** The finished files. Customers get them only through /api/shop/orders/<private link>/files/<kind>. */
export const Files: CollectionConfig = {
  slug: 'files',
  labels: { singular: 'finished file', plural: 'finished files' },
  admin: { group: 'orders', useAsTitle: 'filename', defaultColumns: ['filename', 'order', 'kind', 'filesize', 'createdAt'], description: 'The images, reels and PDFs we made.', hideAPIURL: true },
  defaultSort: '-createdAt',
  access: closed,
  upload: { staticDir: process.env.FILES_DIR ?? '.data/files', mimeTypes: ['image/png', 'video/mp4', 'application/pdf'] },
  fields: [
    { name: 'order', type: 'relationship', relationTo: 'orders', required: true, index: true },
    { name: 'job', type: 'relationship', relationTo: 'jobs', required: true, index: true },
    { name: 'kind', type: 'select', required: true, options: ['feed', 'story', 'reel', 'print'] },
    f('current', 'checkbox', { defaultValue: false, index: true, label: 'the one the customer gets' }),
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
    draftLines,
    f('details', 'json', { required: true, ...raw }),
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

/**
 * Customers' photos. Never listed for anyone but staff; a photo opens only for someone who has its
 * exact address, which is a long random name (like the private order link).
 */
export const Photos: CollectionConfig = {
  slug: 'photos',
  labels: { singular: 'customer photo', plural: 'customer photos' },
  admin: { group: 'orders', useAsTitle: 'filename', description: 'Private photos from customers. Unused ones are deleted after 60 days.', hideAPIURL: true },
  defaultSort: '-createdAt',
  access: { ...closed, read: (args) => !!args.isReadingStaticFile || staff(args) },
  upload: {
    staticDir: process.env.PHOTOS_DIR ?? '.data/photos',
    mimeTypes: ['image/jpeg'],
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'private, max-age=31536000, immutable')
      headers.set('X-Robots-Tag', 'noindex')
      return headers
    },
  },
  fields: [f('inUse', 'checkbox', { defaultValue: false, index: true, label: 'belongs to an order or a request' })],
}

/** A draft a customer copied a link to, to go on with it on another phone. */
export const Drafts: CollectionConfig = {
  slug: 'drafts',
  admin: { hidden: true },
  access: { read: nobody, create: nobody, update: nobody, delete: nobody },
  fields: [f('key', 'text', { required: true, unique: true, index: true }), f('design', 'text', { required: true }), f('details', 'json', { required: true })],
}

const customer = { admin: { readOnly: true } }
export const Requests: CollectionConfig = {
  slug: 'requests',
  labels: { singular: 'Custom Touch request', plural: 'Custom Touch requests' },
  admin: {
    group: 'orders',
    useAsTitle: 'code',
    defaultColumns: ['code', 'status', 'customerName', 'eventDate', 'createdAt'],
    listSearchableFields: ['code', 'customerName', 'mobile'],
    description: 'Reply on Messenger within 1 business day with a price and a date, then set the status here.',
    hideAPIURL: true,
  },
  defaultSort: '-createdAt',
  access: { read: staff, create: nobody, update: staff, delete: nobody },
  hooks: { afterChange: [logChange('Custom Touch request')] },
  fields: [
    { name: 'status', type: 'select', required: true, defaultValue: 'new', index: true, options: ['new', 'quoted', 'accepted', 'done', 'declined'] },
    f('ourNotes', 'textarea', { label: 'our notes (price, date, what we agreed)' }),
    f('code', 'text', { required: true, unique: true, index: true, ...customer }),
    f('customerName', 'text', { required: true, ...customer }),
    f('mobile', 'text', { required: true, ...customer }),
    { name: 'design', type: 'relationship', relationTo: 'designs', required: true, ...customer },
    f('eventDate', 'text', { required: true, ...customer }),
    f('changes', 'text', { label: 'wants to change', ...customer }),
    f('note', 'textarea', { label: 'in their words', ...customer }),
    { name: 'pictures', type: 'upload', relationTo: 'photos', hasMany: true, ...customer },
    draftLines,
    f('details', 'json', raw),
    f('cameFrom', 'text', customer),
  ],
}

/** How often something was tried lately (guessing codes, sending forms). Keys are scrambled. */
export const Tries: CollectionConfig = {
  slug: 'tries',
  admin: { hidden: true },
  access: { read: nobody, create: nobody, update: nobody, delete: nobody },
  timestamps: false,
  fields: [f('key', 'text', { required: true, unique: true, index: true }), f('count', 'number', { required: true }), f('until', 'date', { required: true, index: true })],
}

export const CustomTouch: GlobalConfig = {
  slug: 'custom-touch',
  label: 'Custom Touch',
  admin: { group: 'orders', hideAPIURL: true },
  access: { read: staff, update: staff },
  fields: [f('perWeek', 'number', { required: true, defaultValue: 6, min: 0, max: 100, label: 'requests we take per week', admin: { description: 'When a week is full, the form shows the next free date instead. 0 = full until you change it.' } })],
  hooks: { afterChange: [logGlobal('Custom Touch')] },
}
