import { registerRoot } from 'remotion'
import './.build/site.css'
import './fonts.css'
import { Root } from './root'

// Entry point for Remotion, which turns our own components into the customer's files. Run it with
// `pnpm files` (scripts/make-files.mjs). Nothing here is part of the website.
registerRoot(Root)
