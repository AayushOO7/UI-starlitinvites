// `pnpm admin:owner`: makes an owner login, or gives an existing person a new password and a fresh
// two-step setup (for an owner who lost their phone). Asks for the details, so nothing secret ends
// up in the shell history.
import { createInterface } from 'node:readline/promises'
import config from '@payload-config'
import { getPayload } from 'payload'

const ask = createInterface({ input: process.stdin, output: process.stdout })
const answer = async (name: string, question: string) => process.env[name] ?? (await ask.question(question)).trim()
const email = (await answer('OWNER_EMAIL', 'Their email: ')).toLowerCase()
const name = await answer('OWNER_NAME', 'Their name: ')
const password = await answer('OWNER_PASSWORD', 'A password (12 characters or more; it shows while you type): ')
ask.close()

const payload = await getPayload({ config })
const { docs } = await payload.find({ collection: 'staff', where: { email: { equals: email } }, overrideAccess: true })
const options = { overrideAccess: true, context: { script: true } }
if (docs[0]) await payload.update({ collection: 'staff', id: docs[0].id, data: { name, password, role: 'owner', newPhone: true }, ...options })
else await payload.create({ collection: 'staff', data: { email, name, password, role: 'owner' }, ...options })
console.log(`${docs[0] ? 'Updated' : 'Made'} the owner login. Sign in at /admin; the first time it shows a QR code for the authenticator app.`)
process.exit(0)
