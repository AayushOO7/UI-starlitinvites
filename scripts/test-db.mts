// Wipes the practice database and fills it for the browser tests: every design on sale (no seasons,
// so the tests pass in any month), the launch prices, and an owner and an admin to sign in with.
import config from '@payload-config'
import { getPayload } from 'payload'
import { seed } from '@/cms/seed'

const name = new URL(process.env.DATABASE_URL ?? 'postgres://none/none').pathname.slice(1)
if (!name.endsWith('_test')) throw new Error(`“${name}” isn't a practice database: its name must end in _test. Nothing was changed.`)

const payload = await getPayload({ config })
await payload.db.migrateFresh({ forceAcceptWarning: true })
await seed(payload, { seasons: false })
const options = { overrideAccess: true, context: { script: true } }
for (const [role, person] of [['owner', 'Test Owner'], ['admin', 'Test Partner'], ['desk', 'Test Cashier'], ['files', 'Test Helper']] as const) {
  await payload.create({ collection: 'staff', data: { email: `${role}@test.invalid`, name: person, password: `practice ${role} password`, role: role === 'owner' ? 'owner' : 'admin' }, ...options })
}
console.log('The practice database is ready.')
process.exit(0)
