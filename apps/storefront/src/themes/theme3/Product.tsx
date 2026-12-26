import { useState } from 'react'
import { Link } from 'react-router'
import { BeautyFacts } from '../../components/beauty'
import { Money } from '../../components/Money'
import { OfferInfo } from '../../components/OfferInfo'
import { HeartButton, PriceTag, Rating } from '../../components/product'
import { AddedDrawer, ModifierGroups, OptionPickers, SpecTable, StockLine } from '../../components/productParts'
import { CodeOfferStrip } from '../../components/promo'
import { TalkToSalesForm } from '../../components/TalkToSales'
import { QtyStepper } from '../../components/ui'
import type { ProductDetail } from '../../features/product'
import { t } from '../../i18n'
import type { CartItem } from '../../lib/cart'
import { paths } from '../../lib/paths'
import { useShop } from '../../state/shop'
import { Hanger, PieceImage } from './pieces'
import { Heading, ProductGrid } from './ProductCard'

/** Theme 3 product page: the piece hanging large on the left, an editorial column of details on the right. */
export function Product({ detail }: { detail: ProductDetail }) {
  const { store } = useShop()
  const [added, setAdded] = useState<CartItem | null>(null)
  const { product } = detail
  const attributes = detail.specs
    .slice(0, 3)
    .map((s) => s.value)
    .join(' · ')
  const add = () => {
    const item = detail.add()
    if (item) setAdded(item)
  }
  return (
    <div>
      <nav aria-label={t('theme.breadcrumb')} className="mb-6">
        <ol className="gap-2 text-xs flex flex-wrap text-[color:var(--sf-muted)]">
          <li className="after:ml-2 after:content-['/']">
            <Link to={paths.home(store)} className="min-h-11 inline-flex items-center hover:underline">
              {t('theme.home')}
            </Link>
          </li>
          {detail.path.map((c) => (
            <li key={c.id} className="after:ml-2 after:content-['/'] last:after:content-none">
              <Link to={paths.category(store, c.id)} className="min-h-11 inline-flex items-center hover:underline">
                {c.name}
              </Link>
            </li>
          ))}
        </ol>
      </nav>
      <div className="gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] xl:gap-20 grid grid-cols-1">
        <div className="lg:sticky lg:top-[var(--sf-sticky-top)] relative flex flex-col items-center self-start">
          <div aria-hidden="true" className="inset-x-0 top-[3px] absolute h-[1.5px] bg-[var(--sf-text)]" />
          <Hanger className="relative -mb-px text-[color:var(--sf-muted)]" />
          <div className="relative w-full max-w-[min(34rem,calc((100dvh-11rem)/1.25))]">
            <PieceImage product={product} size="lg" eager />
            <HeartButton product={product} className="top-3 right-3 absolute" />
            {detail.discountPct && (
              <span className="bottom-4 left-4 px-3 py-1 text-xs font-semibold absolute rounded-full bg-[var(--sf-bg)]">
                -{detail.discountPct}%
              </span>
            )}
          </div>
        </div>
        <div className="min-w-0 space-y-6 lg:pt-10">
          <div>
            {detail.path.length > 0 && (
              <p className="text-xs text-[color:var(--sf-muted)]">{detail.path.at(-1)!.name}</p>
            )}
            <h1 className="lb-display mt-1 text-5xl md:text-6xl break-words">{product.name}</h1>
            {attributes && <p className="mt-3 text-sm">{attributes}</p>}
            <Rating product={product} className="mt-3" />
          </div>
          {product.assisted ? (
            <p className="text-lg font-semibold">{t('theme.priceOnRequest')}</p>
          ) : (
            <div>
              <PriceTag product={product} price={detail.variant?.price} priceClassName="text-2xl font-semibold" />
              {detail.cartDiscountPct && (
                <p className="mt-1 text-sm font-semibold text-[color:var(--sf-primary-text)]">
                  {t('theme.cartDiscount', { pct: detail.cartDiscountPct })}
                </p>
              )}
            </div>
          )}
          {!product.assisted && detail.codeOffer && <CodeOfferStrip {...detail.codeOffer} />}
          <p className="leading-relaxed text-[color:var(--sf-muted)]">{product.description}</p>
          <BeautyFacts product={product} />
          {product.assisted ? (
            <div className="pt-6 border-t border-[color:var(--sf-line)]">
              <h2 className="lb-display mb-4 text-2xl">{t('theme.talkToSales')}</h2>
              <TalkToSalesForm product={product} />
            </div>
          ) : (
            <>
              <OptionPickers detail={detail} />
              <ModifierGroups detail={detail} />
              <div className="gap-4 flex flex-wrap items-center">
                <QtyStepper value={detail.qty} onChange={detail.setQty} max={detail.maxQty} />
                <StockLine detail={detail} />
              </div>
              {detail.blocker && (
                <p role="status" className="text-sm font-semibold text-danger">
                  {detail.blocker}
                </p>
              )}
              <button
                type="button"
                onClick={add}
                disabled={!!detail.blocker}
                className="min-h-14 gap-2 px-6 font-semibold flex w-full items-center justify-center rounded-full bg-[var(--sf-primary)] text-[color:var(--sf-on-primary)] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {t('theme.addToCart')} · <Money idr={detail.lineTotal} />
              </button>
              <OfferInfo product={product} />
            </>
          )}
          <section aria-labelledby="lb-best-h" className="py-5 border-y border-[color:var(--sf-line)]">
            <h2 id="lb-best-h" className="lb-display text-2xl">
              {t('theme.bestFor')}
            </h2>
            <p className="mt-1 text-sm text-[color:var(--sf-muted)]">{product.bestFor || t('theme.everydayUse')}</p>
          </section>
          {detail.specs.length > 0 && (
            <section aria-labelledby="lb-spec-h">
              <h2 id="lb-spec-h" className="lb-display text-2xl">
                {t('theme.specs')}
              </h2>
              <SpecTable detail={detail} />
            </section>
          )}
        </div>
      </div>
      {detail.related.length > 0 && (
        <section aria-labelledby="lb-related-h" className="mt-20">
          <Heading
            id="lb-related-h"
            title={t('theme.lb.hangsWith')}
            action={
              detail.path.length
                ? { label: t('theme.exploreAll'), to: paths.category(store, detail.path.at(-1)!.id) }
                : undefined
            }
          />
          <ProductGrid products={detail.related} rail />
        </section>
      )}
      <AddedDrawer item={added} onClose={() => setAdded(null)} />
    </div>
  )
}
