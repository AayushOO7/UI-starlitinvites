import config from '@payload-config'
import { REST_DELETE, REST_GET, REST_OPTIONS, REST_PATCH, REST_POST, REST_PUT } from '@payloadcms/next/routes'

// The admin's own API. Without a database it doesn't exist.
type Handler = ReturnType<typeof REST_GET>
const open = (handler: Handler): Handler => async (...args) => (process.env.DATABASE_URL ? handler(...args) : new Response('Not found', { status: 404 }))

export const GET = open(REST_GET(config))
export const POST = open(REST_POST(config))
export const DELETE = open(REST_DELETE(config))
export const PATCH = open(REST_PATCH(config))
export const PUT = open(REST_PUT(config))
export const OPTIONS = open(REST_OPTIONS(config))
