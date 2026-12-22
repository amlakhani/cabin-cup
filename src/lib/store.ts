import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import {
  GAMES,
  DEFAULT_CHARADES_PROMPTS,
  DEFAULT_LINEUP_CATEGORIES,
} from './games'

export type TeamId = 'A' | 'B' | 'C'
export const TEAM_IDS: TeamId[] = ['A', 'B', 'C']
export const CABIN_TEAM_NAMES: Record<TeamId, string> = {
  A: 'Team Dabeli Dominators',
  B: 'Team Dhokla Destroyers',
  C: 'Team Thepla Travellers',
}
/** A team's display name: what the host typed, or "Team 1/2/3" if it's still blank. */
export function teamName(teams: Record<TeamId, { name: string }>, t: TeamId) {
  return teams[t]?.name?.trim() || `Team ${{ A: 1, B: 2, C: 3 }[t]}`
}
/** Short form for tight spots: drops a leading "Team " from typed names (keeps "Team 1"). */
export function shortTeamName(teams: Record<TeamId, { name: string }>, t: TeamId) {
  const n = teamName(teams, t)
  return /^Team \d$/.test(n) ? n : n.replace(/^Team /, '')
}
/** Grid classes sized to the team count (kept literal so Tailwind sees them). */
export const TEAM_GRID = 'grid-cols-3'
export const TEAM_GRID_MD = 'md:grid-cols-3'
export const TEAM_WORD = 'three'

export type ShowView =
  | 'welcome'
  | 'teams'
  | 'rules'
  | 'play'
  | 'result'
  | 'standings'
  | 'champion'

export interface Player {
  id: string
  name: string
}

export interface Team {
  name: string
  color: ColorKey
  members: string[]
  captain: string | null
}

export const COLORS = {
  // hex fills a chip or a card; text is the same colour deep enough to read on the paper table
  ember: { label: 'Ember', hex: '#F2683C', ink: '#2A0F05', text: '#C2410C' },
  glacier: { label: 'Glacier', hex: '#5AB0F0', ink: '#04182A', text: '#1D6FB0' },
  meadow: { label: 'Meadow', hex: '#A6D65A', ink: '#142205', text: '#4A7A16' },
  plum: { label: 'Plum', hex: '#C784F0', ink: '#200833', text: '#8A3DBF' },
  marigold: { label: 'Marigold', hex: '#F5C143', ink: '#2B1E00', text: '#946500' },
  rose: { label: 'Rose', hex: '#F27A9E', ink: '#2E0816', text: '#C23A66' },
} as const
export type ColorKey = keyof typeof COLORS

export interface Timer {
  label: string
  duration: number // ms
  endsAt: number | null // epoch ms while running
  remaining: number // ms when paused
  running: boolean
  stamp: number
}

export type Placement = Record<TeamId, 1 | 2 | 3>

export interface GameResult {
  placement: Placement
  points: Record<TeamId, number>
  scores: Partial<Record<TeamId, number>>
  lockedAt: number
}

/* ---------- per-game data ---------- */
export interface TotalsData {
  scores: Partial<Record<TeamId, number>>
}
export interface Heat {
  a: TeamId
  b: TeamId
  aWins: number | null
  total: number | null // duels in this matchup, frozen when scored
}
export interface HeatsData {
  heats: Heat[]
  active: number
  cups: 1 | 2 | 4 | 8
  wave: number
  call: { word: string; id: number } | null
  /** changes when the host re-shuffles the player pairings */
  seed?: number
}
export type StudySecs = 30 | 45 | 60 | 75 | 90
/** Default study time for each Memorize board: Warm-up 30 s, Tricky 45 s, Brutal 60 s. */
export const BOARD_STUDY: StudySecs[] = [30, 45, 60]
export interface MemoryData {
  board: 0 | 1 | 2
  study: StudySecs
  stage: 'setup' | 'study' | 'write' | 'reveal'
  /** running total across the boards (kept in step with boardScores) */
  scores: Partial<Record<TeamId, number>>
  /** correct items per team for each of the three boards */
  boardScores?: Partial<Record<TeamId, number>>[]
}
export interface Series {
  a: TeamId
  b: TeamId
  boards: ('a' | 'b' | 'draw')[]
}
export interface TTTData {
  series: Series[]
  active: number
}
export interface LineupData {
  categories: string[]
  rounds: { category: string; winner: TeamId | null }[]
  current: number // index into rounds, -1 = none
}
export interface RelayData {
  cups: number
  finish: 'edge' | 'line'
  order: TeamId[]
  active: number
  scores: Partial<Record<TeamId, number>>
}
export interface MatchData {
  pairs: number
  order: TeamId[]
  turn: number
  scores: Record<TeamId, number>
  log: { team: TeamId; hit: boolean }[]
  lastResult: { kind: 'match' | 'miss'; team: TeamId; id: number } | null
}
export interface ChopsticksData {
  lineups: Record<TeamId, string[]> // player ids in turn order
  rounds: number
  round: number
  counts: Record<TeamId, (number | null)[]>
}
export interface CharadesTurn {
  team: TeamId
  correct: number
  passed: number
  done: boolean
  log: { text: string; result: 'correct' | 'pass' }[]
}
export interface CharadesData {
  prompts: string[]
  order: number[]
  cursor: number
  turns: CharadesTurn[]
  active: number | null // index in turns while live
  extra: boolean
}

export type GameData =
  | TotalsData
  | HeatsData
  | MemoryData
  | TTTData
  | LineupData
  | RelayData
  | MatchData
  | ChopsticksData
  | CharadesData

export interface GameState {
  data: GameData
  tieOrder: TeamId[]
  tiebreak: boolean
  override: Placement | null
  result: GameResult | null
}

export interface Pulse {
  id: number
  kind:
    | 'score'
    | 'match'
    | 'miss'
    | 'correct'
    | 'pass'
    | 'finish'
    | 'round'
    | 'call'
    | 'flip'
  team?: TeamId
  text?: string
}

export interface Settings {
  title: string
  subtitle: string
  place: string
  date: string
  points: [number, number, number]
  sound: boolean
}

export interface AppState {
  settings: Settings
  players: Player[]
  teams: Record<TeamId, Team>
  current: number
  view: ShowView
  games: GameState[]
  timer: Timer | null
  pulse: Pulse | null
  revealStep: number
  version: number
}

/* ---------- helpers ---------- */
export const uid = () => Math.random().toString(36).slice(2, 9)

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function initialData(kind: string): GameData {
  switch (kind) {
    case 'heats':
      return {
        heats: [
          { a: 'A', b: 'B', aWins: null, total: null },
          { a: 'B', b: 'C', aWins: null, total: null },
          { a: 'C', b: 'A', aWins: null, total: null },
        ],
        active: 0,
        cups: 4,
        wave: 0,
        call: null,
        seed: Math.floor(Math.random() * 1e9),
      }
    case 'memory-board':
      return { board: 0, study: BOARD_STUDY[0], stage: 'setup', scores: {}, boardScores: [{}, {}, {}] }
    case 'tictactoe':
      return {
        series: [
          { a: 'A', b: 'B', boards: [] },
          { a: 'B', b: 'C', boards: [] },
          { a: 'C', b: 'A', boards: [] },
        ],
        active: 0,
      }
    case 'lineup':
      return {
        categories: [...DEFAULT_LINEUP_CATEGORIES],
        rounds: [],
        current: -1,
      }
    case 'relay':
      return { cups: 25, finish: 'edge', order: ['A', 'B', 'C'], active: 0, scores: {} }
    case 'match':
      return { pairs: 12, order: ['A', 'B', 'C'], turn: 0, scores: { A: 0, B: 0, C: 0 }, log: [], lastResult: null }
    case 'chopsticks':
      return { lineups: { A: [], B: [], C: [] }, rounds: 8, round: 0, counts: { A: [], B: [], C: [] } }
    case 'charades':
      return {
        prompts: [...DEFAULT_CHARADES_PROMPTS],
        order: shuffle([...DEFAULT_CHARADES_PROMPTS.keys()]),
        cursor: 0,
        turns: ['A', 'B', 'C', 'A', 'B', 'C'].map((t) => ({
          team: t as TeamId,
          correct: 0,
          passed: 0,
          done: false,
          log: [],
        })),
        active: null,
        extra: false,
      }
    default:
      return { scores: {} }
  }
}

/** Fresh scores for a game, keeping what the host set up (the charades prompts). */
export function freshKeepingSetup(kind: string, old: GameData | undefined): GameData {
  const fresh = initialData(kind)
  if (!old) return fresh
  if (kind === 'charades') {
    const o = old as CharadesData
    return o.prompts ? { ...(fresh as CharadesData), prompts: o.prompts, order: shuffle([...o.prompts.keys()]) } : fresh
  }
  return fresh
}

const backupKey = () => `${STORAGE_KEY}-backups`
export interface Backup {
  at: number
  raw: string
  why: string
}
/** Copies what's saved in this browser right now (keeps the last 5), so a reset can be undone. */
export function backupNow(why = 'Before reset') {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const list = readBackups().filter((b) => b.raw !== raw)
    list.unshift({ at: Date.now(), raw, why })
    localStorage.setItem(backupKey(), JSON.stringify(list.slice(0, 5)))
  } catch {
    /* storage full or blocked */
  }
}
export function readBackups(): Backup[] {
  try {
    const v = JSON.parse(localStorage.getItem(backupKey()) || '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
/** Puts a saved copy back and reloads (older copies are upgraded on load). */
export function restoreRaw(raw: string) {
  backupNow('Before restoring')
  localStorage.setItem(STORAGE_KEY, raw)
  location.reload()
}

export function freshGames(): GameState[] {
  return GAMES.map((g) => ({
    data: initialData(g.kind),
    tieOrder: [],
    tiebreak: false,
    override: null,
    result: null,
  }))
}

const initialState: AppState = {
  settings: {
    title: "Crazy Family’s Cabin Cup",
    subtitle: 'Game Night',
    place: 'Living room',
    date: '2026',
    points: [10, 6, 3],
    sound: true,
  },
  players: [],
  teams: {
    A: { name: CABIN_TEAM_NAMES.A, color: 'ember', members: [], captain: null },
    B: { name: CABIN_TEAM_NAMES.B, color: 'marigold', members: [], captain: null },
    C: { name: CABIN_TEAM_NAMES.C, color: 'meadow', members: [], captain: null },
  },
  current: 0,
  view: 'welcome',
  games: freshGames(),
  timer: null,
  pulse: null,
  revealStep: 0,
  version: 1,
}

/* ---------- store ---------- */
interface Actions {
  set: (fn: (s: AppState) => void) => void
  replace: (s: AppState) => void
  undo: () => void
  canUndo: () => boolean
  emit: (p: Omit<Pulse, 'id'>) => void
  startTimer: (label: string, seconds: number) => void
  pauseTimer: () => void
  resumeTimer: () => void
  clearTimer: () => void
  addTime: (seconds: number) => void
  resetAll: (keepSetup?: boolean) => void
}

export type Store = AppState & Actions

export const STORAGE_KEY = 'cabin-cup-v3'

const history: AppState[] = []
const MAX_HISTORY = 60

export function snapshot(s: AppState): AppState {
  const {
    settings, players, teams, current, view, games, timer, pulse, revealStep, version,
  } = s
  return JSON.parse(
    JSON.stringify({ settings, players, teams, current, view, games, timer, pulse, revealStep, version }),
  )
}

export const useStore = create<Store>()(
  persist(
    immer((set, get) => ({
      ...initialState,
      set: (fn) => {
        history.push(snapshot(get()))
        if (history.length > MAX_HISTORY) history.shift()
        set((s) => {
          fn(s)
        })
      },
      replace: (next) => set(() => ({ ...next })),
      undo: () => {
        const prev = history.pop()
        if (prev) set(() => ({ ...prev, pulse: null }))
      },
      canUndo: () => history.length > 0,
      emit: (p) =>
        set((s) => {
          s.pulse = { ...p, id: Date.now() + Math.random() }
        }),
      startTimer: (label, seconds) =>
        set((s) => {
          const d = seconds * 1000
          s.timer = {
            label,
            duration: d,
            endsAt: Date.now() + d,
            remaining: d,
            running: true,
            stamp: Date.now(),
          }
        }),
      pauseTimer: () =>
        set((s) => {
          if (!s.timer || !s.timer.running || !s.timer.endsAt) return
          s.timer.remaining = Math.max(0, s.timer.endsAt - Date.now())
          s.timer.running = false
          s.timer.endsAt = null
        }),
      resumeTimer: () =>
        set((s) => {
          if (!s.timer || s.timer.running || s.timer.remaining <= 0) return
          s.timer.endsAt = Date.now() + s.timer.remaining
          s.timer.running = true
        }),
      clearTimer: () =>
        set((s) => {
          s.timer = null
        }),
      addTime: (sec) =>
        set((s) => {
          if (!s.timer) return
          if (s.timer.running && s.timer.endsAt) s.timer.endsAt += sec * 1000
          else s.timer.remaining = Math.max(0, s.timer.remaining + sec * 1000)
          s.timer.duration += sec * 1000
        }),
      resetAll: (keepSetup = false) => {
        backupNow()
        history.length = 0
        if (keepSetup) {
          // New night, same setup: scores and progress clear; roster, teams and prompts stay.
          set((s) => {
            s.games = GAMES.map((g, i) => ({ ...freshGames()[i], data: freshKeepingSetup(g.kind, s.games[i]?.data) }))
            s.current = 0
            s.view = 'welcome'
            s.timer = null
            s.pulse = null
            s.revealStep = 0
          })
          return
        }
        set(() => ({ ...snapshot({ ...initialState, games: freshGames() } as AppState) }))
      },
    })),
    {
      name: STORAGE_KEY,
      version: 3,
      // Swap an older built-in charades list for the current one, unless the host edited it.
      migrate: (persisted, from) => {
        const st = persisted as AppState
        if (from < 3 && st?.games) {
          const i = GAMES.findIndex((g) => g.kind === 'charades')
          const d = st.games[i]?.data as CharadesData | undefined
          if (d && ((d.prompts.length === 40 || d.prompts.length === 139) && d.prompts[0] === 'Brushing your teeth' || d.prompts.length === 137 && d.prompts[0] === 'Brushing teeth')) {
            d.prompts = [...DEFAULT_CHARADES_PROMPTS]
            d.order = shuffle([...d.prompts.keys()])
            d.cursor = 0
          }
        }
        return st
      },
      // Only the host window writes; the TV window is read-only.
      storage: createJSONStorage(() => ({
        getItem: (k) => localStorage.getItem(k),
        setItem: (k, v) => {
          if (!location.pathname.replace(/\/+$/, '').endsWith('/show')) localStorage.setItem(k, v)
        },
        removeItem: (k) => localStorage.removeItem(k),
      })),
      partialize: (s) => snapshot(s),
    },
  ),
)

/* ---------- cross-window sync ---------- */
const CHANNEL = 'cabin-cup-sync'

export function startHostSync() {
  if (typeof BroadcastChannel === 'undefined') return () => {}
  const ch = new BroadcastChannel(CHANNEL)
  const send = () => ch.postMessage({ type: 'state', state: snapshot(useStore.getState()) })
  const unsub = useStore.subscribe(() => send())
  ch.onmessage = (e) => {
    if (e.data?.type === 'hello') send()
  }
  send()
  return () => {
    unsub()
    ch.close()
  }
}

export function startShowSync() {
  // Fallback: the storage event fires in other windows when localStorage changes.
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) useStore.persist.rehydrate()
  }
  window.addEventListener('storage', onStorage)
  if (typeof BroadcastChannel === 'undefined')
    return () => window.removeEventListener('storage', onStorage)
  const ch = new BroadcastChannel(CHANNEL)
  ch.onmessage = (e) => {
    if (e.data?.type === 'state') useStore.getState().replace(e.data.state)
  }
  ch.postMessage({ type: 'hello' })
  return () => {
    ch.close()
    window.removeEventListener('storage', onStorage)
  }
}

/** Memorize the Board: each board's counts, and each team's running total across the boards. */
export function memoryTally(d: { boardScores?: Partial<Record<TeamId, number>>[]; scores: Partial<Record<TeamId, number>> }) {
  // saves from before boards were scored separately keep their single count on the first board
  const boards = d.boardScores ?? [{ ...d.scores }, {}, {}]
  const totals = {} as Partial<Record<TeamId, number>>
  TEAM_IDS.forEach((t) => {
    const vals = boards.map((b) => b[t]).filter((v): v is number => v != null)
    if (vals.length) totals[t] = vals.reduce((a, v) => a + v, 0)
  })
  const scored = boards.map((b) => TEAM_IDS.every((t) => b[t] != null))
  return { boards, totals, scored, done: scored.every(Boolean) }
}
