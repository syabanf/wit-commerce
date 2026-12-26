import type { Product } from '@rc/types'
import { cn } from '@rc/ui'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { Money } from '../../components/Money'
import { HeartButton, automaticDiscountFor, discountFor } from '../../components/product'
import { type HeadingProps, PRODUCT_GRID, productRail, productRailItem } from '../../components/sections'
import { t } from '../../i18n'
import { categoryName, fromPrice } from '../../lib/catalog'
import { paths } from '../../lib/paths'
import { useShop } from '../../state/shop'
import { PieceImage } from './pieces'

/** Theme 3 card: the photo on a light card, then category, serif name and price. No box, only space. */
export function ProductCard({ product, className }: { product: Product; className?: string }) {
  const { catalog, store } = useShop()
  const to = paths.product(store, product.id)
  const pct = discountFor(catalog, product)
  const cartDiscountPct = automaticDiscountFor(catalog, product)
  return (
    <article className={cn('group min-w-0 relative flex flex-col', className)}>
      <div className="relative">
        <Link to={to} tabIndex={-1} aria-hidden="true" className="block">
          <PieceImage
            product={product}
            className="transition-transform duration-300 motion-safe:group-hover:-translate-y-0.5"
          />
        </Link>
        {pct && (
          <span className="top-3 left-3 px-2.5 py-1 font-semibold absolute rounded-full bg-[var(--sf-bg)] text-[11px]">
            -{pct}%
          </span>
        )}
        <HeartButton product={product} tone="bare" className="top-1 right-1 absolute" />
      </div>
      <p className="mt-3 text-[11px] truncate text-[color:var(--sf-muted)]">
        {categoryName(catalog, product.categoryId)}
      </p>
      <h3 className="lb-display mt-0.5 text-lg leading-snug line-clamp-2">
        <Link to={to} className="hover:underline">
          {product.name}
        </Link>
      </h3>
      <p className="sf-price pt-1 text-sm mt-auto">
        {product.assisted ? t('theme.talkToSales') : <Money idr={fromPrice(product)} />}
      </p>
      {cartDiscountPct && (
        <p className="text-xs font-semibold text-[color:var(--sf-primary-text)]">
          {t('theme.cartDiscount', { pct: cartDiscountPct })}
        </p>
      )}
    </article>
  )
}

/** Listing grid, or with `rail` one row that scrolls below lg. */
export function ProductGrid({
  products,
  className,
  rail = false,
}: {
  products: Product[]
  className?: string
  rail?: boolean
}) {
  return (
    <ul className={cn(rail ? productRail(products.length) : PRODUCT_GRID, className)}>
      {products.map((p, i) => (
        <li key={p.id} className={cn('min-w-0 flex', rail && productRailItem(i, products.length))}>
          <ProductCard product={p} className="w-full" />
        </li>
      ))}
    </ul>
  )
}

/** A serif section title over a thin rule, with a quiet text link on the right. */
export function Heading({ title, id, action }: HeadingProps) {
  return (
    <div className="mb-6 gap-3 pb-3 flex flex-wrap items-end justify-between border-b border-[color:var(--sf-line)]">
      <h2 id={id} className="lb-display text-3xl md:text-4xl">
        {title}
      </h2>
      {action && (
        <Link
          to={action.to}
          className="min-h-11 gap-1 text-sm inline-flex items-center underline underline-offset-4 hover:no-underline"
        >
          {action.label}
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}
