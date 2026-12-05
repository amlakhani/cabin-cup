import { GAMES } from './games'
import type {
  AppState,
  CharadesData,
  GameState,
  HeatsData,
  LineupData,
  MatchData,
  ChopsticksData,
  TuneData,
  PictionaryData,
  B2BData,
  FeudData,
  ChaatData,
  MemoryData,
  Placement,
  RelayData,
  TTTData,
  TeamId,
  TotalsData,
} from './store'
import { TEAM_IDS, useStore, chaatNeed, memoryTally } from './store'

export const DUELS_PER_HEAT = 8

export interface ScoreSheet {
  scores: Record<TeamId, number | null>
  secondary?: Record<TeamId, number>
  complete: boolean
}

export function seriesWins(s: TTTData['series'][number]) {
  const a = s.boards.filter((b) => b === 'a').length
  const b = s.boards.filter((b) => b === 'b').length
  const winner: 'a' | 'b' | null = a >= 2 ? 'a' : b >= 2 ? 'b' : null
  return { a, b, winner }
}

export function computeSheet(index: number, gs: GameState): ScoreSheet {
  const kind = GAMES[index].kind
  const empty = { A: null, B: null, C: null } as Record<TeamId, number | null>
  switch (kind) {
    case 'memory-board': {
      const t = memoryTally(gs.data as MemoryData)
      const scores = { ...empty }
      TEAM_IDS.forEach((k) => (scores[k] = t.totals[k] ?? null))
      return { scores, complete: t.done }
    }
    case 'totals': {
      const d = gs.data as TotalsData
      const scores = { ...empty }
      TEAM_IDS.forEach((t) => (scores[t] = d.scores[t] ?? null))
      return { scores, complete: TEAM_IDS.every((t) => d.scores[t] != null) }
    }
    case 'heats': {
      const d = gs.data as HeatsData
      const scores = { A: 0, B: 0, C: 0 } as Record<TeamId, number | null>
      d.heats.forEach((h) => {
        if (h.aWins == null) return
        scores[h.a] = (scores[h.a] ?? 0) + h.aWins
        scores[h.b] = (scores[h.b] ?? 0) + ((h.total ?? DUELS_PER_HEAT) - h.aWins)
      })
      return { scores, complete: d.heats.every((h) => h.aWins != null) }
    }
    case 'tictactoe': {
      const d = gs.data as TTTData
      const scores = { A: 0, B: 0, C: 0 } as Record<TeamId, number | null>
      const diff = { A: 0, B: 0, C: 0 } as Record<TeamId, number>
      d.series.forEach((s) => {
        const w = seriesWins(s)
        diff[s.a] += w.a - w.b
        diff[s.b] += w.b - w.a
        if (w.winner === 'a') scores[s.a] = (scores[s.a] ?? 0) + 1
        if (w.winner === 'b') scores[s.b] = (scores[s.b] ?? 0) + 1
      })
      return {
        scores,
        secondary: diff,
        complete: d.series.every((s) => seriesWins(s).winner),
      }
    }
    case 'lineup': {
      const d = gs.data as LineupData
      const scores = { A: 0, B: 0, C: 0 } as Record<TeamId, number | null>
      d.rounds.forEach((r) => {
        if (r.winner) scores[r.winner] = (scores[r.winner] ?? 0) + 1
      })
      return {
        scores,
        complete: d.rounds.length > 0 && d.rounds.every((r) => r.winner),
      }
    }
    case 'relay': {
      const d = gs.data as RelayData
      const scores = { ...empty }
      TEAM_IDS.forEach((t) => (scores[t] = d.scores[t] ?? null))
      return { scores, complete: TEAM_IDS.every((t) => d.scores[t] != null) }
    }
    case 'match': {
      const d = gs.data as MatchData
      const scores = { ...d.scores } as Record<TeamId, number | null>
      const found = TEAM_IDS.reduce((n, t) => n + d.scores[t], 0)
      // the host types each team's pairs at the end; any count entered settles it
      return { scores, complete: found > 0 }
    }
    case 'chopsticks': {
      const d = gs.data as ChopsticksData
      const scores = { A: 0, B: 0, C: 0 } as Record<TeamId, number | null>
      let complete = d.rounds > 0
      TEAM_IDS.forEach((t) => {
        for (let r = 0; r < d.rounds; r++) {
          const v = d.counts[t][r]
          if (v == null) complete = false
          else scores[t] = (scores[t] ?? 0) + v
        }
      })
      return { scores, complete }
    }
    case 'tune':
    case 'pictionary': {
      const d = gs.data as TuneData | PictionaryData
      const scores = { ...d.scores } as Record<TeamId, number | null>
      // Only call it finished in the last round, so ties don't flag mid-game.
      const done =
        kind === 'tune'
          ? (d as TuneData).round >= 2 && (d as TuneData).pos >= (d as TuneData).setlist[2].length - 1
          : TEAM_IDS.every((t) => ((d as PictionaryData).turns?.[t] ?? 0) >= ((d as PictionaryData).rounds ?? 1))
      return { scores, complete: done }
    }
    case 'b2b': {
      const d = gs.data as B2BData
      const scores = { A: 0, B: 0, C: 0 } as Record<TeamId, number | null>
      let complete = true
      TEAM_IDS.forEach((t) => {
        for (let r = 0; r < d.rounds; r++) {
          const v = d.scores[t][r]
          if (v == null) complete = false
          else scores[t] = (scores[t] ?? 0) + v
        }
      })
      return { scores, complete }
    }
    case 'chaat': {
      const d = gs.data as ChaatData
      const teams = useStore.getState().teams
      const complete = TEAM_IDS.every((t) => d.turns[t] >= chaatNeed(d, teams, t))
      return { scores: { ...d.scores }, complete }
    }
    case 'feud': {
      const d = gs.data as FeudData
      const scores = { A: 0, B: 0, C: 0 } as Record<TeamId, number | null>
      Object.values(d.awards).forEach((a) => {
        if (a.team) scores[a.team] = (scores[a.team] ?? 0) + a.points
      })
      const complete = d.questions.length > 0 && d.questions.every((q) => d.awards[q.id])
      return { scores, complete }
    }
    case 'charades': {
      const d = gs.data as CharadesData
      const scores = { A: 0, B: 0, C: 0 } as Record<TeamId, number | null>
      d.turns.forEach((t) => (scores[t.team] = (scores[t.team] ?? 0) + t.correct))
      return { scores, complete: d.active == null && d.turns.every((t) => t.done) }
    }
  }
}

export interface Ranking {
  order: TeamId[]
  ties: TeamId[][] // unresolved groups
  groups: TeamId[][] // all equal-score groups (size>1), resolved or not
}

export function rank(sheet: ScoreSheet, tieOrder: TeamId[]): Ranking {
  const val = (t: TeamId) => sheet.scores[t] ?? -Infinity
  const sec = (t: TeamId) => sheet.secondary?.[t] ?? 0
  const sorted = [...TEAM_IDS].sort((x, y) => val(y) - val(x) || sec(y) - sec(x))
  const groups: TeamId[][] = []
  for (const t of sorted) {
    const g = groups[groups.length - 1]
    if (g && val(g[0]) === val(t) && sec(g[0]) === sec(t)) g.push(t)
    else groups.push([t])
  }
  const ties: TeamId[][] = []
  const order: TeamId[] = []
  for (const g of groups) {
    if (g.length === 1) {
      order.push(g[0])
      continue
    }
    const resolved = g.every((t) => tieOrder.includes(t))
    if (resolved) order.push(...[...g].sort((a, b) => tieOrder.indexOf(a) - tieOrder.indexOf(b)))
    else {
      ties.push(g)
      order.push(...g)
    }
  }
  return { order, ties, groups: groups.filter((g) => g.length > 1) }
}

export function placementFromOrder(order: TeamId[]): Placement {
  const p = {} as Placement
  order.forEach((t, i) => (p[t] = (i + 1) as 1 | 2 | 3))
  return p
}

export function standings(s: AppState) {
  const totals = { A: 0, B: 0, C: 0 } as Record<TeamId, number>
  const wins = { A: 0, B: 0, C: 0 } as Record<TeamId, number>
  s.games.forEach((g) => {
    if (!g.result) return
    TEAM_IDS.forEach((t) => {
      totals[t] += g.result!.points[t]
      if (g.result!.placement[t] === 1) wins[t]++
    })
  })
  const order = [...TEAM_IDS].sort((a, b) => totals[b] - totals[a] || wins[b] - wins[a])
  const played = s.games.filter((g) => g.result).length
  return { totals, wins, order, played }
}

/** Duels in a head-to-head matchup: one per pair of players, capped by the smaller team. */
/** Duels in a matchup: one per player on the bigger team (the smaller team sends some players twice). */
export function heatDuels(s: Pick<AppState, 'teams'>, a: TeamId, b: TeamId) {
  const n = Math.max(s.teams[a].members.length, s.teams[b].members.length)
  return n > 0 ? n : DUELS_PER_HEAT
}

/** Small seeded random so pairings stay put between screens until the host re-shuffles. */
function seeded(seed: number) {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}
function shuffled<T>(xs: T[], rnd: () => number) {
  const out = [...xs]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * Random player pairings for a matchup, split into waves of `cups` duels.
 * Everyone on both teams plays once; when one team is bigger, players from the smaller team
 * who already had a turn go again (picked at random, no one twice before everyone has gone twice).
 */
export function heatWaves(s: Pick<AppState, 'teams' | 'players'>, a: TeamId, b: TeamId, cups: number, seed = 0, heat = 0) {
  const name = (id: string) => s.players.find((p) => p.id === id)?.name ?? '?'
  const n = heatDuels(s, a, b)
  const rnd = seeded(seed * 7919 + heat * 104729 + 17)
  const fill = (ids: string[]) => {
    if (!ids.length) return Array.from({ length: n }, (_, i) => `Player ${i + 1}`)
    const out: string[] = []
    while (out.length < n) out.push(...shuffled(ids, rnd).map(name))
    return out.slice(0, n)
  }
  const as = fill(s.teams[a].members)
  const bs = fill(s.teams[b].members)
  const pairs = Array.from({ length: n }, (_, i) => ({ a: as[i], b: bs[i] }))
  const waves: (typeof pairs)[] = []
  for (let i = 0; i < pairs.length; i += cups) waves.push(pairs.slice(i, i + cups))
  return waves
}
