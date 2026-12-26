import type { Product } from '@rc/types'
import { cn } from '@rc/ui'
import { ChevronLeft, ChevronRight, ShoppingBag, X } from 'lucide-react'
import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { Link } from 'react-router'
import { Money } from '../../components/Money'
import { PriceTag } from '../../components/product'
import { ModifierGroups, OptionPickers } from '../../components/productParts'
import { ButtonLink } from '../../components/ui'
import { useProductDetail } from '../../features/product'
import { t } from '../../i18n'
import { categoryName } from '../../lib/catalog'
import { paths } from '../../lib/paths'
import { useShop } from '../../state/shop'
import { Hanger, PieceImage } from './pieces'

const DRAG_PX = 6

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Sideways scrolling for the rail: a vertical wheel moves it until an end, then the page scrolls on;
 * a mouse drags it. Returns a click guard so a drag never takes a piece.
 */
function useRailScroll(ref: RefObject<HTMLDivElement | null>) {
  const dragged = useRef(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return
      const max = el.scrollWidth - el.clientWidth
      if ((e.deltaY < 0 && el.scrollLeft <= 0) || (e.deltaY > 0 && el.scrollLeft >= max - 1)) return
      e.preventDefault()
      el.scrollLeft += e.deltaY
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [ref])
  return {
    onPointerDown: (e: PointerEvent) => {
      const el = ref.current
      if (!el || e.pointerType !== 'mouse' || e.button !== 0) return
      const startX = e.clientX
      const startLeft = el.scrollLeft
      dragged.current = false
      const move = (ev: globalThis.PointerEvent) => {
        const dx = ev.clientX - startX
        if (Math.abs(dx) > DRAG_PX) dragged.current = true
        if (dragged.current) el.scrollLeft = startLeft - dx
      }
      const up = () => {
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
      }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
    },
    onClickCapture: (e: MouseEvent) => {
      if (!dragged.current) return
      dragged.current = false
      e.preventDefault()
      e.stopPropagation()
    },
  }
}

/**
 * Every piece on one long rail that scrolls sideways. Hovering a piece shows Take; taking it fades the
 * rest, lifts it off its hanger and opens its details in place. Hang it back, or Esc, returns to the rail.
 */
export function Rail({ products, meta, watermark }: { products: Product[]; meta: ReactNode; watermark?: string }) {
  const scroller = useRef<HTMLDivElement>(null)
  const takenFrom = useRef<HTMLButtonElement | null>(null)
  const [takenId, setTakenId] = useState<string | null>(null)
  const scroll = useRailScroll(scroller)
  const taken = products.find((p) => p.id === takenId) ?? null

  const hintId = useId()
  const hangBack = useCallback(() => {
    setTakenId(null)
    requestAnimationFrame(() => takenFrom.current?.focus())
  }, [])
  useEffect(() => {
    if (!taken) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') hangBack()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [taken, hangBack])

  // Arrow keys step from one piece to the next and keep it in view.
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button[data-take]')]
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement)
    if (at < 0) return
    const next = buttons[at + (e.key === 'ArrowRight' ? 1 : -1)]
    if (!next) return
    e.preventDefault()
    next.focus()
    next.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' })
  }
  const nudge = (dir: 1 | -1) => {
    const el = scroller.current
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reducedMotion() ? 'auto' : 'smooth' })
  }

  return (
    <div className="relative overflow-x-clip">
      {watermark && (
        <p
          aria-hidden="true"
          className="lb-display bottom-0 left-0 pointer-events-none absolute text-[22vw] leading-none whitespace-nowrap opacity-[0.045] select-none"
        >
          {watermark}
        </p>
      )}
      <div className="gap-3 px-4 py-3 text-xs md:px-8 relative flex flex-wrap items-center justify-between text-[color:var(--sf-muted)]">
        {meta}
        {taken ? (
          <button
            type="button"
            onClick={hangBack}
            className="min-h-11 gap-1.5 font-semibold inline-flex items-center text-[color:var(--sf-text)]"
          >
            {t('theme.lb.hangBack')}
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : (
          <span className="gap-1 flex">
            <button
              type="button"
              onClick={() => nudge(-1)}
              aria-label={t('theme.lb.scrollBack')}
              className="size-11 inline-flex items-center justify-center rounded-full border border-[color:var(--sf-line)] text-[color:var(--sf-text)] hover:border-[color:var(--sf-text)]"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => nudge(1)}
              aria-label={t('theme.lb.scrollOn')}
              className="size-11 inline-flex items-center justify-center rounded-full border border-[color:var(--sf-line)] text-[color:var(--sf-text)] hover:border-[color:var(--sf-text)]"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </span>
        )}
      </div>
      <div className="relative grid">
        <div
          inert={!!taken}
          className={cn('min-w-0 [grid-area:1/1] transition-opacity duration-500', taken && 'opacity-10')}
        >
          <div
            ref={scroller}
            role="region"
            aria-label={t('theme.lb.railRegion')}
            aria-describedby={hintId}
            tabIndex={0}
            {...scroll}
            className="no-scrollbar cursor-grab overflow-x-auto overscroll-x-contain active:cursor-grabbing"
          >
            <ul
              onKeyDown={onKeyDown}
              className="gap-5 px-4 pt-1 pb-8 md:gap-8 md:px-8 relative flex w-max before:absolute before:inset-x-0 before:top-[3px] before:h-[1.5px] before:bg-[var(--sf-text)]"
            >
              {products.map((p) => (
                <RailPiece
                  key={p.id}
                  product={p}
                  onTake={(button) => {
                    takenFrom.current = button
                    setTakenId(p.id)
                  }}
                />
              ))}
            </ul>
          </div>
          <p id={hintId} className="px-4 text-xs md:px-8 text-[color:var(--sf-muted)]">
            {t('theme.lb.railHint')}
          </p>
        </div>
        {taken && <TakenPiece key={taken.id} product={taken} onHangBack={hangBack} />}
      </div>
    </div>
  )
}

function RailPiece({ product, onTake }: { product: Product; onTake: (button: HTMLButtonElement) => void }) {
  const { catalog } = useShop()
  return (
    <li className="w-36 md:w-44 flex shrink-0 flex-col items-center">
      <Hanger className="relative -mb-px text-[color:var(--sf-muted)]" />
      <button
        type="button"
        data-take
        onClick={(e) => onTake(e.currentTarget)}
        aria-label={t('theme.lb.takePiece', { name: product.name })}
        className="group relative block w-full rounded-[2px]"
      >
        <PieceImage
          product={product}
          size="sm"
          ratio={1.3}
          className="transition-transform duration-300 motion-safe:group-hover:-translate-y-1"
        />
        <span
          aria-hidden="true"
          className="top-6 size-14 text-xs font-semibold absolute left-1/2 flex -translate-x-1/2 scale-90 items-center justify-center rounded-full bg-[var(--sf-bg)] opacity-0 shadow-float transition group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100"
        >
          {t('theme.lb.take')}
        </span>
      </button>
      <p className="mt-3 text-[11px] max-w-full truncate text-[color:var(--sf-muted)]">
        {categoryName(catalog, product.categoryId)}
      </p>
      <p className="lb-display text-base leading-tight line-clamp-2 text-center">{product.name}</p>
    </li>
  )
}

/** The taken piece: lifted, with category, title, short attributes, price, sizes and Add, over the faded rail. */
function TakenPiece({ product, onHangBack }: { product: Product; onHangBack: () => void }) {
  const { catalog, cart, store } = useShop()
  const detail = useProductDetail(product)
  const heading = useRef<HTMLHeadingElement>(null)
  const image = useRef<HTMLDivElement>(null)
  const bag = useRef<HTMLDivElement>(null)
  const [flight, setFlight] = useState<{ dx: number; dy: number; id: number } | null>(null)
  const [added, setAdded] = useState(0)
  useEffect(() => heading.current?.focus(), [])

  const attributes = detail.specs
    .slice(0, 3)
    .map((s) => s.value)
    .join(' · ')
  const add = () => {
    if (!detail.add()) return
    setAdded((n) => n + 1)
    const from = image.current?.getBoundingClientRect()
    const to = bag.current?.getBoundingClientRect()
    if (!from || !to || reducedMotion()) return
    setFlight({
      dx: to.left + to.width / 2 - (from.left + from.width / 2),
      dy: to.top + to.height / 2 - (from.top + from.height / 2),
      id: Date.now(),
    })
  }

  return (
    <div className="gap-6 px-4 pb-8 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-10 md:px-8 relative z-10 grid grid-cols-1 [grid-area:1/1]">
      <div className="md:sticky md:top-[var(--sf-sticky-top)] flex flex-col items-center self-start">
        <div className="w-full max-w-[15rem] md:max-w-[22rem] flex flex-col items-center motion-safe:animate-[lb-lift_.7s_cubic-bezier(.2,.8,.2,1)_both]">
          <Hanger className="relative -mb-px text-[color:var(--sf-muted)]" />
          <div ref={image} className="relative w-full">
            <PieceImage product={product} size="lg" ratio={1.25} eager className="shadow-float" />
            {flight && (
              <div
                key={flight.id}
                aria-hidden="true"
                onAnimationEnd={() => setFlight(null)}
                className="inset-0 absolute animate-[lb-into-bag_.8s_cubic-bezier(.5,0,.75,.4)_forwards]"
                style={{ '--lb-dx': `${flight.dx}px`, '--lb-dy': `${flight.dy}px` } as CSSProperties}
              >
                <PieceImage product={product} size="lg" ratio={1.25} />
              </div>
            )}
          </div>
        </div>
        <div ref={bag} className="mt-6 relative">
          <Link
            to={paths.cart(store)}
            aria-label={t('theme.lb.bag', { count: cart.count })}
            className="size-16 relative flex items-center justify-center rounded-[6px] border border-[color:var(--sf-line)] bg-[var(--sf-bg)]"
          >
            <ShoppingBag
              key={added}
              className={cn('size-7', added > 0 && 'motion-safe:animate-[lb-bump_.4s_ease-out_.75s]')}
              aria-hidden="true"
            />
            {cart.count > 0 && (
              <span
                aria-hidden="true"
                className="-top-2 -right-2 h-5 min-w-5 px-1 font-bold absolute flex items-center justify-center rounded-full bg-[var(--sf-primary)] text-[10px] text-[color:var(--sf-on-primary)]"
              >
                {cart.count}
              </span>
            )}
          </Link>
        </div>
      </div>
      <div className="min-w-0 md:pt-6 max-w-xl">
        <div className="gap-3 flex items-center justify-between">
          <p className="text-xs text-[color:var(--sf-muted)]">{categoryName(catalog, product.categoryId)}</p>
          {/* Phones scroll the meta row's Hang it back out of view; this one sits by the title. */}
          <button
            type="button"
            onClick={onHangBack}
            className="min-h-11 gap-1.5 text-xs font-semibold md:hidden inline-flex items-center"
          >
            {t('theme.lb.hangBack')}
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <h2 ref={heading} tabIndex={-1} className="lb-display mt-1 text-4xl md:text-6xl break-words outline-none">
          {product.name}
        </h2>
        {attributes && <p className="mt-3 text-sm">{attributes}</p>}
        <div className="mt-4">
          <PriceTag product={product} price={detail.variant?.price} priceClassName="text-lg font-semibold" />
          {detail.cartDiscountPct && (
            <p className="mt-1 text-xs font-semibold text-[color:var(--sf-primary-text)]">
              {t('theme.cartDiscount', { pct: detail.cartDiscountPct })}
            </p>
          )}
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[color:var(--sf-muted)]">{product.description}</p>
        {product.assisted ? (
          <ButtonLink to={paths.product(store, product.id)} variant="primary" size="lg" className="mt-6">
            {t('theme.talkToSales')}
          </ButtonLink>
        ) : (
          <div className="mt-6 space-y-5">
            <OptionPickers detail={detail} />
            <ModifierGroups detail={detail} />
            {detail.blocker && (
              <p role="status" className="text-sm font-semibold text-[color:var(--sf-muted)]">
                {detail.blocker}
              </p>
            )}
            <button
              type="button"
              onClick={add}
              disabled={!!detail.blocker}
              className="min-h-12 gap-2 px-6 font-semibold flex w-full items-center justify-center rounded-full bg-[var(--sf-primary)] text-[color:var(--sf-on-primary)] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {added ? t('theme.lb.added') : t('theme.lb.add')} · <Money idr={detail.lineTotal} />
            </button>
          </div>
        )}
        <p aria-live="polite" className="sr-only">
          {added ? t('theme.lb.added') : ''}
        </p>
        <div className="mt-4 gap-x-4 text-xs flex flex-wrap items-center text-[color:var(--sf-muted)]">
          <Link
            to={paths.product(store, product.id)}
            className="min-h-11 font-semibold inline-flex items-center text-[color:var(--sf-text)] underline underline-offset-4"
          >
            {t('theme.lb.fullDetails')}
          </Link>
          <span className="md:inline hidden">{t('theme.lb.escHint')}</span>
        </div>
      </div>
    </div>
  )
}
