import { APIError, ValidationError, type CollectionConfig, type Field, type GlobalConfig } from 'payload'
import { priceProblem, type PriceKey, type Prices } from '@/lib/pricing'
import { paletteLibrary, styleTags, templates } from '@/lib/templates'
import { nobody, staff } from './access'
import { logChange, logDelete, logGlobal } from './changes'
import { refreshHook } from './refresh'

// What the partner looks after: designs, occasions, prices and pictures. The limits keep every word
// inside its place on the phone; the site and the files are drawn for these lengths.

export const limits = {
  name: 24, kind: 32, mood: 44, description: 170, title: 40, cardLine: 24, pastLine: 28, kicker: 28, eyebrow: 30, heading: 48, listLabel: 24, listHint: 44,
  occasionName: 22, occasionLocal: 44, occasionNote: 60, type: 40,
}

const siteUrl = process.env.SITE_URL ?? ''
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((label, i) => ({ label, value: String(i + 1) }))

const visibility = (what: string): Field[] => [
  { name: 'visible', label: `show this ${what} on the site`, type: 'checkbox', defaultValue: true, admin: { position: 'sidebar', description: 'Hidden: new customers can’t find it. Orders already made keep working.' } },
  {
    name: 'seasonFrom',
    label: 'season: from',
    type: 'select',
    options: months,
    admin: { position: 'sidebar', description: 'Only for things that belong to a season. It shows and hides by itself, every year.' },
    validate: (v: unknown, { siblingData }: { siblingData: { seasonUntil?: string } }) => !!v === !!siblingData?.seasonUntil || 'Pick both months, or none.',
  },
  { name: 'seasonUntil', label: 'season: until the end of', type: 'select', options: months, admin: { position: 'sidebar' }, validate: (v: unknown, { siblingData }: { siblingData: { seasonFrom?: string } }) => !!v === !!siblingData?.seasonFrom || 'Pick both months, or none.' },
  { name: 'order', label: 'place in the list', type: 'number', required: true, defaultValue: 100, admin: { position: 'sidebar', step: 10, description: 'Smaller numbers come first.' } },
]

const text = (name: string, label: string, max: number, description?: string, required = true): Field => ({ name, label, type: 'text', required, maxLength: max, admin: { description } })

export const Designs: CollectionConfig = {
  slug: 'designs',
  labels: { singular: 'design', plural: 'designs' },
  admin: {
    group: 'the shop',
    useAsTitle: 'name',
    defaultColumns: ['name', 'visible', 'occasion', 'seasonFrom', 'featured', 'order'],
    description: 'Words, colours and visibility of each design. The artwork and the movement are part of the site itself.',
    hideAPIURL: true,
    preview: (doc) => `${siteUrl}/ph/templates/${doc.slug}`,
  },
  defaultSort: 'order',
  versions: { maxPerDoc: 50 },
  // New designs come with a new version of the site; one that was ever offered is hidden, never removed.
  access: { read: staff, create: nobody, update: staff, delete: nobody, readVersions: staff },
  fields: [
    { name: 'slug', label: 'web address', type: 'text', required: true, unique: true, index: true, admin: { readOnly: true, position: 'sidebar' }, access: { update: () => false } },
    { name: 'occasion', label: 'occasion', type: 'text', required: true, admin: { readOnly: true, position: 'sidebar' }, access: { update: () => false } },
    ...visibility('design'),
    { name: 'featured', label: 'show on the home page', type: 'checkbox', admin: { position: 'sidebar' } },
    { name: 'isNew', label: '“new” badge', type: 'checkbox', admin: { position: 'sidebar' } },
    { name: 'foil', label: '“foil finish” badge', type: 'checkbox', admin: { position: 'sidebar' } },
    text('name', 'name', limits.name),
    text('kind', 'kind of celebration', limits.kind, 'Shown above the name, e.g. “Christmas party”.'),
    text('mood', 'in a few words', limits.mood, 'e.g. “capiz doors · midnight & foil”.'),
    { name: 'description', label: 'description', type: 'textarea', required: true, maxLength: limits.description },
    { name: 'styles', label: 'styles', type: 'select', hasMany: true, required: true, options: [...styleTags], admin: { description: 'For the style filter in the gallery.' } },
    {
      name: 'palettes',
      label: 'colours customers can pick',
      type: 'select',
      hasMany: true,
      required: true,
      options: paletteLibrary.map((p) => ({ value: p.id, label: p.name })),
      admin: { description: 'Drag to change the order. The first one is the colour of the design’s cover.' },
    },
    {
      name: 'wording',
      label: 'words on the invitation',
      type: 'group',
      fields: [
        {
          ...(text('title', 'title', limits.title, 'Write {first} for the first name or {name} for the whole name, e.g. “{first}’s debut”.') as Extract<Field, { type: 'text' }>),
          validate: (v: unknown) => (typeof v === 'string' && v.length <= limits.title && (v.match(/\{[^}]*\}/g) ?? []).every((x) => x === '{first}' || x === '{name}') && /\{(first|name)\}/.test(v)) || `Up to ${limits.title} letters, with {first} or {name} where the name goes.`,
        } as Field,
        text('kicker', 'line above the name', limits.kicker, 'On the image and the print, e.g. “join us for the debut of”.'),
        text('cardLine', 'line on the opening card', limits.cardLine),
        text('pastLine', 'line under the name after the party', limits.pastLine),
        text('galleryEyebrow', 'small title above the photos', limits.eyebrow),
        {
          name: 'listsHeading',
          label: 'title of the people lists',
          type: 'group',
          admin: { condition: (data) => !!data?.lists?.length },
          fields: [text('eyebrow', 'small title', limits.eyebrow, undefined, false), text('title', 'title', limits.heading, undefined, false)],
        },
      ],
    },
    {
      name: 'lists',
      label: 'people lists',
      type: 'array',
      admin: { condition: (data) => !!data?.lists?.length, isSortable: false, description: 'What the lists are called when a customer starts. They can still rename or switch them off.' },
      fields: [
        { name: 'key', type: 'text', required: true, admin: { hidden: true } },
        text('label', 'name', limits.listLabel),
        text('hint', 'who they are', limits.listHint),
      ],
    },
  ],
  hooks: {
    beforeValidate: [
      ({ data, originalDoc }) => {
        // The lists themselves belong to the design: only their words can change.
        const design = templates[originalDoc?.slug ?? data?.slug]
        if (!design || !data?.lists) return data
        type Row = { key?: string }
        const was = (key: string) => (data.lists as Row[]).find((l) => l?.key === key) ?? (originalDoc?.lists as Row[] | undefined)?.find((l) => l?.key === key)
        return { ...data, lists: design.lists.map((l) => was(l.key) ?? { key: l.key, label: l.label, hint: l.hint }) }
      },
    ],
    afterChange: [logChange('design'), refreshHook],
  },
}

export const Occasions: CollectionConfig = {
  slug: 'occasions',
  labels: { singular: 'occasion', plural: 'occasions' },
  admin: {
    group: 'the shop',
    useAsTitle: 'name',
    defaultColumns: ['name', 'visible', 'seasonFrom', 'order'],
    description: 'The groups on the home page and in the gallery. Hiding one also hides its designs.',
    hideAPIURL: true,
    preview: (doc) => `${siteUrl}/ph/templates?occasion=${doc.slug}`,
  },
  defaultSort: 'order',
  versions: { maxPerDoc: 50 },
  access: { read: staff, create: nobody, update: staff, delete: nobody, readVersions: staff },
  fields: [
    { name: 'slug', label: 'web address', type: 'text', required: true, unique: true, index: true, admin: { readOnly: true, position: 'sidebar' }, access: { update: () => false } },
    ...visibility('occasion'),
    text('name', 'name', limits.occasionName),
    text('local', 'line under the name', limits.occasionLocal),
    text('note', 'note', limits.occasionNote),
    {
      name: 'types',
      label: 'kinds of celebrations',
      type: 'text',
      hasMany: true,
      required: true,
      admin: { description: 'The first four show on the home page.' },
      validate: (v: unknown) => (Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'string' && x.trim() && x.length <= limits.type)) || `At least one, each up to ${limits.type} letters.`,
    },
    { name: 'picture', label: 'picture', type: 'upload', relationTo: 'pictures', admin: { description: 'Leave empty to keep the picture the site came with.' } },
  ],
  hooks: { afterChange: [logChange('occasion'), refreshHook] },
}

const price = (name: PriceKey, label: string, description?: string): Field => ({ name, label, type: 'number', required: true, min: 1, max: 99_999, admin: { step: 1, width: '50%', description } })

export const PriceList: GlobalConfig = {
  slug: 'prices',
  label: 'prices',
  admin: { group: 'the shop', description: 'In pesos. The site shows a new price within a minute. Orders already made keep the price they were made with.', hideAPIURL: true },
  versions: { max: 100 },
  access: { read: staff, update: staff, readVersions: staff },
  fields: [
    { type: 'row', fields: [price('complete', 'complete set', 'Must cost less than its pieces together.'), price('live', 'Live Invitation')] },
    { type: 'row', fields: [price('image', 'invitation image'), price('reel', 'vertical reel')] },
    { type: 'row', fields: [price('rsvpPlus', 'RSVP Plus, at checkout'), price('rsvpPlusLater', 'RSVP Plus, added later')] },
    { type: 'row', fields: [price('customFrom', 'Custom Touch, from'), price('rerender', 'extra re-render', 'After the two free fixes.')] },
  ],
  hooks: {
    beforeChange: [
      ({ data, req }) => {
        const problem = priceProblem(data as Prices)
        if (problem) {
          const refusal = new ValidationError({ errors: [{ path: problem.key, message: problem.message }], global: 'prices', req })
          refusal.message = problem.message // the red bar says why, not only which field
          throw refusal
        }
        return data
      },
    ],
    afterChange: [logGlobal('prices'), refreshHook],
  },
}

export const Pictures: CollectionConfig = {
  slug: 'pictures',
  labels: { singular: 'picture', plural: 'pictures' },
  admin: { group: 'the shop', useAsTitle: 'alt', description: 'Pictures for the site. Everyone can see these: never upload a customer’s photo or a GCash screenshot here.', hideAPIURL: true },
  access: { read: () => true, create: staff, update: staff, delete: staff },
  upload: { staticDir: process.env.PICTURES_DIR ?? '.data/pictures', mimeTypes: ['image/jpeg', 'image/png', 'image/webp'] },
  fields: [text('alt', 'what’s in the picture', 140, 'Read aloud to people who can’t see it.')],
  hooks: {
    beforeDelete: [
      async ({ id, req }) => {
        const used = await req.payload.find({ collection: 'occasions', where: { picture: { equals: id } }, limit: 1, depth: 0, overrideAccess: true })
        if (used.docs[0]) throw new APIError(`“${used.docs[0].name}” still uses this picture. Change it there first.`, 400, undefined, true)
      },
    ],
    afterChange: [logChange('picture'), refreshHook],
    afterDelete: [logDelete('picture')],
  },
}
