// `pnpm db:setup`: makes or updates the tables, then puts in any design, occasion or price that is
// missing. Run it once on a new database and after every update of the site.
import config from '@payload-config'
import { getPayload } from 'payload'
import { seed } from '@/cms/seed'

const payload = await getPayload({ config })
const added = await seed(payload)
console.log(added.length ? `Added: ${added.join(', ')}` : 'Nothing to add: the database is up to date.')
process.exit(0)
