// Cloud copy of the host's saved setup and packing list, so every device sees the same thing.
// One private blob per list. Each save carries the revision it was based on; a save from a device
// that hasn't seen the latest revision is refused (409) and gets the newer copy back instead.
import { BlobNotFoundError, BlobPreconditionFailedError, get, list, put, del } from '@vercel/blob'

const KEYS = new Set(['cabin-setup', 'trailer-setup', 'cabin-packing', 'trailer-packing'])
const MAX_BYTES = 900_000
const KEEP_HISTORY = 20
// preview deployments get their own space so testing never touches the live copy
const SPACE = process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production' ? `${process.env.VERCEL_ENV}/` : ''

interface Doc {
  rev: number
  at: string
  data: unknown
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })

async function read(key: string): Promise<{ doc: Doc; etag: string } | null> {
  try {
    const r = await get(`${SPACE}sync/${key}.json`, { access: 'private', useCache: false })
    if (!r || r.statusCode !== 200) return null
    const text = await new Response(r.stream).text()
    return { doc: JSON.parse(text) as Doc, etag: r.blob.etag }
  } catch (e) {
    if (e instanceof BlobNotFoundError) return null
    throw e
  }
}

export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get('key') ?? ''
  if (!KEYS.has(key)) return json({ error: 'unknown key' }, 400)
  const cur = await read(key)
  return cur ? json(cur.doc) : json({ rev: 0, data: null })
}

export async function PUT(req: Request) {
  const raw = await req.text()
  if (raw.length > MAX_BYTES) return json({ error: 'too big' }, 413)
  let body: { key?: string; baseRev?: number; data?: unknown }
  try {
    body = JSON.parse(raw)
  } catch {
    return json({ error: 'bad json' }, 400)
  }
  const key = body.key ?? ''
  if (!KEYS.has(key) || typeof body.baseRev !== 'number' || body.data == null) return json({ error: 'bad request' }, 400)

  const cur = await read(key)
  const curRev = cur?.doc.rev ?? 0
  if (curRev !== body.baseRev) return json({ conflict: true, ...(cur?.doc ?? { rev: 0, data: null }) }, 409)

  const doc: Doc = { rev: curRev + 1, at: new Date().toISOString(), data: body.data }
  const text = JSON.stringify(doc)
  try {
    await put(`${SPACE}sync/${key}.json`, text, {
      access: 'private',
      contentType: 'application/json',
      addRandomSuffix: false,
      ...(cur ? { ifMatch: cur.etag } : { allowOverwrite: false }),
    })
  } catch (e) {
    // someone else saved in the same instant: hand back what's there now
    if (e instanceof BlobPreconditionFailedError || String(e).includes('already exists')) {
      const now = await read(key)
      return json({ conflict: true, ...(now?.doc ?? { rev: 0, data: null }) }, 409)
    }
    throw e
  }

  // a dated copy of every save, trimmed to the most recent few
  try {
    await put(`${SPACE}history/${key}/${String(doc.rev).padStart(7, '0')}.json`, text, {
      access: 'private',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
    })
    if (doc.rev % 10 === 0) {
      const { blobs } = await list({ prefix: `${SPACE}history/${key}/` })
      const old = blobs.sort((a, b) => a.pathname.localeCompare(b.pathname)).slice(0, -KEEP_HISTORY)
      if (old.length) await del(old.map((b) => b.url))
    }
  } catch {
    // history is a bonus; the save itself already went through
  }
  return json({ rev: doc.rev, at: doc.at })
}
