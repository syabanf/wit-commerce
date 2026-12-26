import { ShoppingBag } from 'lucide-react'
import { Link } from 'react-router'
import { PaymentHints, SummaryRows, VoucherForm } from '../../components/cartParts'
import { FreeShippingProgress } from '../../components/FreeShipping'
import { Money } from '../../components/Money'
import { Button, ButtonLink, EmptyState, QtyStepper } from '../../components/ui'
import type { CartView } from '../../features/cartView'
import { t } from '../../i18n'
import { MAX_QTY } from '../../lib/cart'
import { categoryName, variantAvailable } from '../../lib/catalog'
import { paths } from '../../lib/paths'
import { useShop } from '../../state/shop'
import { PieceImage } from './pieces'
import { Heading, ProductGrid } from './ProductCard'

/** Theme 3 bag: a serif title, pieces on hairline rows, the summary in a thin-ruled column. */
export function Cart({ view }: { view: CartView }) {
  const { store, catalog } = useShop()
  const crossSell = view.crossSell.length > 0 && (
    <section aria-labelledby="lb-cross-h">
      <Heading id="lb-cross-h" title={t('checkout.cart.alsoLike')} />
      <ProductGrid products={view.crossSell} rail />
    </section>
  )
  if (!view.items.length)
    return (
      <div className="space-y-14">
        <h1 className="lb-display text-[clamp(2.75rem,2rem+3vw,5rem)]">{t('checkout.cart.titleShort')}</h1>
        <EmptyState
          icon={<ShoppingBag aria-hidden="true" />}
          title={t('checkout.cart.empty')}
          text={t('checkout.cart.emptyText')}
          action={
            <ButtonLink to={paths.home(store)} variant="primary">
              {t('checkout.cart.startShopping')}
            </ButtonLink>
          }
        />
        {crossSell}
      </div>
    )
  return (
    <div className="space-y-16">
      <div>
        <h1 className="lb-display pb-6 text-[clamp(2.75rem,2rem+3vw,5rem)]">
          {t('checkout.cart.titleShort')}{' '}
          <span className="font-sans text-lg align-middle text-[color:var(--sf-muted)]">({view.totals.count})</span>
        </h1>
        <div className="gap-10 lg:grid-cols-[minmax(0,1fr)_380px] xl:gap-16 grid grid-cols-1">
          <ul className="min-w-0 divide-y divide-[color:var(--sf-line)] self-start border-y border-[color:var(--sf-line)]">
            {view.items.map((item) => {
              const left = variantAvailable(catalog, item.product, item.variant.id)
              const max = left === null ? MAX_QTY : Math.max(1, left)
              const optionText = Object.entries(item.variant.optionValues ?? {})
                .map(([k, v]) => `${k}: ${v}`)
                .join(' · ')
              return (
                <li key={item.line.key} className="gap-5 py-6 flex">
                  <Link
                    to={paths.product(store, item.product.id)}
                    tabIndex={-1}
                    aria-hidden="true"
                    className="w-20 md:w-28 shrink-0 self-start"
                  >
                    <PieceImage product={item.product} size="sm" />
                  </Link>
                  <div className="min-w-0 gap-1 flex flex-1 flex-col">
                    <p className="text-[11px] text-[color:var(--sf-muted)]">
                      {categoryName(catalog, item.product.categoryId)}
                    </p>
                    <div className="gap-3 flex items-start justify-between">
                      <p className="lb-display min-w-0 text-xl leading-snug md:text-2xl">{item.product.name}</p>
                      <Money idr={item.total} className="sf-price font-semibold shrink-0 justify-end" />
                    </div>
                    {optionText && <p className="text-sm text-[color:var(--sf-muted)]">{optionText}</p>}
                    {item.modifiers.map((m) => (
                      <p key={m.optionId} className="text-xs text-[color:var(--sf-muted)]">
                        {m.groupName}: {m.name}
                        {!!m.priceDelta && (
                          <>
                            {' ('}
                            <Money idr={m.priceDelta} sign="+" />)
                          </>
                        )}
                      </p>
                    ))}
                    <div className="gap-x-4 pt-3 mt-auto flex flex-wrap items-center">
                      <QtyStepper
                        value={item.line.qty}
                        onChange={(q) => view.setQty(item.line.key, q)}
                        max={max}
                        label={t('checkout.cart.quantityOf', { name: item.product.name })}
                      />
                      <Link
                        to={paths.product(store, item.product.id)}
                        className="min-h-11 text-sm inline-flex items-center underline underline-offset-4"
                      >
                        {t('checkout.cart.edit')}
                        <span className="sr-only"> {item.product.name}</span>
                      </Link>
                      <Button variant="ghost" className="px-0 font-normal" onClick={() => view.remove(item)}>
                        {t('checkout.cart.remove')}
                        <span className="sr-only"> {item.product.name}</span>
                      </Button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
          <aside
            aria-label={t('checkout.cart.orderSummary')}
            className="space-y-6 lg:sticky lg:top-[var(--sf-sticky-top)] lg:border-l lg:border-[color:var(--sf-line)] lg:pl-8 self-start"
          >
            <FreeShippingProgress />
            <VoucherForm view={view} />
            <PaymentHints hints={view.paymentHints} />
            <SummaryRows
              subtotal={view.totals.subtotal}
              discounts={view.totals.discounts}
              shipping={view.shipping}
              shippingLabel={t('checkout.summary.shippingEstimate')}
              total={view.total}
              tax={view.tax}
            />
            <ButtonLink to={paths.checkout(store)} variant="primary" size="lg" full>
              {t('checkout.cart.checkout')}
            </ButtonLink>
          </aside>
        </div>
      </div>
      {crossSell}
    </div>
  )
}
