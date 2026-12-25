import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { s3Storage } from '@payloadcms/storage-s3'
import { buildConfig } from 'payload'
import { Changes } from './cms/changes'
import { migrations } from './cms/migrations'
import { CustomTouch, Drafts, Files, Invitations, Jobs, Orders, Payments, Photos, Replies, Requests, Tries } from './cms/orders'
import { Staff } from './cms/people'
import { deskEndpoints, shopEndpoints } from './cms/shop-api'
import { Designs, Occasions, Pictures, PriceList } from './cms/shop'
import { LoginChecks } from './cms/two-step'

// The admin at /admin and its database. Settings come from the environment (see .env.example).

const dir = path.dirname(fileURLToPath(import.meta.url))
const env = process.env
const site = env.SITE_URL ?? ''
const r2 = env.R2_BUCKET && env.R2_ENDPOINT && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY

if (env.DATABASE_URL && (env.PAYLOAD_SECRET ?? '').length < 32) throw new Error('PAYLOAD_SECRET is missing or shorter than 32 characters. See .env.example.')

export default buildConfig({
  secret: env.PAYLOAD_SECRET ?? 'no-database-no-admin',
  serverURL: site,
  ...(site && { cors: [site], csrf: [site] }),
  db: postgresAdapter({
    pool: { connectionString: env.DATABASE_URL, max: 10 },
    push: false, // the tables only change through cms/migrations
    migrationDir: path.resolve(dir, 'cms/migrations'),
    prodMigrations: migrations,
  }),
  collections: [Designs, Occasions, Pictures, Orders, Payments, Requests, Invitations, Replies, Files, Jobs, Photos, Drafts, Staff, Changes, LoginChecks, Tries],
  globals: [PriceList, CustomTouch],
  endpoints: [...shopEndpoints, ...deskEndpoints],
  graphQL: { disable: true },
  telemetry: false,
  upload: { limits: { fileSize: 10_000_000 }, abortOnLimit: true },
  typescript: { outputFile: path.resolve(dir, 'cms/types.ts') },
  admin: {
    user: 'staff',
    theme: 'light',
    avatar: 'default', // never ask gravatar.com: that sends out a fingerprint of the person's email
    meta: { titleSuffix: ' · starlit admin' },
    importMap: { baseDir: dir, importMapFile: path.resolve(dir, 'app/(payload)/admin/importMap.js') },
    components: {
      providers: ['/cms/admin/code-gate#CodeGate'],
      beforeNavLinks: ['/cms/admin/desk#DeskNav'],
      beforeDashboard: ['/cms/admin/desk#DeskCard'],
      views: { payments: { Component: '/cms/admin/desk#Desk', path: '/payments', meta: { title: 'payments' } } },
      graphics: { Logo: '/cms/admin/brand#AdminLogo', Icon: '/cms/admin/brand#AdminIcon' },
    },
  },
  plugins: [
    // Files go to Cloudflare R2 once its keys are set; until then to a folder on this machine.
    s3Storage({
      enabled: !!r2,
      alwaysInsertFields: true,
      collections: { pictures: true, photos: true, files: true },
      bucket: env.R2_BUCKET ?? 'none',
      config: { endpoint: env.R2_ENDPOINT, region: 'auto', forcePathStyle: true, credentials: { accessKeyId: env.R2_ACCESS_KEY_ID ?? '', secretAccessKey: env.R2_SECRET_ACCESS_KEY ?? '' } },
    }),
  ],
})
