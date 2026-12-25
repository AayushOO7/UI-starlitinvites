// The file maker: `pnpm worker`. Runs next to the site, never inside it. Takes paid orders from the
// queue one by one, makes their files and gives them to the customer. Stop it whenever you like:
// the order it was working on goes on when it starts again, or with another file maker.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { cpus, hostname, setPriority, tmpdir } from 'node:os'
import path from 'node:path'
import config from '@payload-config'
import { makeCancelSignal } from '@remotion/renderer'
import { getPayload } from 'payload'
import { claim, failed, finished, giveBack, keepFile, stillHere, workFor, type Claimed } from '@/cms/queue'
import type { FileKind } from '@/lib/orders'
import { makeFiles, pack } from './make-files.mjs'

// The practice file maker (tests) makes a tiny reel and doesn't wait long; its files are never sold.
const practice = process.env.WORKER === 'practice'
if (practice && !new URL(process.env.DATABASE_URL!).pathname.endsWith('_test')) throw new Error('The practice file maker only works on a practice database.')

const me = `${hostname()}-${process.pid}`
const hold = practice ? 4 : 60 // seconds a job stays ours after the last "still here"
const tooLong = 10 * 60_000
const cores = Number(process.env.WORKER_CORES) || Math.min(4, cpus().length)
const say = (text: string) => console.log(`${new Date().toISOString().slice(11, 19)} ${text}`)

// The site always goes first: the file maker, its browser and its video tool only use what is left over.
setPriority(10)

const payload = await getPayload({ config })
const started = Date.now()
const serveUrl = await pack()
say(`ready (${me}, ${cores} cores, packed in ${((Date.now() - started) / 1000).toFixed(0)} s)`)

let stopping = false
let current: { job: Claimed; cancel: () => void } | null = null
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    if (stopping) process.exit(1)
    stopping = true
    say('stopping…')
    current?.cancel()
  })
}

async function make(job: Claimed) {
  const { cancelSignal, cancel } = makeCancelSignal()
  current = { job, cancel }
  let ours = true
  const begun = Date.now()
  const beat = setInterval(() => {
    if (Date.now() - begun > tooLong) return cancel()
    void stillHere(payload, me, job.id, hold).then((yes) => {
      if (yes) return
      ours = false
      cancel()
    }, () => {})
  }, (hold * 1000) / 3)
  const out = mkdtempSync(path.join(tmpdir(), 'starlit-'))
  try {
    const { order, left } = await workFor(payload, job)
    await makeFiles({
      serveUrl, order, out, only: left, cores, stop: cancelSignal, quick: practice ? 'very' : false,
      log: async (f: { id: string; output: string; seconds: number }) => {
        await keepFile(payload, job, f.id as FileKind, readFileSync(f.output))
        say(`order ${job.order}: ${f.id} in ${f.seconds.toFixed(1)} s`)
        // a stop between two files counts too, not only during one
        if (stopping || !ours) throw new Error('stopped')
      },
    })
    if (await finished(payload, me, job)) say(`order ${job.order}: delivered in ${((Date.now() - begun) / 1000).toFixed(0)} s`)
  } catch (e) {
    if (stopping) await giveBack(payload, me, job.id)
    else if (ours) {
      const problem = Date.now() - begun > tooLong ? 'It took more than 10 minutes.' : e instanceof Error ? e.message : String(e)
      say(`order ${job.order}: try ${job.tries} failed: ${problem}`)
      await failed(payload, me, job, problem, practice)
    }
  } finally {
    clearInterval(beat)
    current = null
    rmSync(out, { recursive: true, force: true })
  }
}

while (!stopping) {
  let job: Claimed | null = null
  try {
    job = await claim(payload, me, hold)
    if (job) await make(job)
  } catch (e) {
    say(`the database didn’t answer: ${e instanceof Error ? e.message : e}`) // the job is free again when its time runs out
    await new Promise((r) => setTimeout(r, 5000))
  }
  if (!job && !stopping) await new Promise((r) => setTimeout(r, practice ? 300 : 2000))
}
say('stopped')
process.exit(0)
