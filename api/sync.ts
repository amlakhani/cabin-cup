// Cloud copy of the host's saved setup and packing list, so every device sees the same thing.
// One row per list in Postgres (Neon). Each save says which revision it started from; the update only
// happens if the row is still on that revision, so a device that hasn't seen the latest copy is refused
// (409) and gets the newer copy back to merge with instead.
import pg from 'pg'

const KEYS = new Set(['cabin-setup', 'trailer-setup', 'cabin-packing', 'trailer-packing'])
const MAX_BYTES = 900_000
const KEEP_HISTORY = 20
// preview deployments get their own space so testing never touches the live copy
const SPACE = process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production' ? `${process.env.VERCEL_ENV}/` : ''
const URL_ = process.env.DATABASE_URL || process.env.POSTGRES_URL || ''

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })

let pool: pg.Pool | null = null
let ready: Promise<void> | null = null
function db() {
  pool ??= new pg.Pool({
    connectionString: URL_,
    max: 2,
    idleTimeoutMillis: 5_000,
    ssl: /localhost|127\.0\.0\.1|host=\/|sslmode=disable/.test(URL_) ? false : { rejectUnauthorized: false },
  })
  ready ??= pool
    .query(
      `create table if not exists sync_docs (key text primary key, rev integer not null, at timestamptz not null default now(), data jsonb not null);
       create table if not exists sync_history (key text not null, rev integer not null, at timestamptz not null default now(), data jsonb not null, primary key (key, rev));`,
    )
    .then(() => undefined)
    .catch((e) => {
      ready = null
      throw e
    })
  return ready.then(() => pool!)
}

async function current(p: pg.Pool, key: string) {
  const r = await p.query<{ rev: number; at: Date; data: unknown }>('select rev, at, data from sync_docs where key = $1', [key])
  return r.rows[0] ? { rev: r.rows[0].rev, at: r.rows[0].at.toISOString(), data: r.rows[0].data } : { rev: 0, data: null }
}

export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get('key') ?? ''
  if (!KEYS.has(key)) return json({ error: 'unknown key' }, 400)
  if (!URL_) return json({ error: 'cloud save is not set up' }, 503)
  return json(await current(await db(), SPACE + key))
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
  if (!URL_) return json({ error: 'cloud save is not set up' }, 503)

  const p = await db()
  const k = SPACE + key
  const data = JSON.stringify(body.data)
  // one statement each way, so two devices saving at the same instant can't both win
  const r =
    body.baseRev === 0
      ? await p.query<{ rev: number; at: Date }>(
          'insert into sync_docs (key, rev, data) values ($1, 1, $2::jsonb) on conflict (key) do nothing returning rev, at',
          [k, data],
        )
      : await p.query<{ rev: number; at: Date }>(
          'update sync_docs set rev = rev + 1, data = $3::jsonb, at = now() where key = $1 and rev = $2 returning rev, at',
          [k, body.baseRev, data],
        )
  if (!r.rows[0]) {
    const cur = await current(p, k)
    console.log(`sync ${key}: refused, device was on rev ${body.baseRev}, cloud is on rev ${cur.rev}`)
    return json({ conflict: true, ...cur }, 409)
  }
  const { rev, at } = r.rows[0]
  console.log(`sync ${key}: saved rev ${rev}`)
  try {
    await p.query('insert into sync_history (key, rev, data) values ($1, $2, $3::jsonb) on conflict do nothing', [k, rev, data])
    await p.query('delete from sync_history where key = $1 and rev <= $2', [k, rev - KEEP_HISTORY])
  } catch {
    // history is a bonus; the save itself already went through
  }
  return json({ rev, at: at.toISOString() })
}
