import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Users,
  Settings2,
  Trophy,
  MonitorPlay,
  Undo2,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Play,
  Crown,
  Sparkles,
  Tv,
  Check,
  ListChecks,
  Cloud,
  CloudOff,
  RefreshCw,
  Menu,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useStore, startHostSync, TEAM_IDS, type ShowView, teamName} from '@/lib/store'
import { GAMES } from '@/lib/games'
import { goToGame, setView, resetGame } from '@/lib/actions'
import { standings } from '@/lib/scoring'
import { cn } from '@/lib/utils'
import { BASE } from '@/lib/event'
import { ControllerFor } from './controllers'
import { ResultPanel, Section, TeamDot } from './common'
import { SetupPage } from './Setup'
import { TeamsPage } from './Teams'
import { StandingsPage } from './Standings'
import { PackingPage } from './Packing'
import { usePacking } from '@/lib/packing'
import { startCloudSync, syncNow, useCloud } from '@/lib/cloud'

type Page = 'setup' | 'teams' | 'game' | 'standings' | 'packing'

const VIEWS: { v: ShowView; label: string; Icon: typeof Tv }[] = [
  { v: 'welcome', label: 'Welcome', Icon: Sparkles },
  { v: 'teams', label: 'Teams', Icon: Users },
  { v: 'rules', label: 'Rules', Icon: BookOpen },
  { v: 'play', label: 'Live', Icon: Play },
  { v: 'result', label: 'Result', Icon: Check },
  { v: 'standings', label: 'Standings', Icon: Trophy },
  { v: 'champion', label: 'Champion', Icon: Crown },
]

export default function HostApp() {
  const [page, setPage] = useState<Page>(() => (useStore.getState().players.length ? 'game' : 'setup'))
  const [menu, setMenu] = useState(false)
  const wide = useWide()
  const s = useStore()
  useEffect(() => startHostSync(), [])
  useEffect(() => startCloudSync(), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !(e.target as HTMLElement).closest('input,textarea')) {
        e.preventDefault()
        useStore.getState().undo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const openTv = () => window.open(`${BASE}/show`, 'family-cup-tv-cabin', 'popup,width=1280,height=720')

  return (
    <div className="flex min-h-dvh bg-night text-cream">
      {/* sidebar on wide screens, slide-out menu on phones */}
      {wide ? (
        <aside className="sticky top-0 flex h-dvh w-[264px] shrink-0 flex-col border-r border-line bg-ink">
          <SideNav page={page} go={setPage} />
        </aside>
      ) : (
        <AnimatePresence>
          {menu && (
            <>
              <motion.div
                key="scrim"
                className="fixed inset-0 z-40 bg-night/60 backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMenu(false)}
              />
              <motion.aside
                key="drawer"
                className="fixed inset-y-0 left-0 z-50 flex w-[min(300px,86vw)] flex-col border-r border-line bg-ink shadow-2xl"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 420, damping: 40 }}
                aria-label="Menu"
              >
                <button
                  onClick={() => setMenu(false)}
                  className="press absolute right-3 top-4 flex size-9 items-center justify-center rounded-[10px] text-sand hover:bg-raised"
                  aria-label="Close menu"
                >
                  <X className="size-5" />
                </button>
                <SideNav
                  page={page}
                  go={(p) => {
                    setPage(p)
                    setMenu(false)
                  }}
                />
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      )}

      {/* main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-line bg-night/90 backdrop-blur-md">
          {!wide && (
            <div className="flex items-center gap-2 px-3 pt-2.5">
              <button
                onClick={() => setMenu(true)}
                className="press flex size-10 shrink-0 items-center justify-center rounded-[11px] text-cream hover:bg-raised"
                aria-label="Open menu"
              >
                <Menu className="size-5" />
              </button>
              <div className="min-w-0 flex-1">
                <div className="truncate font-display text-[16px] font-semibold tracking-[-0.02em]">{pageTitle(page, s.current)}</div>
                <div className="truncate text-[11px] text-dust">{s.settings.title}</div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => useStore.getState().undo()} aria-label="Undo">
                <Undo2 />
              </Button>
            </div>
          )}
          <div className={cn('flex items-center gap-3', wide ? 'flex-wrap px-6 py-3' : 'px-3 pb-2.5 pt-2')}>
            {wide && (
              <span className="flex items-center gap-2 text-[13px] text-dust">
                <Tv className="size-4" /> TV shows
              </span>
            )}
            <div
              className={cn(
                'flex gap-1 rounded-[11px] bg-ink p-1 shadow-[inset_0_1px_3px_oklch(20%_0.014_255/0.09)]',
                wide ? 'flex-wrap' : 'no-scrollbar -mx-0.5 min-w-0 flex-1 overflow-x-auto',
              )}
              aria-label="What the TV shows"
            >
              {!wide && <Tv className="mx-1.5 my-auto size-4 shrink-0 text-dust" aria-hidden />}
              {VIEWS.map(({ v, label, Icon }) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={cn(
                    'press relative flex h-8 shrink-0 items-center gap-1.5 rounded-[10px] px-2.5 text-[13px] font-medium',
                    s.view === v ? 'text-night' : 'text-sand hover:text-cream',
                  )}
                >
                  {s.view === v && (
                    <motion.span
                      layoutId="tv-view-on"
                      className="absolute inset-0 rounded-[10px] bg-cream"
                      transition={{ type: 'spring', stiffness: 500, damping: 34 }}
                    />
                  )}
                  <Icon className="relative size-3.5" /> <span className="relative">{label}</span>
                </button>
              ))}
            </div>
            {wide && (
              <div className="ml-auto flex items-center gap-2">
                <Button size="sm" variant="ghost" onClick={() => useStore.getState().undo()} title="Undo (Ctrl/⌘+Z)">
                  <Undo2 /> Undo
                </Button>
                <Button size="sm" variant="primary" onClick={openTv}>
                  <MonitorPlay /> Open TV window
                </Button>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1040px] flex-1 px-4 py-5 sm:px-6 sm:py-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={page === 'game' ? `game-${s.current}` : page}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
            >
              {page === 'setup' && <SetupPage onNext={() => setPage('teams')} />}
              {page === 'teams' && <TeamsPage onNext={() => { setPage('game'); goToGame(0) }} />}
              {page === 'standings' && <StandingsPage />}
              {page === 'packing' && <PackingPage />}
              {page === 'game' && <GamePage />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

/** Pages, games, cloud status and the scoreboard. Lives in the sidebar, or in the phone menu. */
function SideNav({ page, go }: { page: Page; go: (p: Page) => void }) {
  const s = useStore()
  const st = standings(s)
  const packed = {
    done: usePacking((p) => p.items.filter((i) => i.done).length),
    total: usePacking((p) => p.items.length),
  }
  return (
    <>
        <div className="px-5 pb-4 pt-5">
        <div className="font-display text-[19px] font-semibold tracking-[-0.025em]">{s.settings.title}</div>
        <div className="text-xs text-dust">Host controls</div>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        <NavItem active={page === 'setup'} onClick={() => go('setup')} Icon={Settings2} label="Event setup" />
        <NavItem
          active={page === 'teams'}
          onClick={() => go('teams')}
          Icon={Users}
          label="Roster & teams"
          meta={`${s.players.length}`}
        />
        <NavItem
          active={page === 'standings'}
          onClick={() => go('standings')}
          Icon={Trophy}
          label="Standings"
          meta={`${st.played}/${GAMES.length}`}
        />
        <NavItem
          active={page === 'packing'}
          onClick={() => go('packing')}
          Icon={ListChecks}
          label="Things to bring"
          meta={`${packed.done}/${packed.total}`}
        />
        <div className="mb-1.5 mt-5 px-2.5 text-[11px] font-medium text-dust">Games</div>
        {GAMES.map((g, i) => {
          const done = !!s.games[i].result
          const active = page === 'game' && s.current === i
          return (
            <button
              key={g.id}
              onClick={() => {
                go('game')
                if (s.current !== i) goToGame(i)
              }}
              className={cn(
                'press group relative flex w-full items-center gap-3 rounded-[11px] px-2.5 py-2 text-left text-[14px]',
                active ? 'text-cream' : 'text-sand hover:bg-raised/60 hover:text-cream',
              )}
            >
              {active && <ActiveCard />}
              <span
                className={cn(
                  'relative flex size-6 shrink-0 items-center justify-center rounded-[8px] border font-display text-[12px] font-semibold',
                  done ? 'border-transparent bg-ok/15 text-ok' : active ? 'border-transparent pear shadow-[inset_0_-2px_0_var(--color-pear-deep)]' : 'border-transparent stock text-dust',
                )}
              >
                {done ? <Check className="size-3.5" /> : g.number}
              </span>
              <span className="relative truncate">{g.short}</span>
              {s.current === i && <span className="relative ml-auto flex items-center gap-1 text-[11px] font-medium text-dust" aria-label="On TV"><Tv className="size-3.5" /></span>}
            </button>
          )
        })}
      </nav>
      <CloudStatus />
      <div className="border-t border-line p-3">
        <div className="grid gap-1.5">
          {st.order.map((t) => (
            <div key={t} className="flex items-center justify-between px-2 text-[13px]">
              <span className="flex items-center gap-2 text-sand">
                <TeamDot t={t} /> {teamName(s.teams, t)}
              </span>
              <span className="font-display font-semibold tabular-nums">{st.totals[t]}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

/** Whether this device's setup and packing list are saved to the cloud, with a button to check for changes. */
function CloudStatus() {
  const status = useCloud((c) => c.status)
  const checkedAt = useCloud((c) => c.checkedAt)
  const busy = status === 'saving' || status === 'loading'
  const text = {
    idle: 'Connecting to cloud save…',
    loading: 'Checking for changes…',
    saving: 'Saving to the cloud…',
    saved: 'Saved to the cloud',
    updated: 'Got changes from another device',
    offline: 'Offline. Saved on this device; syncs when back online',
    retry: 'Couldn’t save just now. Saved on this device; press Sync now to try again',
  }[status]
  const Icon = status === 'offline' || status === 'retry' ? CloudOff : busy ? RefreshCw : Cloud
  const when = checkedAt ? new Date(checkedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : null
  return (
    <div
      role="status"
      className={cn('mx-3 mb-2 rounded-[10px] px-2.5 py-2 text-[12px] leading-snug', status === 'offline' || status === 'retry' ? 'bg-warn/10 text-warn' : 'text-dust')}
    >
      <div className="flex items-start gap-2">
        <Icon className={cn('mt-px size-3.5 shrink-0', busy && 'animate-spin', status === 'saved' && 'text-ok')} />
        <span className="flex-1">
          {text}
          {when && !busy && status !== 'offline' && <span className="block text-dust/80">Last checked {when}</span>}
        </span>
        <button
          type="button"
          onClick={() => void syncNow()}
          disabled={busy}
          className="press -my-0.5 shrink-0 rounded-[8px] px-2 py-0.5 font-medium text-cream underline decoration-line-strong underline-offset-2 hover:bg-raised disabled:opacity-40"
        >
          Sync now
        </button>
      </div>
    </div>
  )
}

/** True on screens wide enough for the sidebar (laptops, the host's usual screen). */
function useWide() {
  const q = '(min-width: 1024px)'
  const [wide, setWide] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const on = () => setWide(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return wide
}

function pageTitle(page: Page, current: number) {
  if (page === 'game') return `${GAMES[current].number}. ${GAMES[current].short}`
  return { setup: 'Event setup', teams: 'Roster & teams', standings: 'Standings', packing: 'Things to bring' }[page]
}

/** The card that slides between sidebar items as you move around. */
function ActiveCard() {
  return (
    <motion.span
      layoutId="host-nav-on"
      className="stock absolute inset-0 rounded-[11px]"
      transition={{ type: 'spring', stiffness: 520, damping: 36 }}
    />
  )
}

function NavItem({
  active,
  onClick,
  Icon,
  label,
  meta,
}: {
  active: boolean
  onClick: () => void
  Icon: typeof Tv
  label: string
  meta?: string
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'press relative flex w-full items-center gap-3 rounded-[11px] px-2.5 py-2 text-left text-[14px]',
        active ? 'text-cream' : 'text-sand hover:bg-raised/60 hover:text-cream',
      )}
    >
      {active && <ActiveCard />}
      <Icon className="relative size-4" />
      <span className="relative">{label}</span>
      {meta && <span className="relative ml-auto text-[12px] text-dust">{meta}</span>}
    </button>
  )
}

function GamePage() {
  const i = useStore((s) => s.current)
  const view = useStore((s) => s.view)
  const result = useStore((s) => s.games[i].result)
  const teams = useStore((s) => s.teams)
  const def = GAMES[i]
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[13px] text-dust">
            Game {def.number} of {GAMES.length}, {def.skills.join(' + ')}
          </div>
          <h1 className="mt-1 font-display text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[34px]">{def.title}</h1>
          <p className="mt-1 text-sm text-sand">{def.format}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant={view === 'rules' ? 'primary' : 'secondary'} onClick={() => setView('rules')}>
            <BookOpen /> Rules on TV
          </Button>
          <Button variant={view === 'play' ? 'primary' : 'secondary'} onClick={() => setView('play')}>
            <Play /> Live on TV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 gap-5">
          <ControllerFor index={i} />
        </div>
        <div className="grid min-w-0 gap-5 lg:sticky lg:top-[76px]">
          <ResultPanel index={i} />
          <Section title="Quick notes">
            <ul className="grid gap-1.5 text-[13px] leading-relaxed text-sand">
              {def.rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
              <li className="mt-1 rounded-[10px] sugar px-3 py-2 text-cream">Tiebreak: {def.tiebreak}</li>
            </ul>
            <button
              className="mt-4 text-xs text-dust underline underline-offset-4 hover:text-bad"
              onClick={() => confirm(`Reset everything entered for ${def.short}?`) && resetGame(i)}
            >
              Reset this game
            </button>
          </Section>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-5">
        <Button variant="ghost" disabled={i === 0} onClick={() => goToGame(i - 1)}>
          <ChevronLeft /> Previous
        </Button>
        {result && i < GAMES.length - 1 && (
          <Button variant="secondary" onClick={() => setView('standings')}>
            <Trophy /> Standings on TV
          </Button>
        )}
        {i < GAMES.length - 1 ? (
          <Button variant={result ? 'primary' : 'secondary'} size="lg" className="ml-auto max-w-full" onClick={() => goToGame(i + 1)}>
            <span className="truncate">Next: {GAMES[i + 1].short}</span> <ChevronRight />
          </Button>
        ) : (
          <Button variant="primary" size="lg" disabled={!result} onClick={() => setView('champion')}>
            <Crown /> Crown the champion
          </Button>
        )}
      </div>
      {TEAM_IDS.some((t) => teams[t].members.length === 0) && (
        <p className="text-[13px] text-warn">Teams are empty. Add the roster under Roster &amp; teams.</p>
      )}
    </div>
  )
}

// Handy for debugging from the browser console on game night.
;(window as unknown as Record<string, unknown>).__familyCup = useStore
