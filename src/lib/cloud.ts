// Keeps the host's saved setup and the packing list the same on every device, through /api/sync.
// Only setup syncs (titles, roster, teams, songs, Feud questions, words and prompts, game settings);
// live scores stay on the laptop that's running the night.
import { create } from 'zustand'
import { GAMES } from '@/lib/games'
import { EVENT } from '@/lib/event'
import { backupNow, makeSetlist, shuffle, useStore, type AppState } from '@/lib/store'
import { SUGGESTED, renameGroups, usePacking, type PackItem } from '@/lib/packing'

type Status = 'idle' | 'loading' | 'saving' | 'saved' | 'offline' | 'updated' | 'retry'
export const useCloud = create<{ status: Status; at: number | null; checkedAt: number | null }>(() => ({ status: 'idle', at: null, checkedAt: null }))
let calm: ReturnType<typeof setTimeout> | null = null
const setStatus = (status: Status) => {
  useCloud.setState({ status, at: Date.now() })
  // "updated" is a one-off notice: it settles back to "saved" after a few seconds
  if (calm) clearTimeout(calm)
  if (status === 'updated') calm = setTimeout(() => useCloud.getState().status === 'updated' && useCloud.setState({ status: 'saved' }), 5000)
}
const CHECK_EVERY_MS = 10 * 60 * 1000
/** Hard stop: never more than this many saves a minute from one device, whatever goes wrong. */
const MAX_SAVES_PER_MIN = 20
const recentSaves: number[] = []
function allowSave() {
  const now = Date.now()
  while (recentSaves.length && now - recentSaves[0] > 60_000) recentSaves.shift()
  if (recentSaves.length >= MAX_SAVES_PER_MIN) return false
  recentSaves.push(now)
  return true
}

/* ---------- what syncs ---------- */
const SETUP_FIELDS: Record<string, string[]> = {
  tune: ['songs', 'clipSec'],
  feud: ['questions'],
  pictionary: ['words', 'rounds'],
  chaat: ['turnSec', 'skips', 'rounds'],
  b2b: ['rounds'],
  charades: ['prompts'],
}

interface SetupDoc {
  settings: AppState['settings']
  players: AppState['players']
  teams: AppState['teams']
  games: Record<string, Record<string, unknown>>
}

function setupOf(s: AppState): SetupDoc {
  const games: SetupDoc['games'] = {}
  GAMES.forEach((g, i) => {
    const fields = SETUP_FIELDS[g.kind]
    const d = s.games[i]?.data as unknown as Record<string, unknown> | undefined
    if (!fields || !d) return
    games[g.id] = Object.fromEntries(fields.filter((f) => d[f] !== undefined).map((f) => [f, d[f]]))
  })
  return { settings: s.settings, players: s.players, teams: s.teams, games }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

function applySetup(doc: SetupDoc) {
  useStore.getState().set((s) => {
    if (doc.settings) s.settings = { ...s.settings, ...doc.settings }
    if (doc.players) s.players = doc.players
    if (doc.teams) s.teams = doc.teams
    GAMES.forEach((g, i) => {
      const remote = doc.games?.[g.id]
      const d = s.games[i]?.data as unknown as Record<string, unknown> | undefined
      if (!remote || !d) return
      for (const [f, v] of Object.entries(remote)) {
        if (same(d[f], v)) continue
        d[f] = v
        // lists the game deals from get re-dealt when they change
        if (g.kind === 'tune' && f === 'songs') (d as unknown as { setlist: number[][] }).setlist = makeSetlist(v as never)
        if ((g.kind === 'pictionary' && f === 'words') || (g.kind === 'charades' && f === 'prompts'))
          (d as unknown as { order: number[] }).order = shuffle([...(v as string[]).keys()])
      }
    })
  })
}

/* ---------- one synced list ---------- */
type Flat = Record<string, unknown>
interface Spec<T> {
  key: string
  read: () => T
  apply: (data: T) => void
  /** true when this device has something worth keeping (not just the starter content) */
  hasContent: (data: T) => boolean
  /** split into independent pieces so edits from two devices can be merged piece by piece */
  flat: (data: T) => Flat
  unflat: (flat: Flat, remote: T, local: T) => T
  subscribe: (cb: () => void) => () => void
}

/** Three-way merge: a piece this device changed since the last sync keeps this device's version; everything else takes the cloud's. */
function merge<T>(spec: Spec<T>, base: T | null, local: T, remote: T): T {
  if (!base) return remote
  const b = spec.flat(base)
  const l = spec.flat(local)
  const r = spec.flat(remote)
  const out: Flat = {}
  for (const k of new Set([...Object.keys(r), ...Object.keys(l)])) {
    const v = same(l[k], b[k]) ? r[k] : l[k]
    if (v !== undefined) out[k] = v
  }
  return spec.unflat(out, remote, local)
}

function syncer<T>(spec: Spec<T>) {
  // cloud2: the Postgres-backed save (the earlier file store's revision numbers don't carry over)
  const metaKey = `cloud2-${spec.key}`
  type Meta = { rev: number; base: T | null }
  const loadMeta = (): Meta => {
    try {
      const m = JSON.parse(localStorage.getItem(metaKey) || '') as Meta
      return { rev: m.rev ?? 0, base: m.base ?? null }
    } catch {
      return { rev: 0, base: null }
    }
  }
  let meta = loadMeta()
  const saveMeta = () => {
    try {
      localStorage.setItem(metaKey, JSON.stringify(meta))
    } catch {
      /* storage full */
    }
  }
  const hashOf = (d: T | null) => (d == null ? '' : JSON.stringify(spec.flat(d)))
  const dirty = () => meta.base != null && hashOf(spec.read()) !== hashOf(meta.base)
  let timer: ReturnType<typeof setTimeout> | null = null
  let busy = false
  let again = false
  /** refused saves in a row; after a few, stop and wait for the next check instead of retrying */
  let refused = 0

  /** Bring in the cloud's copy, keeping any edits this device made since it last synced. */
  const takeRemote = (rev: number, remote: T) => {
    const local = spec.read()
    const hadEdits = dirty()
    const wasSynced = meta.base != null
    const merged = hadEdits ? merge(spec, meta.base, local, remote) : remote
    if (meta.base == null && spec.hasContent(local)) backupNow('Before loading from the cloud')
    if (!same(spec.flat(merged), spec.flat(local))) spec.apply(merged)
    meta = { rev, base: remote }
    saveMeta()
    setStatus(wasSynced && !hadEdits ? 'updated' : 'saved')
    if (hadEdits && !same(spec.flat(merged), spec.flat(remote))) schedule(200) // send our part back up
  }

  async function pull(first = false) {
    try {
      if (first) setStatus('loading')
      const r = await fetch(`/api/sync?key=${spec.key}`, { cache: 'no-store' })
      if (!r.ok) throw new Error(String(r.status))
      useCloud.setState({ checkedAt: Date.now() })
      const remote = (await r.json()) as { rev: number; data: T | null }
      if (!remote.data) {
        // nothing in the cloud yet: this device starts it if it has real content
        if (spec.hasContent(spec.read())) await push()
        else setStatus('saved')
        return
      }
      if (remote.rev === meta.rev) {
        if (dirty()) await push()
        else setStatus('saved')
        return
      }
      if (remote.rev > meta.rev) {
        const wasNew = meta.base == null
        takeRemote(remote.rev, remote.data)
        if (wasNew) setStatus('saved')
      }
    } catch {
      setStatus('offline')
    }
  }

  async function push() {
    if (busy) {
      again = true
      return
    }
    if (!allowSave()) {
      setStatus('retry')
      return
    }
    busy = true
    setStatus('saving')
    try {
      const data = spec.read()
      const r = await fetch('/api/sync', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: spec.key, baseRev: meta.rev, data }),
      })
      if (r.status === 409) {
        // another device saved first: merge its changes with ours, then send the result
        const remote = (await r.json()) as { rev: number; data: T | null }
        if (++refused > 2) {
          // something's off; don't loop. The next check (Sync now, or in 10 minutes) tries again.
          if (remote.data && remote.rev > meta.rev) meta = { rev: remote.rev, base: meta.base }
          saveMeta()
          setStatus('retry')
          return
        }
        if (remote.data) takeRemote(remote.rev, remote.data)
        else {
          meta = { rev: remote.rev, base: null }
          again = true
        }
      } else if (r.ok) {
        const { rev } = (await r.json()) as { rev: number }
        refused = 0
        meta = { rev, base: data }
        saveMeta()
        setStatus('saved')
      } else throw new Error(String(r.status))
    } catch {
      setStatus('offline')
    } finally {
      busy = false
      if (again) {
        again = false
        schedule()
      } else if (!['offline', 'retry'].includes(useCloud.getState().status) && (meta.base == null ? false : dirty())) schedule()
    }
  }

  function schedule(ms = 1500) {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      if (meta.base == null || dirty()) void push()
    }, ms)
  }

  let lastHash = hashOf(spec.read())
  return {
    /** Check the cloud now, unless a save is already on its way. */
    async check() {
      if (busy || timer) return
      refused = 0
      await pull()
    },
    start() {
      void pull(true)
      // the game store changes many times a second while a timer runs; look at the setup at most every half second
      let look: ReturnType<typeof setTimeout> | null = null
      const unsub = spec.subscribe(() => {
        if (look) return
        look = setTimeout(() => {
          look = null
          const h = hashOf(spec.read())
          if (h === lastHash) return
          lastHash = h
          if (meta.base == null ? spec.hasContent(spec.read()) : h !== hashOf(meta.base)) schedule()
        }, 500)
      })
      // back online after a dropout: send anything saved while offline
      const onOnline = () => !busy && !timer && void pull()
      window.addEventListener('online', onOnline)
      return () => {
        unsub()
        if (look) clearTimeout(look)
        window.removeEventListener('online', onOnline)
      }
    },
  }
}

/* ---------- the two lists ---------- */
const packNormal = (items: PackItem[]) => items.map((i) => [i.text, i.group, i.done])
const starterPack = JSON.stringify(SUGGESTED.map((s) => [s.text, s.group, false]))

/** Setup pieces: each setting, the roster, each team, each game's lists. */
function flatSetup(d: SetupDoc): Flat {
  const f: Flat = { players: d.players }
  for (const [k, v] of Object.entries(d.settings ?? {})) f[`settings.${k}`] = v
  for (const [k, v] of Object.entries(d.teams ?? {})) f[`teams.${k}`] = v
  for (const [g, fields] of Object.entries(d.games ?? {})) for (const [k, v] of Object.entries(fields)) f[`games.${g}.${k}`] = v
  return f
}
function unflatSetup(f: Flat, remote: SetupDoc): SetupDoc {
  const out: SetupDoc = { settings: { ...remote.settings }, players: remote.players, teams: { ...remote.teams }, games: {} }
  for (const [k, v] of Object.entries(f)) {
    const [head, a, b] = k.split('.')
    if (head === 'players') out.players = v as SetupDoc['players']
    else if (head === 'settings') (out.settings as unknown as Flat)[a] = v
    else if (head === 'teams') (out.teams as unknown as Flat)[a] = v
    else if (head === 'games') (out.games[a] ??= {})[b] = v
  }
  return out
}
/** Packing pieces: one per item, so a tick on one device and an added item on another both survive. */
const flatPack = (items: PackItem[]): Flat => Object.fromEntries(items.map((i) => [i.id, i]))
function unflatPack(f: Flat, remote: PackItem[], local: PackItem[]): PackItem[] {
  const order = [...remote.map((i) => i.id), ...local.map((i) => i.id).filter((k) => !remote.some((r) => r.id === k))]
  return order.filter((k) => f[k]).map((k) => f[k] as PackItem)
}
let starterSetup = ''

/** Start syncing on the host screen. Returns a stop function. */
export function startCloudSync() {
  if (typeof window === 'undefined' || !('fetch' in window)) return () => {}
  if (!starterSetup) {
    // what a brand-new device looks like, so it never overwrites real data with blanks
    const blank = useStore.getInitialState?.() as AppState | undefined
    starterSetup = blank ? JSON.stringify(setupOf(blank)) : ''
  }
  const setup = syncer<SetupDoc>({
    key: `${EVENT}-setup`,
    read: () => setupOf(useStore.getState()),
    apply: applySetup,
    hasContent: (d) => JSON.stringify(d) !== starterSetup,
    flat: flatSetup,
    unflat: (f, remote) => unflatSetup(f, remote),
    subscribe: (cb) => useStore.subscribe(cb),
  })
  const pack = syncer<PackItem[]>({
    key: `${EVENT}-packing`,
    read: () => usePacking.getState().items,
    apply: (items) => usePacking.setState({ items: renameGroups(items) }),
    hasContent: (items) => JSON.stringify(packNormal(items)) !== starterPack,
    flat: flatPack,
    unflat: unflatPack,
    subscribe: (cb) => usePacking.subscribe(cb),
  })
  const a = setup.start()
  const b = pack.start()
  checkNow = async () => {
    setStatus('loading')
    await Promise.all([setup.check(), pack.check()])
    if (useCloud.getState().status === 'loading') setStatus('saved')
  }
  // a quiet look every 10 minutes while the host page is on screen; nothing changes unless something did
  const every = setInterval(() => {
    if (document.visibilityState === 'visible') void Promise.all([setup.check(), pack.check()])
  }, CHECK_EVERY_MS)
  return () => {
    a()
    b()
    clearInterval(every)
    checkNow = async () => {}
  }
}

let checkNow: () => Promise<void> = async () => {}
/** The Sync now button: fetch anything changed on another device right away. */
export const syncNow = () => checkNow()
