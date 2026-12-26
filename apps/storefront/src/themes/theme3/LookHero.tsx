import { fmtIdr } from '@rc/fixtures'
import type { Product } from '@rc/types'
import { cn, toast } from '@rc/ui'
import { ArrowLeft, ArrowUpRight, ChevronRight } from 'lucide-react'
import { type KeyboardEvent, type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Money } from '../../components/Money'
import { Photo } from '../../components/product'
import { t, tp } from '../../i18n'
import { paths } from '../../lib/paths'
import { useNow, useShop } from '../../state/shop'
import { type Look, chooseValue, initialValues, pieceState, priceLook } from './looks'
import { Hanger, PieceImage, SizeScale } from './pieces'

const SWIPE_PX = 48
const pad = (n: number) => String(n).padStart(2, '0')

function lookLink(store: string, look: Look): { to: string; label: string } {
  switch (look.source.kind) {
    case 'collection':
      return { to: paths.collection(store, look.source.collection.slug), label: t('theme.lb.seeCollection') }
    case 'category':
      return { to: paths.category(store, look.source.category.id), label: t('theme.lb.seeCategory') }
    default:
      return { to: paths.product(store, look.pieces[0]!.id), label: t('theme.lb.seePiece') }
  }
}

/**
 * Home hero: one look at a time. A large serif title and the look's photo on the left, its pieces
 * hanging on a rail on the right, each with a size scale and an Add pill, and Complete the look under
 * them. Next, the arrow keys and a swipe on the photo move between looks.
 */
export function LookHero({ looks }: { looks: Look[] }) {
  const [index, setIndex] = useState(0)
  const section = useRef<HTMLElement>(null)
  // A new look replaces the slide, so focus that sat inside it moves to the new Next button.
  const refocus = useRef(false)
  const look = looks[index % looks.length]!
  const go = (step: number) => {
    refocus.current = !!section.current?.contains(document.activeElement)
    setIndex((i) => (i + step + looks.length) % looks.length)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    // Radios on the size scales use the arrow keys themselves.
    if (e.target instanceof HTMLInputElement || looks.length < 2) return
    if (e.key === 'ArrowRight') go(1)
    else if (e.key === 'ArrowLeft') go(-1)
    else return
    e.preventDefault()
  }
  return (
    <section
      ref={section}
      aria-roledescription={t('theme.lb.carouselRole')}
      aria-label={t('theme.lb.carousel')}
      onKeyDown={onKeyDown}
      className="px-4 pt-6 pb-12 md:px-8 lg:pt-10 mx-auto max-w-[1440px]"
    >
      <p aria-live="polite" className="sr-only">
        {t('theme.lb.lookOf', { index: index + 1, count: looks.length, name: look.title })}
      </p>
      <LookSlide key={look.id} look={look} index={index} count={looks.length} go={go} refocus={refocus} />
    </section>
  )
}

function LookSlide({
  look,
  index,
  count,
  go,
  refocus,
}: {
  look: Look
  index: number
  count: number
  go: (step: number) => void
  refocus: RefObject<boolean>
}) {
  const { catalog, cart, store, referral } = useShop()
  const now = useNow()
  const [choices, setChoices] = useState(() =>
    Object.fromEntries(look.pieces.map((p) => [p.id, initialValues(catalog, p)])),
  )
  const states = look.pieces.map((p) => pieceState(catalog, p, choices[p.id] ?? {}))
  const lines = states.flatMap((s, i) =>
    s.variant ? [{ productId: look.pieces[i]!.id, variantId: s.variant.id, qty: 1, modifiers: [] }] : [],
  )
  const linesKey = lines.map((l) => l.variantId).join('|')
  const priced = useMemo(
    () => priceLook(catalog, lines, referral?.id ?? null, now),
    // The lines are rebuilt each render; their variants are what changes the price.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalog, linesKey, referral, now],
  )
  const allInStock = states.every((s) => s.inStock)
  const swipeFrom = useRef<number | null>(null)
  const next = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    next.current?.focus()
  }, [refocus])
  const link = lookLink(store, look)

  const addPiece = (product: Product) => {
    const variant = pieceState(catalog, product, choices[product.id] ?? {}).variant
    if (!variant) return
    cart.add({ productId: product.id, variantId: variant.id, qty: 1, modifiers: [] })
    toast(t('catalog.cart.added'), { tone: 'success', description: `${product.name}, ${fmtIdr(variant.price)}` })
  }
  const addAll = () => {
    for (const line of lines) cart.add(line)
    toast(tp('theme.lb.lookAdded', lines.length), { tone: 'success', description: look.title })
  }

  return (
    <div className="gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-16 grid grid-cols-1 motion-safe:animate-[lb-fade_.5s_ease-out]">
      <div className="min-w-0">
        <h2 className="lb-display text-[clamp(3.25rem,2.2rem+4vw,6.5rem)] break-words">{look.title}</h2>
        {look.caption && <p className="mt-3 max-w-md text-sm text-[color:var(--sf-muted)]">{look.caption}</p>}
        <Link
          to={link.to}
          className="mt-2 min-h-11 gap-1.5 text-sm font-semibold inline-flex items-center underline decoration-[color:var(--sf-line)] underline-offset-[6px] hover:decoration-[color:var(--sf-text)]"
        >
          <ArrowUpRight className="size-4" aria-hidden="true" />
          {link.label}
        </Link>
        <div
          className="mt-4 relative touch-pan-y"
          onPointerDown={(e) => {
            swipeFrom.current = e.clientX
          }}
          onPointerUp={(e) => {
            const from = swipeFrom.current
            swipeFrom.current = null
            if (from === null || count < 2) return
            const dx = e.clientX - from
            if (Math.abs(dx) > SWIPE_PX) go(dx < 0 ? 1 : -1)
          }}
        >
          <Photo
            id={look.photo.id}
            src={look.photo.src}
            width={1200}
            ratio={0.8}
            eager
            className="aspect-[5/4] lg:aspect-auto lg:h-[clamp(320px,calc(100dvh-25rem),560px)] rounded-[2px]"
          />
          {count > 1 && (
            <>
              <p
                aria-hidden="true"
                className="bottom-4 left-4 px-3 py-1 text-xs font-semibold absolute rounded-full bg-[var(--sf-bg)]/90 tabular-nums"
              >
                {pad(index + 1)} / {pad(count)}
              </p>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label={t('theme.lb.previousLook')}
                className="bottom-3 left-24 size-11 absolute inline-flex items-center justify-center rounded-full bg-[var(--sf-bg)]/90 shadow-card hover:bg-[var(--sf-bg)]"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
              </button>
              <button
                ref={next}
                type="button"
                onClick={() => go(1)}
                aria-label={t('theme.lb.nextLook')}
                className="right-4 size-20 md:right-6 md:size-24 text-sm font-semibold absolute top-1/2 inline-flex -translate-y-1/2 items-center justify-center rounded-full bg-[var(--sf-bg)] shadow-float transition motion-safe:hover:scale-105"
              >
                {t('theme.lb.next')}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="min-w-0 lg:pt-4">
        <p className="text-xs font-semibold">{t('theme.lb.inThisLook')}</p>
        <p className="text-xs text-[color:var(--sf-muted)]">{tp('theme.lb.pieces', look.pieces.length)}</p>
        <ol
          className={cn(
            '-mx-4 mt-5 gap-4 px-4 scroll-px-4 no-scrollbar flex snap-x overflow-x-auto',
            'sm:mx-0 sm:grid sm:overflow-visible sm:px-0',
            look.pieces.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3',
          )}
        >
          {look.pieces.map((product, i) => {
            const state = states[i]!
            const choice = [
              ...(state.scale ? [state.scale.values.find((v) => v.selected)?.value ?? ''] : []),
              ...state.fixed.map((f) => f.value),
            ]
              .filter(Boolean)
              .join(', ')
            return (
              <li
                key={product.id}
                className="sm:w-auto relative flex w-[64%] shrink-0 snap-start flex-col before:absolute before:-inset-x-2 before:top-[3px] before:h-[1.5px] before:bg-[var(--sf-text)]"
              >
                <Hanger className="relative mx-auto -mb-px text-[color:var(--sf-muted)]" />
                <Link to={paths.product(store, product.id)} tabIndex={-1} aria-hidden="true">
                  <PieceImage product={product} eager />
                </Link>
                <p className="mt-4 text-[11px] text-[color:var(--sf-muted)] tabular-nums">{pad(i + 1)}</p>
                <h3 className="lb-display mt-1 text-xl leading-tight">
                  <Link to={paths.product(store, product.id)} className="hover:underline">
                    {product.name}
                  </Link>
                </h3>
                <p className="mt-1.5 text-xs leading-snug line-clamp-2 min-h-[2lh] text-[color:var(--sf-muted)]">
                  {product.description}
                </p>
                <div className="mt-2 min-h-11">
                  {state.scale ? (
                    <SizeScale
                      legend={t('theme.lb.optionFor', { option: state.scale.name, name: product.name })}
                      values={state.scale.values}
                      onSelect={(value) =>
                        setChoices((c) => ({
                          ...c,
                          [product.id]: chooseValue(catalog, product, c[product.id] ?? {}, state.scale!.name, value),
                        }))
                      }
                      soldOutLabel={(value) => t('catalog.option.soldOut', { value })}
                    />
                  ) : (
                    <p className="min-h-11 text-xs flex items-end border-b border-[color:var(--sf-line)] pb-2 text-[color:var(--sf-muted)]">
                      {t('theme.lb.oneSize')}
                    </p>
                  )}
                </div>
                <p className="mt-1 min-h-[1lh] text-[11px] truncate text-[color:var(--sf-muted)]">
                  {state.fixed.map((f) => `${f.name}: ${f.value}`).join(' · ')}
                </p>
                <button
                  type="button"
                  onClick={() => addPiece(product)}
                  disabled={!state.inStock}
                  aria-label={t('theme.lb.addPiece', { name: product.name, choice: choice || t('theme.lb.oneSize') })}
                  className="mt-2 min-h-11 gap-2 px-4 text-sm flex w-full items-center justify-between rounded-full border border-[color:var(--sf-line)] bg-[var(--sf-bg)] transition hover:border-[color:var(--sf-text)] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span className="font-semibold">{t('theme.lb.add')}</span>
                  <Money idr={state.variant?.price ?? product.price} className="sf-price" />
                </button>
              </li>
            )
          })}
        </ol>
        <button
          type="button"
          onClick={addAll}
          disabled={!allInStock}
          className="mt-6 min-h-14 gap-3 pr-2 pl-5 flex w-full items-center rounded-full bg-[var(--sf-primary)] text-left text-[color:var(--sf-on-primary)] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span className="min-w-0 py-2 flex flex-1 flex-col sm:flex-row sm:items-baseline sm:gap-3">
            <span className="font-semibold whitespace-nowrap">{t('theme.lb.complete')}</span>
            {priced.discount > 0 && (
              <span className="text-xs truncate opacity-85">{priced.discounts.map((d) => d.label).join(', ')}</span>
            )}
          </span>
          <span className="gap-x-2 flex shrink-0 flex-col items-end sm:flex-row sm:items-baseline">
            {priced.discount > 0 && (
              <span className="text-xs line-through opacity-75">
                <span className="sr-only">{t('catalog.price.was')} </span>
                <Money idr={priced.subtotal} />
              </span>
            )}
            <Money idr={priced.subtotal - priced.discount} className="sf-price font-bold" />
          </span>
          <span
            aria-hidden="true"
            className="size-10 flex shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--sf-on-primary)_16%,transparent)]"
          >
            <ChevronRight className="size-4" />
          </span>
        </button>
        {!allInStock && (
          <p role="status" className="mt-2 text-xs text-[color:var(--sf-muted)]">
            {t('theme.lb.unavailable')}
          </p>
        )}
      </div>
    </div>
  )
}
