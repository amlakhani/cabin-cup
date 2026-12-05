import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useStore, COLORS, TEAM_IDS, TEAM_GRID, type TeamId, teamName} from '@/lib/store'
import { useTeam, useTimerRemaining } from '@/lib/hooks'
import { standings } from '@/lib/scoring'
import { NumberTicker } from '@/components/fx/number-ticker'
import { Bump } from '@/components/fx/bump'
import { cn, fmtTime, teamCard } from '@/lib/utils'
import { GAMES } from '@/lib/games'
import { Swords } from 'lucide-react'

export const ease = [0.23, 1, 0.32, 1] as const

export const rise = {
  initial: { opacity: 0, y: 16, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -8, filter: 'blur(4px)' },
}

/* ---------- big timer ---------- */
export function BigTimer({ className, size = 'lg' }: { className?: string; size?: 'md' | 'lg' | 'xl' }) {
  const t = useTimerRemaining()
  if (!t) return null
  const secs = Math.ceil(t.remainingMs / 1000)
  const pct = t.duration ? t.remainingMs / t.duration : 0
  const low = secs <= 10 && !t.done
  const sz = size === 'xl' ? 'text-[13rem]' : size === 'lg' ? 'text-[9rem]' : 'text-[5.5rem]'
  return (
    <div className={cn('flex flex-col items-center', className)}>
      <div
        className={cn(
          'font-display font-semibold tabular-nums leading-none tracking-[-0.04em] transition-colors duration-300',
          sz,
          t.done ? 'text-bad' : low ? 'text-coral' : 'text-cream',
        )}
        role="timer"
        aria-live="off"
      >
        {t.done ? 'Time!' : fmtTime(t.remainingMs)}
      </div>
      <div className="mt-4 h-3 w-[60%] min-w-48 overflow-hidden rounded-full bg-raised shadow-[inset_0_1px_2px_oklch(20%_0.014_255/0.12)]">
        <div
          className={cn('h-full rounded-full', t.done ? 'bg-bad' : low ? 'bg-coral' : 'bg-pear-deep')}
          style={{ width: `${pct * 100}%`, transition: t.running ? 'width 120ms linear' : 'width 300ms var(--ease-out)' }}
        />
      </div>
      <div className="mt-3 text-[1.35rem] text-sand">
        {t.label}
        {!t.running && !t.done && ', paused'}
      </div>
    </div>
  )
}

/* ---------- sound ---------- */
export function useTimerSound(enabled: boolean) {
  const t = useTimerRemaining()
  const last = useRef<number | null>(null)
  const ctx = useRef<AudioContext | null>(null)
  useEffect(() => {
    const unlock = () => {
      if (!ctx.current) ctx.current = new AudioContext()
      ctx.current.resume()
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])
  const secs = t ? Math.ceil(t.remainingMs / 1000) : null
  useEffect(() => {
    if (!enabled || secs == null || !t?.running && !t?.done) {
      last.current = secs
      return
    }
    if (last.current !== null && secs < last.current) {
      if (secs <= 3 && secs >= 1) beep(ctx.current, 880, 0.12)
      if (secs === 0) beep(ctx.current, 330, 0.7, 'sawtooth')
    }
    last.current = secs
  }, [secs, enabled, t?.running, t?.done])
}

function beep(ctx: AudioContext | null, freq: number, dur: number, type: OscillatorType = 'sine') {
  if (!ctx || ctx.state !== 'running') return
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.value = freq
  g.gain.setValueAtTime(0.0001, ctx.currentTime)
  g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur)
  o.connect(g).connect(ctx.destination)
  o.start()
  o.stop(ctx.currentTime + dur + 0.05)
}

/* ---------- team bits ---------- */
export function TeamPill({ t, className }: { t: TeamId; className?: string }) {
  const team = useTeam(t)
  return (
    <span
      className={cn('inline-flex items-center rounded-full px-[0.9em] py-[0.3em] font-semibold', className)}
      style={{ background: team.hex, color: team.inkHex }}
    >
      {team.name}
    </span>
  )
}

export function TeamLabel({ t, className }: { t: TeamId; className?: string }) {
  const team = useTeam(t)
  return (
    <span className={cn('inline-flex items-center gap-[0.45em]', className)}>
      <span className="inline-block size-[0.62em] rounded-[0.2em]" style={{ background: team.hex }} />
      {team.name}
    </span>
  )
}

/* ---------- chrome ---------- */
export function TopBar() {
  const s = useStore()
  const st = standings(s)
  return (
    <div className="relative z-10 flex items-center justify-between gap-6 px-12 pt-8 text-[1.15rem]">
      <div className="font-display text-[1.6rem] font-semibold tracking-[-0.02em] text-cream">{s.settings.title}</div>
      <div className="flex items-center gap-[0.45rem]" aria-label={`Game ${s.current + 1} of ${GAMES.length}`}>
        {GAMES.map((g, i) =>
          i === s.current ? (
            <motion.span
              key={g.id}
              layoutId="tv-game-now"
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              className="pear flex h-[1.6rem] items-center whitespace-nowrap rounded-[0.5rem] px-3 text-[0.95rem] font-semibold shadow-[inset_0_-3px_0_var(--color-pear-deep)]"
            >
              {i + 1} of {GAMES.length}
            </motion.span>
          ) : (
            <span
              key={g.id}
              className={cn('size-[1.6rem] rounded-[0.5rem]', s.games[i].result ? 'bg-raised' : 'stock')}
            />
          ),
        )}
      </div>
      <div className="flex items-center gap-3">
        {TEAM_IDS.map((t) => (
          <Bump key={t} value={st.totals[t]} className="stock items-center gap-3 whitespace-nowrap rounded-[1rem] px-4 pb-[0.65rem] pt-2">
            <TeamLabel t={t} className="text-cream" />
            <NumberTicker value={st.totals[t]} className="font-display text-[1.5rem] font-semibold text-cream" />
          </Bump>
        ))}
      </div>
    </div>
  )
}

/* ---------- pulse toast ---------- */
export function PulseToast() {
  const pulse = useStore((s) => s.pulse)
  const teams = useStore((s) => s.teams)
  const [shown, setShown] = useState<typeof pulse>(null)
  const firstId = useRef(pulse?.id)
  useEffect(() => {
    if (!pulse || pulse.id === firstId.current || Date.now() - pulse.id > 3000) return
    if (pulse.kind === 'flip' || pulse.kind === 'call') return
    setShown(pulse)
    const id = setTimeout(() => setShown(null), 1800)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulse?.id])
  const color = shown?.team ? COLORS[teams[shown.team].color] : null
  const text =
    shown &&
    (shown.kind === 'correct' && !shown.text
      ? 'Correct!'
      : shown.kind === 'pass'
        ? 'Pass'
        : `${shown.team ? teamName(teams, shown.team) : ''} ${shown.text ?? ''}`.trim())
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-40 flex justify-center">
      <AnimatePresence>
        {shown && (
          <motion.div
            key={shown.id}
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.3, ease }}
            className="rounded-full px-10 py-4 font-display text-[2.6rem] font-semibold tracking-[-0.02em] shadow-lift"
            style={
              shown.kind === 'pass'
                ? { background: 'var(--color-card)', color: 'var(--color-cream)' }
                : { background: color?.hex ?? 'var(--color-pear)', color: color?.ink ?? 'var(--color-cream)' }
            }
          >
            {text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function TiebreakBanner({ index }: { index: number }) {
  const on = useStore((s) => s.games[index].tiebreak)
  return (
    <AnimatePresence>
      {on && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="absolute inset-x-0 top-24 z-30 mx-auto flex w-fit items-center gap-4 rounded-full sugar px-8 py-4 text-[1.7rem] shadow-paper"
        >
          <Swords className="size-8 text-blue" />
          <span className="font-display font-semibold text-blue">Tiebreaker</span>
          <span className="text-cream">{GAMES[index].tiebreak}</span>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function ScoreColumns({
  scores,
  unit,
  hidden,
  compact,
}: {
  scores: Partial<Record<TeamId, number | null>>
  unit?: string
  hidden?: boolean
  compact?: boolean
}) {
  return (
    <div className={`grid ${TEAM_GRID} gap-6`}>
      {TEAM_IDS.map((t) => (
        <ScoreTile key={t} t={t} value={scores[t] ?? null} unit={unit} hidden={hidden} compact={compact} />
      ))}
    </div>
  )
}

function ScoreTile({ t, value, unit, hidden, compact }: { t: TeamId; value: number | null; unit?: string; hidden?: boolean; compact?: boolean }) {
  const team = useTeam(t)
  return (
    <div
      className={cn('rounded-[1.2rem] border', compact ? 'px-6 py-4' : 'px-8 py-6')}
      style={teamCard(team.hex)}
    >
      <div className={cn('font-display font-semibold leading-tight tracking-[-0.02em]', compact ? 'text-[1.4rem]' : 'text-[2rem]')} style={{ color: team.textHex }}>
        {team.name}
      </div>
      <div className="mt-2 flex items-baseline gap-3">
        <Bump value={hidden ? null : value} className={cn('font-display font-semibold leading-none tracking-[-0.04em]', compact ? 'text-[3.4rem]' : 'text-[5.5rem]')}>
          {hidden || value == null ? <span className="text-cream/25">–</span> : <NumberTicker value={value} />}
        </Bump>
        {unit && <span className="text-[1.4rem] text-sand">{unit}</span>}
      </div>
    </div>
  )
}
