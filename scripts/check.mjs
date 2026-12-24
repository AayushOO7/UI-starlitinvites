// `pnpm check`: everything GitHub checks, with one command. Stops at the first step that fails.
// Types and rule tests run side by side, then a fresh production build, then the browser tests.
import { spawn } from 'node:child_process'
import { rmSync } from 'node:fs'
import { createServer } from 'node:net'

const run = (name, args) =>
  new Promise((resolve) => {
    const started = Date.now()
    spawn('pnpm', args, { stdio: 'inherit', shell: process.platform === 'win32' }).on('close', (code) => {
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
if (!(await run('build', ['build']))) process.exit(1)
if (!(await run('browser tests', ['test:e2e', ...process.argv.slice(2)]))) process.exit(1)
console.log('\nAll checks passed.')
