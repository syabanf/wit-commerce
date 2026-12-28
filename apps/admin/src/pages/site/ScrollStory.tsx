import { cn } from '@rc/ui'
import { ArrowRight } from 'lucide-react'
import { type CSSProperties, useEffect, useRef, useSyncExternalStore } from 'react'
import { STORE_ROOT } from '../../lib/storefront'
import { buildParticles, buildTargets, drawField, type Particles, type Target } from './halftone'
import { buttonClass, ConsoleLink, useStoreClaim } from './parts'

type Callout = { text: string; note?: string; x: number; y: number }
type Chapter = { title: string; marker: string; callouts: Callout[] }

// Callout x and y are percent of the shape's square. On phones only the first two show.
const CHAPTERS: Chapter[] = [
  {
    title: 'It starts with a store.',
    marker: 'Day 1',
    callouts: [
      { text: `yourbrand.${STORE_ROOT}`, note: 'Its own address', x: -4, y: 4 },
      { text: 'Template picked', note: 'Edit by clicking', x: 92, y: 50 },
      { text: 'Published', note: 'Live for shoppers', x: -10, y: 70 },
    ],
  },
  {
    title: 'Orders come in.',
    marker: '09:12',
    callouts: [
      { text: 'QRIS', note: 'Through Midtrans', x: 4, y: 14 },
      { text: 'Cash on delivery', note: 'Paid at the door', x: 82, y: 22 },
      { text: 'PPN invoice', note: 'Tax on the order', x: 84, y: 70 },
    ],
  },
  {
    title: 'Stock moves.',
    marker: '3 warehouses',
    callouts: [
      { text: 'Reserved on order', note: 'Held for the buyer', x: 2, y: 22 },
      { text: 'Low stock alert', note: 'In your notifications', x: 72, y: 16 },
    ],
  },
  {
    title: 'Parcels go out.',
    marker: 'Tracking number',
    callouts: [
      { text: 'Courier and ETA', note: 'On every shipment', x: 4, y: 8 },
      { text: 'Returns within 2 working days', note: 'For damaged or wrong items', x: 70, y: 18 },
    ],
  },
  {
    title: 'Buyers come back.',
    marker: 'Loyalty',
    callouts: [
      { text: 'Segments', note: 'Grouped by what they buy', x: -8, y: 6 },
      { text: 'Points and rewards', note: 'For every order', x: 90, y: 64 },
    ],
  },
]

const LAST = CHAPTERS.length - 1
// Extra scroll, in screen heights, after the last chapter settles, so the call to action holds a while.
const TAIL = 0.6
// The first chapter also holds for this much scroll once the section pins.
const LEAD = 0.2

/** The square the shapes draw in: centred under the headline on phones, right of it on wide screens. */
const STAGE =
  'absolute top-[max(13rem,27svh)] left-1/2 aspect-square w-[min(82vw,42svh)] -translate-x-1/2 lg:top-1/2 lg:left-[62%] lg:w-[min(76svh,50vw)] lg:-translate-y-1/2'
/** Callouts sit in a row under the picture on small screens and around it on wide ones. */
const CALLOUTS =
  'absolute inset-x-6 top-[calc(max(13rem,27svh)+min(82vw,42svh)+1.25rem)] grid grid-cols-2 gap-4 sm:grid-cols-3 lg:inset-x-auto lg:top-1/2 lg:left-[62%] lg:block lg:aspect-square lg:w-[min(76svh,50vw)] lg:-translate-x-1/2 lg:-translate-y-1/2'

const REDUCED = '(prefers-reduced-motion: reduce)'
const subscribeMotion = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
const prefersReduced = () => window.matchMedia(REDUCED).matches

/**
 * A pinned story in five chapters about one brand on RedCommerce. While the visitor scrolls, a halftone
 * picture breaks into particles and rebuilds as the next one. Under reduced motion the chapters stack
 * as a plain list with still pictures.
 */
export function ScrollStory() {
  const reduced = useSyncExternalStore(subscribeMotion, prefersReduced)
  return reduced ? <StillStory /> : <PinnedStory />
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

// Halftone targets per grid size, shared by every picture on the page.
const fields = new Map<number, { targets: Target[]; particles: Particles }>()
function fieldFor(grid: number) {
  let field = fields.get(grid)
  if (!field) {
    const { count, targets } = buildTargets(grid)
    field = { targets, particles: buildParticles(count) }
    fields.set(grid, field)
  }
  return field
}

const gridFor = (width: number) => (width < 640 ? 62 : width < 1024 ? 78 : 96)

function PinnedStory() {
  const wrapper = useRef<HTMLElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const chapters = useRef<(HTMLElement | null)[]>([])
  const cta = useRef<HTMLDivElement>(null)
  const bars = useRef<(HTMLSpanElement | null)[]>([])
  const counter = useRef<HTMLSpanElement>(null)
  const hint = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = pin.current
    const cv = canvas.current
    const box = stage.current
    const outer = wrapper.current
    const ctx = cv?.getContext('2d')
    if (!host || !cv || !box || !outer || !ctx) return

    let height = 1
    let square = { x: 0, y: 0, size: 0 }
    let data = fieldFor(gridFor(host.clientWidth))
    let shown = -1

    // Layout is read here, on resize, and never in the frame loop except the wrapper's top.
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const hostRect = host.getBoundingClientRect()
      const { width, height: h } = hostRect
      const s = box.getBoundingClientRect()
      height = h || 1
      cv.width = Math.round(width * dpr)
      cv.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      square = { x: s.left - hostRect.left, y: s.top - hostRect.top, size: s.width }
      data = fieldFor(gridFor(width))
      draw(performance.now())
    }

    const draw = (now: number) => {
      const top = outer.getBoundingClientRect().top
      const f = Math.min(LAST, Math.max(0, -top / height - LEAD))
      const from = Math.floor(f)
      const morph = clamp01((f - from - 0.2) / 0.6)

      ctx.clearRect(0, 0, cv.width, cv.height)
      drawField(ctx, data.targets, data.particles, square, from, morph, now / 1000)

      chapters.current.forEach((el, i) => {
        if (!el) return
        const o = 1 - clamp01((Math.abs(f - i) - 0.18) / 0.3)
        el.style.opacity = String(o)
        el.style.setProperty('--shift', `${(i - f) * 40}px`)
      })
      if (cta.current) cta.current.style.pointerEvents = f > LAST - 0.3 ? 'auto' : 'none'
      bars.current.forEach((el, i) => {
        if (el) el.style.transform = `scaleX(${clamp01(f + 1 - i)})`
      })
      const current = Math.round(f)
      if (current !== shown && counter.current) {
        shown = current
        counter.current.textContent = String(current + 1).padStart(2, '0')
      }
      if (hint.current) hint.current.style.opacity = String(1 - clamp01(f / 0.3))
    }

    let frame = 0
    const loop = (now: number) => {
      draw(now)
      frame = requestAnimationFrame(loop)
    }
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      frame = entry.isIntersecting ? requestAnimationFrame(loop) : 0
    })
    const sized = new ResizeObserver(resize)
    sized.observe(host)
    seen.observe(outer)
    return () => {
      cancelAnimationFrame(frame)
      seen.disconnect()
      sized.disconnect()
    }
  }, [])

  // A keyboard user who tabs into the call to action lands on the last chapter, where it shows.
  const showLast = () => {
    const outer = wrapper.current
    const host = pin.current
    if (!outer || !host || Number(chapters.current[LAST]?.style.opacity) > 0.9) return
    const top = outer.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: top + (LAST + LEAD) * host.clientHeight, behavior: 'instant' })
  }

  return (
    <section
      ref={wrapper}
      aria-labelledby="story-title"
      className="story relative"
      style={{ height: `${(CHAPTERS.length + TAIL) * 100}svh` }}
    >
      <h2 id="story-title" className="sr-only">
        How a brand grows on RedCommerce
      </h2>
      <div ref={pin} className="top-0 text-white sticky h-svh overflow-hidden bg-accent-strong">
        <div
          aria-hidden
          className="inset-0 absolute"
          style={{
            background:
              'linear-gradient(to top, color-mix(in srgb, var(--color-ink) 30%, transparent), transparent 45%)',
          }}
        />
        <canvas ref={canvas} aria-hidden className="inset-0 absolute size-full" />
        <div ref={stage} aria-hidden className={STAGE} />

        {CHAPTERS.map((c, i) => (
          <article
            key={c.title}
            ref={(el) => {
              chapters.current[i] = el
            }}
            onFocus={i === LAST ? showLast : undefined}
            className="inset-0 pointer-events-none absolute"
            style={{ opacity: i === 0 ? 1 : 0 }}
          >
            <h3 className="top-24 right-6 left-6 text-4xl font-bold tracking-tight sm:text-5xl lg:top-[20%] lg:right-auto lg:left-12 lg:max-w-[9ch] lg:text-6xl xl:text-7xl absolute [transform:translateY(var(--shift,0))] leading-[1.02] text-balance">
              {c.title}
            </h3>
            {/* On phones the last chapter gives this space to the store form. */}
            <ul className={cn(CALLOUTS, i === LAST && 'max-sm:hidden')}>
              {c.callouts.map((co, j) => (
                <CalloutItem key={co.text} callout={co} index={j} />
              ))}
            </ul>
            <p className="bottom-6 left-6 gap-3 text-xl font-medium sm:text-2xl lg:bottom-10 lg:left-12 lg:text-3xl absolute flex items-center">
              <span aria-hidden className="size-3 bg-white lg:size-3.5" />
              {c.marker}
            </p>
            {i === LAST && (
              <div
                ref={cta}
                className="right-6 bottom-20 left-6 lg:right-auto lg:bottom-28 lg:left-12 lg:w-[28rem] absolute"
              >
                <StoryClaim />
              </div>
            )}
          </article>
        ))}

        <div
          ref={hint}
          aria-hidden
          className="bottom-20 gap-2 font-semibold tracking-wider lg:bottom-10 absolute left-1/2 flex -translate-x-1/2 flex-col items-center text-[11px] uppercase"
        >
          Scroll
          <span className="h-8 bg-white/40 w-px overflow-hidden">
            <span className="story-cue bg-white block h-1/2 w-full" />
          </span>
        </div>
        <div
          aria-hidden
          className="right-6 bottom-7 gap-3 text-xs font-semibold lg:right-12 lg:bottom-11 absolute flex items-center tabular-nums"
        >
          <span ref={counter}>01</span>
          <span className="gap-1 flex">
            {CHAPTERS.map((c, i) => (
              <span key={c.title} className="h-0.5 w-3 bg-white/30 sm:w-6 overflow-hidden">
                <span
                  ref={(el) => {
                    bars.current[i] = el
                  }}
                  className="bg-white block h-full origin-left"
                  style={{ transform: `scaleX(${i === 0 ? 1 : 0})` }}
                />
              </span>
            ))}
          </span>
          <span>{String(CHAPTERS.length).padStart(2, '0')}</span>
        </div>
      </div>
    </section>
  )
}

function CalloutItem({ callout, index, still }: { callout: Callout; index: number; still?: boolean }) {
  return (
    <li
      className={cn(
        'gap-2 flex max-w-[11rem]',
        !still && 'lg:absolute lg:left-(--x) lg:w-max',
        !still && index > 1 && 'max-sm:hidden',
      )}
      style={still ? undefined : ({ top: `${callout.y}%`, '--x': `${callout.x}%` } as CSSProperties)}
    >
      <span aria-hidden className="mt-1 size-2 bg-white shrink-0" />
      <span className="text-xs">
        <span className="font-semibold block break-words">{callout.text}</span>
        {callout.note && (
          <span className="mt-0.5 font-medium tracking-wider block text-[10px] uppercase">
            {callout.note}
          </span>
        )}
      </span>
    </li>
  )
}

/** The hero's store-name form, sized for the red story. It continues to sign-up with the name. */
function StoryClaim() {
  const { name, setName, sub, submit } = useStoreClaim()
  return (
    <form onSubmit={submit}>
      <label htmlFor="story-claim-name" className="sr-only">
        Store name
      </label>
      <div className="gap-2 bg-white p-1.5 flex items-center rounded-full shadow-float">
        <input
          id="story-claim-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name your store"
          maxLength={60}
          autoComplete="off"
          className="h-11 min-w-0 px-4 text-base flex-1 rounded-full bg-transparent text-foreground outline-none placeholder:text-muted"
        />
        <button type="submit" className={buttonClass('ink', 'h-11 px-4 sm:px-5')}>
          Create your store <ArrowRight className="size-4 max-sm:hidden" aria-hidden />
        </button>
      </div>
      <p className="mt-3 gap-x-4 gap-y-1 pl-4 text-xs flex flex-wrap items-center">
        <span className="font-mono" aria-live="polite">
          {sub || 'yourstore'}.{STORE_ROOT}
        </span>
        <ConsoleLink className="gap-1 font-semibold inline-flex items-center hover:underline">
          Try the demo <ArrowRight className="size-3.5" aria-hidden />
        </ConsoleLink>
      </p>
    </form>
  )
}

/** Reduced motion: the same five chapters as a list, each with its picture standing still. */
function StillStory() {
  return (
    <section aria-labelledby="story-title" className="story px-4 py-20 sm:px-6 text-white bg-accent-strong">
      <h2 id="story-title" className="sr-only">
        How a brand grows on RedCommerce
      </h2>
      <ol className="max-w-6xl gap-16 mx-auto grid">
        {CHAPTERS.map((c, i) => (
          <li key={c.title} className="gap-8 lg:grid-cols-2 grid grid-cols-1 items-center">
            <div>
              <p className="gap-3 text-lg font-medium flex items-center">
                <span aria-hidden className="size-3 bg-white" />
                {c.marker}
              </p>
              <h3 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl leading-[1.02]">{c.title}</h3>
              <ul className="mt-6 gap-4 sm:grid-cols-2 grid">
                {c.callouts.map((co, j) => (
                  <CalloutItem key={co.text} callout={co} index={j} still />
                ))}
              </ul>
              {i === LAST && (
                <div className="mt-8 max-w-md">
                  <StoryClaim />
                </div>
              )}
            </div>
            <StillShape index={i} />
          </li>
        ))}
      </ol>
    </section>
  )
}

function StillShape({ index }: { index: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = canvas.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return
    const paint = () => {
      const size = cv.clientWidth
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      cv.width = cv.height = Math.round(size * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const { targets, particles } = fieldFor(gridFor(size * 1.6))
      drawField(ctx, targets, particles, { x: 0, y: 0, size }, index, 0, 0)
    }
    const sized = new ResizeObserver(paint)
    sized.observe(cv)
    return () => sized.disconnect()
  }, [index])

  return <canvas ref={canvas} aria-hidden className="max-w-md mx-auto block aspect-square w-full" />
}
