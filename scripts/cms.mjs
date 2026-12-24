// Runs Payload's command line: node scripts/cms.mjs migrate, … Payload's own `payload` command loads
// everything through a private copy of tsx, which breaks undici on this Node version ("Illegal
// constructor"); registering the same tsx for the whole process works.
import { existsSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

if (existsSync('.env')) process.loadEnvFile('.env')
const payload = realpathSync('node_modules/payload')
const tsx = createRequire(path.join(payload, 'package.json')).resolve('tsx/esm/api')
const { register } = await import(pathToFileURL(tsx).href)
register()
const { bin } = await import(pathToFileURL(path.join(payload, 'dist/bin/index.js')).href)
await bin()
