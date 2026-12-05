import { useRef } from 'react'
import { motion } from 'motion/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { ArrowDown, MonitorPlay, SlidersHorizontal, Swords, Clock } from 'lucide-react'
import { GAMES } from '@/lib/games'
import { useStore, COLORS, TEAM_IDS, teamName } from '@/lib/store'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { BASE, EVENT } from '@/lib/event'
import { EventTabs } from '@/components/EventTabs'
import { Dealt } from '@/components/fx/bump'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const ease = [0.23, 1, 0.32, 1] as const

const TRAILER = EVENT === 'trailer'
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const cap = (w: string) => w[0].toUpperCase() + w.slice(1)

export default function Landing() {
  const settings = useStore((s) => s.settings)
  const headline = TRAILER
    ? `${cap(NUM[GAMES.length] ?? String(GAMES.length))} games. Two teams. One night.`
    : 'Ten games. Three teams. One cup.'
  const lines = headline.split('. ').map((l, i, a) => (i < a.length - 1 ? `${l}.` : l))
  return (
    <div className="text-cream">
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8">
        <nav className="flex flex-wrap items-center justify-between gap-3 py-5">
          <div className="font-display text-[19px] font-semibold tracking-[-0.02em] sm:text-[22px]">{settings.title}</div>
          <EventTabs />
        </nav>

        {/* hero: the headline beside the teams laid out on a sugar-paper mat */}
        <section className="relative isolate grid items-center gap-12 pb-24 pt-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-14 md:pt-12">
          <PaperBits />
          <div>
            <h1 className="font-display text-[clamp(2.9rem,6.2vw,4.75rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
              {lines.map((l, i) => (
                <span key={i} className="block overflow-hidden pb-[0.06em]">
                  <motion.span
                    className="block"
                    initial={{ y: '105%' }}
                    animate={{ y: '0%' }}
                    transition={{ duration: 0.45, ease, delay: 0.05 + i * 0.09 }}
                  >
                    {l}
                  </motion.span>
                </span>
              ))}
            </h1>
            <p className="mt-5 max-w-[30ch] text-[19px] leading-relaxed text-sand">
              {TRAILER
                ? 'A Thanksgiving warm-up for the Cabin Cup, two teams of twelve. Here are the rules.'
                : 'Three teams of eight. Here are the rules, so nobody can say they didn\u2019t know.'}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href="#games" className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'h-[52px] px-6 text-[16px]')}>
                Read the rules <ArrowDown />
              </a>
              <a href={`${BASE}/host`} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'h-[52px] px-6 text-[16px]')}>
                <SlidersHorizontal /> Host controls
              </a>
              <a
                href={`${BASE}/show`}
                className="press ml-1 inline-flex items-center gap-2 rounded-md text-[16px] font-semibold text-blue underline decoration-2 underline-offset-[5px] hover:decoration-[3px]"
              >
                <MonitorPlay className="size-4" /> TV screen
              </a>
            </div>
          </div>
          <TeamMat points={settings.points} />
        </section>
      </div>

      <GameRail />

      <footer className="bg-[oklch(20%_0.014_255)] px-6 pb-12 pt-4 text-center text-sm text-[oklch(78%_0.02_255)]">
        <div>{settings.title}</div>
        <div className="mt-1">{[settings.subtitle, settings.place, settings.date].filter(Boolean).join(', ')}</div>
      </footer>
    </div>
  )
}

/** A few scraps of paper drifting slowly behind the hero. */
function PaperBits() {
  const bits = [
    { c: 'bg-pear', s: 'size-5 rounded-full', x: '46%', y: '8%', d: 0 },
    { c: 'bg-coral', s: 'size-4 rounded-[4px]', x: '4%', y: '88%', d: 1.2 },
    { c: 'bg-sugar', s: 'h-3 w-9 rounded-full', x: '40%', y: '78%', d: 0.6 },
    { c: 'bg-kraft', s: 'h-2.5 w-7 rounded-[3px]', x: '96%', y: '6%', d: 2 },
    { c: 'bg-blue/70', s: 'size-3 rounded-full', x: '58%', y: '96%', d: 1.6 },
  ]
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 hidden md:block">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className={cn('absolute shadow-paper-sm', b.c, b.s)}
          style={{ left: b.x, top: b.y }}
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1, y: [0, -14, 0], rotate: [0, 20, 0] }}
          transition={{
            opacity: { delay: 0.9 + b.d * 0.2 },
            scale: { type: 'spring', stiffness: 300, damping: 14, delay: 0.9 + b.d * 0.2 },
            y: { duration: 5 + b.d, repeat: Infinity, ease: 'easeInOut' },
            rotate: { duration: 7 + b.d, repeat: Infinity, ease: 'easeInOut' },
          }}
        />
      ))}
    </div>
  )
}

/** The signature: each team as a card on a torn sheet of sugar paper, with the points band under them. */
function TeamMat({ points }: { points: [number, number, number] }) {
  const teams = useStore((s) => s.teams)
  const places = TRAILER ? ['1st', '2nd'] : ['1st', '2nd', '3rd']
  const tilt = TRAILER ? [-2, 1.5] : [-2.5, 0.5, 2]
  return (
    <div>
      <motion.div
        initial={{ opacity: 0, x: 60, rotate: 3 }}
        animate={{ opacity: 1, x: 0, rotate: -1 }}
        transition={{ type: 'spring', stiffness: 160, damping: 20, delay: 0.1 }}
        className="sugar torn relative rounded-[28px] px-5 pb-7 pt-8 shadow-paper sm:px-8 sm:pb-9 sm:pt-10"
      >
        <div className="rotate-[1deg]">
          <div className="mb-4 flex items-baseline justify-between text-[15px] text-sand">
            <span>The teams</span>
            <span>{TRAILER ? '12 players each' : '8 players each'}</span>
          </div>
          <div className={cn('grid gap-3 sm:gap-4', TRAILER ? 'grid-cols-2' : 'grid-cols-3')}>
            {TEAM_IDS.map((t, i) => (
              <Dealt
                key={t}
                i={i}
                delay={0.35}
                rotate={tilt[i]}
                from={i % 2 ? 1 : -1}
                whileHover={{ y: -8, rotate: 0, scale: 1.03, transition: { type: 'spring', stiffness: 400, damping: 18 } }}
                whileTap={{ scale: 0.98 }}
                className="sheet flex min-h-[190px] cursor-default flex-col gap-2.5 rounded-[20px] p-3.5 sm:min-h-[220px] sm:p-4"
              >
                <div className="h-14 rounded-[14px] sm:h-16" style={{ background: COLORS[teams[t].color].hex }} />
                <b className="font-display text-[17px] font-semibold leading-[1.1] tracking-[-0.02em] sm:text-[21px]">{teamName(teams, t).replace(/^Team (?!\d)/, '')}</b>
                {teams[t].name.trim() && <span className="mt-auto text-[14px] text-dust">Team {i + 1}</span>}
              </Dealt>
            ))}
          </div>
          <motion.div
            initial={{ opacity: 0, scaleX: 0.6, y: 10 }}
            animate={{ opacity: 1, scaleX: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.75 }}
            className={cn('pear mt-5 grid origin-left rounded-[20px] px-5 py-4', TRAILER ? 'grid-cols-2' : 'grid-cols-3')}
          >
            {places.map((p, i) => (
              <div key={p} className="text-[14px] text-sand">
                <strong className="block font-display text-[clamp(2rem,4vw,2.8rem)] font-semibold leading-none tracking-[-0.03em] text-cream">{points[i]}</strong>
                points for {p}
              </div>
            ))}
          </motion.div>
        </div>
      </motion.div>
      <p className="mt-6 max-w-[56ch] text-[15px] leading-relaxed text-sand">
        Ties get settled on the spot with each game&rsquo;s tiebreaker. Most points after {GAMES.length === 10 ? 'ten' : GAMES.length} games takes the{' '}
        {TRAILER ? 'night' : 'cup'}. If points are level at the end, the team with more game wins takes it.
      </p>
    </div>
  )
}

/* The one scroll-linked scene: a pinned horizontal rail through all ten games. */
function GameRail() {
  const root = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
        const el = track.current!
        const distance = () => el.scrollWidth - window.innerWidth + 48
        gsap.to(el, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: {
            trigger: root.current,
            start: 'top top',
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.6,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (bar.current) bar.current.style.transform = `scaleX(${self.progress})`
            },
          },
        })
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <section id="games" ref={root} className="torn-top relative -mb-px overflow-hidden bg-[oklch(20%_0.014_255)] pt-6 text-[oklch(97%_0.012_95)]">
      <div className="flex min-h-dvh flex-col justify-center py-20">
        <div className="mx-auto mb-10 flex w-full max-w-[1100px] items-end justify-between gap-6 px-6">
          <h2 className="font-display text-[clamp(2.2rem,5vw,3.6rem)] font-semibold tracking-[-0.03em]">{EVENT === 'trailer' ? `The ${GAMES.length} games` : 'The ten games'}</h2>
          <div className="hidden h-2 w-48 overflow-hidden rounded-full bg-[oklch(30%_0.014_255)] min-[900px]:block">
            <div ref={bar} className="h-full origin-left scale-x-0 rounded-full bg-pear" />
          </div>
        </div>
        <div
          ref={track}
          className="flex flex-col gap-5 px-6 min-[900px]:w-max min-[900px]:flex-row min-[900px]:pl-[max(24px,calc((100vw-1100px)/2+24px))] min-[900px]:pr-12"
        >
          {GAMES.map((g) => (
            <article
              key={g.id}
              className="sheet flex flex-col rounded-[22px] p-7 text-cream transition-[rotate,translate,box-shadow] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] odd:rotate-[-0.6deg] even:rotate-[0.5deg] hover:-translate-y-2 hover:rotate-0 hover:shadow-lift min-[900px]:h-[min(68vh,620px)] min-[900px]:w-[440px]"
            >
              <div className="flex items-baseline justify-between">
                <span className="stock-lg flex size-14 items-center justify-center rounded-[16px] font-display text-[28px] font-semibold tracking-[-0.03em]">
                  {g.number}
                </span>
                <span className="text-[14px] text-dust">{g.skills.join(' + ')}</span>
              </div>
              <h3 className="mt-5 font-display text-[28px] font-semibold leading-[1.02] tracking-[-0.025em]">{g.title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-cream/90">{g.objective}</p>
              <ol className="mt-5 grid gap-2.5 text-[14px] leading-relaxed text-sand">
                {g.howTo.map((s, i) => (
                  <li key={i} className="grid grid-cols-[20px_1fr] gap-2">
                    <span className="font-display text-[14px] font-semibold leading-[1.5] text-dust">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
              <div className="mt-auto grid gap-2 pt-6 text-[13px]">
                <div className="flex items-center gap-2 text-sand">
                  <Clock className="size-4 text-dust" /> {g.format}
                </div>
                <div className="flex items-start gap-2 text-sand">
                  <Swords className="mt-0.5 size-4 shrink-0 text-coral" /> {g.tiebreak}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
