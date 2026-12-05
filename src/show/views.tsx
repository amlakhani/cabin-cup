import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import { Crown, Clock, Swords, Users } from 'lucide-react'
import { GAMES } from '@/lib/games'
import { useStore, COLORS, TEAM_IDS, TEAM_GRID, type TeamId, teamName} from '@/lib/store'
import { standings } from '@/lib/scoring'
import { useTeam } from '@/lib/hooks'
import { NumberTicker } from '@/components/fx/number-ticker'
import { celebrate } from '@/components/fx/confetti'
import { Dealt } from '@/components/fx/bump'
import { ordinal, teamCard } from '@/lib/utils'
import { ease } from './parts'
import { GameScene } from './scenes'
import { EVENT } from '@/lib/event'

const stagger = (i: number, base = 0) => ({
  initial: { opacity: 0, y: 14, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  transition: { duration: 0.35, ease, delay: base + i * 0.05 },
})

/* ---------- welcome (the hero moment) ---------- */
export function WelcomeView() {
  const settings = useStore((s) => s.settings)
  const teams = useStore((s) => s.teams)
  const hasTeams = TEAM_IDS.every((t) => teams[t].members.length)
  const words = settings.title.split(' ')
  return (
    <div className="relative flex h-full flex-col items-center justify-center text-center">
      <motion.div {...stagger(0)} className="relative text-[1.8rem] text-sand">
        {settings.subtitle}
      </motion.div>
      <h1 className="relative mt-4 font-display text-[12rem] font-semibold leading-[0.95] tracking-[-0.04em]">
        {words.map((w, i) => (
          <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
            <motion.span
              className="inline-block"
              initial={{ y: '105%' }}
              animate={{ y: '0%' }}
              transition={{ duration: 0.4, ease, delay: 0.05 + i * 0.08 }}
            >
              {w}
              {i < words.length - 1 && ' '}
            </motion.span>
          </span>
        ))}
      </h1>
      <motion.div {...stagger(0, 0.3)} className="relative mt-8 text-[2rem] text-sand">
        {[settings.place, settings.date].filter(Boolean).join(', ')}
      </motion.div>
      {hasTeams && (
        <div className="relative mt-16 flex gap-6">
          {TEAM_IDS.map((t, i) => (
            <Dealt key={t} i={i} delay={0.45} rotate={[-3, 2, -1.5][i]} from={i % 2 ? 1 : -1}>
            <span
              className="rounded-[1.2rem] px-8 pb-4 pt-3 font-display text-[1.9rem] font-semibold"
              style={{ background: COLORS[teams[t].color].hex, color: COLORS[teams[t].color].ink, boxShadow: 'inset 0 -5px 0 oklch(20% 0.014 255 / 0.18), var(--shadow-paper-sm)' }}
            >
              {teamName(teams, t)}
            </span>
            </Dealt>
          ))}
        </div>
      )}
      <motion.div {...stagger(0, 0.5)} className="relative mt-14 text-[1.4rem] text-dust">
        {GAMES.length} games, {TEAM_IDS.length} teams, {EVENT === 'trailer' ? 'bragging rights' : 'one cup'}
      </motion.div>
    </div>
  )
}

/* ---------- teams ---------- */
export function TeamsView() {
  const teams = useStore((s) => s.teams)
  const players = useStore((s) => s.players)
  const byId = Object.fromEntries(players.map((p) => [p.id, p.name]))
  return (
    <div className="flex h-full flex-col">
      <motion.h2 {...stagger(0)} className="font-display text-[3.6rem] font-semibold leading-none tracking-[-0.03em]">
        Your teams
      </motion.h2>
      <div className={`mt-8 grid min-h-0 flex-1 ${TEAM_GRID} gap-8`}>
        {TEAM_IDS.map((t, col) => {
          const c = COLORS[teams[t].color]
          return (
            <motion.div
              key={t}
              {...stagger(col, 0.05)}
              className="flex flex-col overflow-hidden rounded-[1.6rem] border"
              style={teamCard(c.hex)}
            >
              <div className="px-10 pb-4 pt-9">
                <div className="font-display text-[3.2rem] font-semibold leading-none tracking-[-0.03em]" style={{ color: c.text }}>
                  {teamName(teams, t)}
                </div>
                <div className="mt-2 flex items-center gap-2 text-[1.3rem] text-sand">
                  <Users className="size-5" /> {teams[t].members.length} players
                </div>
              </div>
              <ul className={`grid gap-1 px-10 pb-8 ${TEAM_IDS.length === 2 ? 'grid-cols-2 gap-x-10' : ''}`}>
                {teams[t].members.map((id, i) => (
                  <motion.li
                    key={id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, ease, delay: 0.2 + col * 0.05 + i * 0.04 }}
                    className="flex items-center justify-between border-t border-line py-[0.55rem] text-[1.75rem]"
                  >
                    {byId[id]}
                    {teams[t].captain === id && <Crown className="size-6 text-pear-deep" />}
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- rules ---------- */
export function RulesView({ index }: { index: number }) {
  const def = GAMES[index]
  return (
    <div className="grid h-full grid-cols-[0.9fr_1.1fr] gap-16">
      <div className="flex min-h-0 flex-col">
        <motion.div {...stagger(0)} className="text-[1.5rem] text-dust">
          Game <span className="font-display font-semibold text-cream">{def.number}</span> of {GAMES.length}
        </motion.div>
        <motion.h2
          {...stagger(1)}
          className="mt-2 font-display text-[5.4rem] font-semibold leading-[0.98] tracking-[-0.035em]"
        >
          {def.title}
        </motion.h2>
        <motion.div {...stagger(2)} className="mt-5 flex flex-wrap items-center gap-3">
          {def.skills.map((s) => (
            <span key={s} className="stock rounded-full px-5 pb-2 pt-1.5 text-[1.3rem] text-cream">
              {s}
            </span>
          ))}
          <span className="ml-2 flex items-center gap-2 text-[1.35rem] text-sand">
            <Clock className="size-6 shrink-0 text-dust" /> {def.format}
          </span>
        </motion.div>
        <motion.p {...stagger(3)} className="mt-5 max-w-[38rem] text-[2rem] leading-[1.3] text-cream">
          {def.objective}
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease, delay: 0.25 }}
          className="relative my-6 min-h-[10rem] max-w-[44rem] flex-1"
        >
          {def.kind === 'chaat' ? (
            <SampleChaatCard />
          ) : (
            <>
              {/* the signature: the scene laid on a torn strip of kraft paper */}
              <motion.div
                initial={{ opacity: 0, x: -60, rotate: -3 }}
                animate={{ opacity: 1, x: 0, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 22, delay: 0.1 }}
                className="kraft torn absolute inset-x-[-1rem] inset-y-0 drop-shadow-[0_6px_10px_oklch(20%_0.014_255/0.18)]"
              />
              <Dealt rotate={-0.8} delay={0.28} className="absolute inset-x-6 inset-y-5">
                <div className="sheet absolute inset-0 rounded-[1.4rem]" />
                <GameScene id={def.id} className="absolute inset-2 size-[calc(100%-1rem)]" />
              </Dealt>
            </>
          )}
        </motion.div>
        <div className="grid gap-4">
          <motion.div
            {...stagger(5)}
            className="sugar flex items-start gap-4 rounded-[1.4rem] px-6 py-4 text-[1.6rem] shadow-paper"
          >
            <Swords className="mt-1 size-7 shrink-0 text-blue" />
            <span>
              <span className="font-semibold text-cream">Tiebreaker. </span>
              <span className="text-cream">{def.tiebreak}</span>
            </span>
          </motion.div>
        </div>
      </div>
      <div className="flex flex-col justify-center gap-12">
        <div>
          <motion.h3 {...stagger(2)} className="text-[1.5rem] font-semibold text-dust">
            How to play
          </motion.h3>
          <ol className="mt-5 grid gap-6">
            {def.howTo.map((step, i) => (
              <motion.li key={i} {...stagger(3 + i)} className="grid grid-cols-[4rem_1fr] items-center gap-5">
                <motion.span
                  initial={{ rotate: -40, scale: 0.4 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 14, delay: 0.2 + i * 0.12 }}
                  className="stock-lg flex size-[4rem] items-center justify-center rounded-[1.1rem] font-display text-[1.8rem] font-semibold text-cream"
                >
                  {i + 1}
                </motion.span>
                <span className="text-[2.15rem] leading-[1.3]">{step}</span>
              </motion.li>
            ))}
          </ol>
        </div>
        <div>
          <motion.h3 {...stagger(6)} className="text-[1.5rem] font-semibold text-dust">
            House rules
          </motion.h3>
          <ul className="mt-4 grid gap-3">
            {def.rules.map((r, i) => (
              <motion.li key={r} {...stagger(7 + i)} className="flex items-baseline gap-4 text-[1.85rem] text-sand">
                <span className="size-[0.9rem] shrink-0 translate-y-[-0.15em] rounded-[0.3rem] bg-coral" />
                {r}
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

/* ---------- result reveal ---------- */
export function ResultView({ index }: { index: number }) {
  const result = useStore((s) => s.games[index].result)
  const teams = useStore((s) => s.teams)
  const def = GAMES[index]
  const fired = useRef<number | null>(null)
  useEffect(() => {
    if (!result || fired.current === result.lockedAt) return
    fired.current = result.lockedAt
    const winner = TEAM_IDS.find((t) => result.placement[t] === 1)!
    const id = setTimeout(() => celebrate([COLORS[teams[winner].color].hex, '#e9d86a']), 650)
    return () => clearTimeout(id)
  }, [result, teams])
  if (!result) return <div className="flex h-full items-center justify-center text-[2.4rem] text-sand">Results coming up…</div>
  // podium order: 2nd, 1st, 3rd
  const byPlace = [...TEAM_IDS].sort((a, b) => result.placement[a] - result.placement[b])
  const podium = [byPlace[1], byPlace[0], byPlace[2]].filter(Boolean)
  return (
    <div className="flex h-full flex-col">
      <motion.div {...stagger(0)} className="text-[1.5rem] text-dust">
        Game {def.number} result
      </motion.div>
      <motion.h2 {...stagger(1)} className="font-display text-[4.6rem] font-semibold tracking-[-0.03em]">
        {def.title}
      </motion.h2>
      <div className={`mt-6 grid flex-1 ${TEAM_GRID} items-end gap-8`}>
        {podium.map((t) => (
          <PodiumColumn
            key={t}
            t={t}
            place={result.placement[t]}
            points={result.points[t]}
            score={result.scores[t]}
            unit={def.unit}
          />
        ))}
      </div>
    </div>
  )
}

function PodiumColumn({
  t,
  place,
  points,
  score,
  unit,
}: {
  t: TeamId
  place: number
  points: number
  score?: number
  unit?: string
}) {
  const team = useTeam(t)
  const height = place === 1 ? '100%' : place === 2 ? '76%' : '56%'
  const delay = place === 3 ? 0 : place === 2 ? 0.15 : 0.3
  return (
    <div className="flex h-full flex-col justify-end">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease, delay: delay + 0.1 }}
        className="mb-5 text-center"
      >
        <div className="font-display text-[3.4rem] font-semibold leading-none tracking-[-0.03em]" style={{ color: team.textHex }}>
          {team.name}
        </div>
        {score != null && unit && (
          <div className="mt-2 text-[1.5rem] text-sand">
            {Number.isInteger(score) ? score : score.toFixed(1)} {unit}
          </div>
        )}
      </motion.div>
      <motion.div
        className="relative flex flex-col items-center justify-start overflow-hidden rounded-t-[1.6rem] pt-8"
        style={{ backgroundColor: team.hex, backgroundImage: 'var(--grain)', color: team.inkHex, boxShadow: 'inset 0 2px 0 oklch(100% 0 0 / 0.35), var(--shadow-paper)' }}
        initial={{ height: '0%' }}
        animate={{ height }}
        transition={{ duration: 0.4, ease, delay }}
      >
        {place === 1 && <Crown className="mb-2 size-14" strokeWidth={2.2} />}
        <div className="font-display text-[5.4rem] font-semibold leading-none tracking-[-0.04em]">{ordinal(place)}</div>
        <div className="mt-3 font-display text-[2.6rem] font-semibold">
          +<NumberTicker value={points} />
        </div>
      </motion.div>
    </div>
  )
}

/* ---------- standings ---------- */
export function StandingsView() {
  const s = useStore()
  const st = standings(s)
  const max = Math.max(1, ...TEAM_IDS.map((t) => st.totals[t]))
  return (
    <div className="flex h-full flex-col">
      <motion.div {...stagger(0)} className="text-[1.5rem] text-dust">
        After {st.played} of {GAMES.length} games
      </motion.div>
      <motion.h2 {...stagger(1)} className="font-display text-[5rem] font-semibold tracking-[-0.03em]">
        Standings
      </motion.h2>
      <div className="mt-12 grid flex-1 content-center gap-8">
        {st.order.map((t, i) => (
          <motion.div key={t} layout transition={{ duration: 0.4, ease }} className="grid grid-cols-[4.5rem_30rem_1fr_8rem] items-center gap-8">
            <span className="font-display text-[3rem] font-semibold text-dust">{i + 1}</span>
            <StandingName t={t} wins={st.wins[t]} />
            <div className="h-16 overflow-hidden rounded-[1.2rem] bg-raised shadow-[inset_0_2px_4px_oklch(20%_0.014_255/0.1)]">
              <motion.div
                className="h-full rounded-[1.2rem]"
                style={{ background: COLORS[s.teams[t].color].hex, boxShadow: 'inset 0 -5px 0 oklch(20% 0.014 255 / 0.15)' }}
                initial={{ width: 0 }}
                animate={{ width: `${(st.totals[t] / max) * 100}%` }}
                transition={{ duration: 0.4, ease, delay: 0.1 + i * 0.06 }}
              />
            </div>
            <NumberTicker value={st.totals[t]} className="text-right font-display text-[4rem] font-semibold tracking-[-0.03em]" />
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function StandingName({ t, wins }: { t: TeamId; wins: number }) {
  const team = useTeam(t)
  return (
    <div>
      <div className="font-display text-[2.8rem] font-semibold leading-none tracking-[-0.025em]" style={{ color: team.textHex }}>
        {team.name}
      </div>
      <div className="mt-1 text-[1.3rem] text-sand">
        {wins} game{wins === 1 ? '' : 's'} won
      </div>
    </div>
  )
}

/* ---------- champion ---------- */
export function ChampionView() {
  const s = useStore()
  const st = standings(s)
  const champ = st.order[0]
  const team = { ...s.teams[champ], name: teamName(s.teams, champ) }
  const c = COLORS[team.color]
  const byId = Object.fromEntries(s.players.map((p) => [p.id, p.name]))
  useEffect(() => {
    const id = setTimeout(() => celebrate([c.hex, '#e9d86a', '#5b8fd6'], true), 400)
    return () => clearTimeout(id)
  }, [c.hex])
  return (
    <div className="relative flex h-full flex-col items-center justify-center text-center">
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(50% 45% at 50% 40%, ${c.hex}33, transparent 70%)` }}
      />
      <motion.div {...stagger(0)}>
        <Crown className="size-24" style={{ color: c.text }} strokeWidth={1.8} />
      </motion.div>
      <motion.div {...stagger(1)} className="mt-6 text-[2rem] text-sand">
        {s.settings.title} champions
      </motion.div>
      <motion.h1
        {...stagger(2)}
        className="mt-2 font-display text-[14rem] font-semibold leading-[0.9] tracking-[-0.045em]"
        style={{ color: c.text }}
      >
        {team.name}
      </motion.h1>
      <motion.div {...stagger(3)} className="mt-6 font-display text-[3rem] font-semibold">
        <NumberTicker value={st.totals[champ]} /> points
      </motion.div>
      <motion.div {...stagger(4)} className="mt-10 flex max-w-[80rem] flex-wrap justify-center gap-x-8 gap-y-2 text-[2rem] text-sand">
        {team.members.map((id) => (
          <span key={id}>{byId[id]}</span>
        ))}
      </motion.div>
      <motion.div {...stagger(5)} className="mt-14 flex gap-10 text-[1.5rem] text-dust">
        {st.order.slice(1).map((t, i) => (
          <span key={t}>
            {ordinal(i + 2)}: {teamName(s.teams, t)}, {st.totals[t]}
          </span>
        ))}
      </motion.div>
    </div>
  )
}

/** Desi Chaat rules screen: an example card with what each part means. */
function SampleChaatCard() {
  const words = ['Triangle', 'Potato', 'Fried', 'Chutney']
  return (
    <div className="absolute inset-0 flex items-center gap-8">
      <div className="relative flex h-full max-h-[17rem] shrink-0 flex-col overflow-hidden rounded-[1.4rem] sheet text-cream shadow-lift [aspect-ratio:0.78]">
        <div className="pear px-4 py-3 text-center">
          <div className="text-[0.95rem] font-semibold text-cream/70">Say this</div>
          <div className="font-display text-[2.3rem] font-semibold leading-none tracking-[-0.02em]">Samosa</div>
        </div>
        <div className="flex flex-1 flex-col justify-center gap-1.5 px-4 py-3">
          <div className="text-center text-[0.95rem] font-semibold text-dust">Don’t say</div>
          {words.map((w) => (
            <div key={w} className="rounded-[0.6rem] stock py-1 text-center font-display text-[1.3rem] font-semibold leading-tight">
              {w}
            </div>
          ))}
        </div>
      </div>
      <div className="grid gap-5 text-[1.45rem] leading-snug">
        <div className="text-[1.3rem] font-semibold text-dust">Example card</div>
        <div className="flex items-start gap-3">
          <span className="mt-1.5 h-4 w-4 shrink-0 rounded-[0.3rem] bg-pear" />
          <span>
            <span className="font-semibold text-cream">Get your team to say “Samosa.”</span>{' '}
            <span className="text-sand">Got it +1, then the next card.</span>
          </span>
        </div>
        <div className="flex items-start gap-3">
          <span className="mt-1.5 h-4 w-4 shrink-0 rounded-[0.3rem] bg-cream" />
          <span>
            <span className="font-semibold text-cream">Without saying these four.</span>{' '}
            <span className="text-sand">Slip up and the other team buzzes: −1.</span>
          </span>
        </div>
        <div className="text-sand">
          Try: <span className="italic text-cream">“Crunchy snack with three corners, perfect with chai…”</span>
        </div>
      </div>
    </div>
  )
}
