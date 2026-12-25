// Makes a customer's real files with Remotion:
//   pnpm files                              → all four for the Capiz at Dusk sample, in out/
//   pnpm files --draft my-draft.json        → for a saved draft (its own words and photos)
//   pnpm files --design little-star --only feed,print --out out/test --link https://…  (--link none)
//   pnpm files --quick                      → a small reel, three times faster, to check the timing
// The file maker (scripts/worker.mts) makes the files of real orders with the same makeFiles().
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { bundle } from '@remotion/bundler'
import { openBrowser, renderMedia, renderStill, selectComposition } from '@remotion/renderer'
import tailwind from '@tailwindcss/postcss'
import postcss from 'postcss'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
// The cloud machine has its own browser; elsewhere Remotion fetches one the first time.
const cloudBrowser = '/opt/pw-browsers/chromium_headless_shell'

/** Packs our components, styles and fonts. Once per version of the site, not per order (about 10 s). */
export async function pack() {
  const from = path.join(root, 'app/(site)/globals.css')
  const css = await postcss([tailwind({ base: root, optimize: false })]).process(readFileSync(from, 'utf8'), { from })
  mkdirSync(path.join(root, 'files/.build'), { recursive: true })
  writeFileSync(path.join(root, 'files/.build/site.css'), css.css)
  return bundle({
    entryPoint: path.join(root, 'files/index.tsx'),
    publicDir: path.join(root, 'files/public'),
    webpackOverride: (c) => ({ ...c, resolve: { ...c.resolve, alias: { ...c.resolve?.alias, '@': root } } }),
  })
}

const kinds = {
  feed: { file: 'feed-1080x1350.png', scale: 3 },
  story: { file: 'story-1080x1920.png', scale: 3 },
  reel: { file: 'reel-1080x1920.mp4', scale: 3 },
  print: { file: 'print-5x7.pdf', scale: 1 },
}

/** The same settings every time, so files made again are the same files. `stop`: Remotion's cancel signal. */
export async function makeFiles({ serveUrl, order, out, only = Object.keys(kinds), quick = false, cores = Math.min(4, cpus().length), stop, log = () => {} }) {
  mkdirSync(out, { recursive: true })
  const browserExecutable = existsSync(cloudBrowser) ? cloudBrowser : undefined
  const puppeteerInstance = await openBrowser('chrome', { browserExecutable })
  const shared = { serveUrl, inputProps: order, puppeteerInstance, browserExecutable, logLevel: 'error' }
  const made = []
  try {
    for (const id of only) {
      const started = Date.now()
      const { file, scale } = kinds[id]
      const output = path.join(out, file)
      const composition = await selectComposition({ ...shared, id })
      if (id === 'reel') {
        // Quality 19 and AAC sound in a normal MP4: what Messenger, Viber and Instagram play inline.
        await renderMedia({ ...shared, composition, scale: quick ? 1 : scale, codec: 'h264', crf: 19, pixelFormat: 'yuv420p', colorSpace: 'bt709', imageFormat: 'jpeg', jpegQuality: 92, audioBitrate: '160k', concurrency: cores, cancelSignal: stop, outputLocation: output, ...(quick === 'very' && { frameRange: [0, 44] }) })
      } else {
        await renderStill({ ...shared, composition, scale, output, cancelSignal: stop, imageFormat: id === 'print' ? 'pdf' : 'png' })
      }
      made.push({ id, output, bytes: statSync(output).size, seconds: (Date.now() - started) / 1000 })
      await log(made.at(-1))
    }
  } finally {
    await puppeteerInstance.close({ silent: true })
  }
  return made
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map((a) => a.trim().split(/\s+(.*)/)))
  const draft = args.draft ? JSON.parse(readFileSync(args.draft, 'utf8')) : null
  const link = args.link === 'none' ? null : (args.link ?? 'https://starlitinvites.com/bea-debut-2027')
  const started = Date.now()
  const serveUrl = await pack()
  console.log(`packed in ${((Date.now() - started) / 1000).toFixed(1)} s`)
  await makeFiles({
    serveUrl,
    order: { design: args.design ?? draft?.template ?? 'capiz-at-dusk', draft, link },
    out: path.resolve(args.out ?? 'out'),
    only: args.only?.split(','),
    quick: 'quick' in args,
    log: (f) => console.log(`✓ ${f.output} · ${(f.bytes / 1e6).toFixed(2)} MB · ${f.seconds.toFixed(1)} s`),
  })
}
