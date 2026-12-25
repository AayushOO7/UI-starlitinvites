// `pnpm check`: everything GitHub checks, with one command. Stops at the first step that fails.
// Types and rule tests run side by side, then a fresh production build, then the browser tests
// and last the admin tests (they change prices, so they go alone).
import { spawn } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'

// The checks never touch the real database: they use the practice one, or none at all.
if (existsSync('.env')) process.loadEnvFile('.env')
const practice = process.env.TEST_DATABASE_URL ?? ''
const env = {
  ...process.env,
  DATABASE_URL: practice,
  PAYLOAD_SECRET: 'only-for-the-practice-database-never-for-real',
  SITE_URL: 'http://localhost:3100',
  PICTURES_DIR: '.data/test-pictures',
  PHOTOS_DIR: '.data/test-photos',
  FILES_DIR: '.data/test-files',
  R2_BUCKET: '',
  SEASONS: 'off', // every design on sale, so the checks pass in any month
}

const run = (name, args) =>
  new Promise((resolve) => {
    const started = Date.now()
    spawn('pnpm', args, { env, stdio: 'inherit', shell: process.platform === 'win32' }).on('close', (code) => {
      console.log(`${code === 0 ? '✓' : '✗'} ${name} (${Math.round((Date.now() - started) / 1000)} s)`)
      resolve(code === 0)
    })
  })

// `pnpm dev` shares the .next folder: building under it would break both.
for (const port of [3000, 3100]) {
  await new Promise((resolve) => {
    const s = createServer()
    s.once('error', () => {
      console.error(`Something is running on port ${port}. Stop it first (e.g. "pnpm dev"), then run "pnpm check" again.`)
      process.exit(1)
    })
    s.listen(port, () => s.close(resolve))
  })
}

const quick = await Promise.all([run('types', ['typecheck']), run('rule tests', ['test'])])
if (quick.includes(false)) process.exit(1)
rmSync('.next', { recursive: true, force: true })
if (practice && !(await run('practice database', ['payload', 'run', 'scripts/test-db.mts']))) process.exit(1)
if (!(await run('build', ['build']))) process.exit(1)
if (!(await run('browser tests', ['test:e2e', ...process.argv.slice(2)]))) process.exit(1)
if (practice && !(await run('admin tests', ['test:admin']))) process.exit(1)
console.log(practice ? '\nAll checks passed.' : '\nAll checks passed, except the admin tests: they need a practice database (TEST_DATABASE_URL in .env, see .env.example). GitHub runs them too.')
