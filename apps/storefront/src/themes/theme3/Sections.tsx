import { categoryPhoto, nowMs } from '@rc/fixtures'
import { cn } from '@rc/ui'
import { MessageCircle } from 'lucide-react'
import { Link } from 'react-router'
import { Countdown } from '../../components/Countdown'
import { Photo } from '../../components/product'
import { CouponCode, promoTerms } from '../../components/promo'
import { SalesBand } from '../../components/SalesBand'
import {
  BrandStory,
  Comparison,
  CtaBand,
  Faq,
  PromoBlock,
  SectionButton,
  SectionStack,
  SellerHero,
  Testimonials,
  sectionProducts,
} from '../../components/sections'
import { PRODUCT_LAYOUT, SPACING, TemplateHero, useTemplateLook } from '../../components/templateLook'
import { buttonClass } from '../../components/ui'
import { t, tp } from '../../i18n'
import { currentDeal, popularCategories, productsIn, sellsThroughSales } from '../../lib/catalog'
import { firstName, paths, waLink } from '../../lib/paths'
import { useShop } from '../../state/shop'
import type { SectionsProps } from '../types'
import { Heading, ProductGrid } from './ProductCard'

/** Categories as tall photos with serif names, a row that scrolls on phones. */
export function CategoryIndex() {
  const { catalog, store } = useShop()
  const list = popularCategories(catalog)
  return (
    <section aria-labelledby="lb-cat-h">
      <Heading
        id="lb-cat-h"
        title={t('theme.shopByCategory')}
        action={{ label: t('theme.exploreAll'), to: paths.search(store, '', { sort: 'best' }) }}
      />
      <ul className="-mx-4 gap-4 px-4 md:mx-0 md:grid md:grid-cols-3 md:px-0 lg:grid-cols-6 no-scrollbar flex snap-x overflow-x-auto">
        {list.map((c) => (
          <li key={c.id} className="md:w-auto w-[42%] shrink-0 snap-start">
            <Link to={paths.category(store, c.id)} className="group block">
              <Photo id={categoryPhoto(c.id)} width={480} ratio={1.25} className="aspect-[4/5] rounded-[2px]" />
              <span className="lb-display mt-3 text-xl block group-hover:underline">{c.name}</span>
              <span className="text-xs text-[color:var(--sf-muted)]">
                {tp('theme.products', productsIn(catalog, c.id).length)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** The offer that ends soonest: terms, its code or "applied in cart", a countdown, and what it covers. */
function DealBand() {
  const { catalog } = useShop()
  const deal = currentDeal(catalog, nowMs())
  if (!deal) return null
  return (
    <section aria-labelledby="lb-deal-h" className="space-y-6">
      <div className="gap-6 py-8 lg:flex-row lg:items-end lg:justify-between flex flex-col border-y border-[color:var(--sf-line)]">
        <div className="min-w-0">
          <p className="text-xs text-[color:var(--sf-muted)]">{t('theme.dealOfWeek')}</p>
          <h2 id="lb-deal-h" className="lb-display mt-1 text-4xl md:text-5xl">
            {deal.promotion.name}
          </h2>
          <p className="mt-2 text-sm text-[color:var(--sf-muted)]">{promoTerms(deal.promotion)}</p>
          <div className="mt-4">
            {deal.promotion.trigger === 'code' ? (
              <CouponCode code={deal.promotion.code} />
            ) : (
              <span className="text-sm font-semibold">{t('theme.appliedInCart')}</span>
            )}
          </div>
        </div>
        <div className="shrink-0">
          <p className="mb-2 text-xs text-[color:var(--sf-muted)]">{t('theme.endsIn')}</p>
          <Countdown endAt={deal.promotion.endAt} boxClassName="rounded-[2px] border border-[color:var(--sf-line)]" />
        </div>
      </div>
      <ProductGrid products={deal.products.slice(0, 4)} rail />
    </section>
  )
}

/** Theme 3 renderer for page sections: serif headings over thin rules, products on light cards. */
export function Sections({ sections, seller }: SectionsProps) {
  const { catalog, store } = useShop()
  const look = useTemplateLook()
  const layout = PRODUCT_LAYOUT[look.products]
  return (
    <SectionStack sections={sections} className={SPACING[look.spacing]}>
      {sections.map((s) => {
        switch (s.kind) {
          case 'hero':
            return seller ? (
              <SellerHero key={s.id} section={s} seller={seller} />
            ) : (
              <TemplateHero key={s.id} section={s} />
            )
          case 'category':
            return <CategoryIndex key={s.id} />
          case 'featured_product':
          case 'collection':
            return (
              <section key={s.id} aria-labelledby={`${s.id}-h`}>
                <Heading
                  id={`${s.id}-h`}
                  title={
                    s.headline ||
                    (seller
                      ? t('theme.picks', { name: firstName(seller.name) })
                      : s.kind === 'collection'
                        ? t('theme.ourCollection')
                        : t('theme.featuredProducts'))
                  }
                  action={{ label: t('theme.browseAll'), to: paths.search(store) }}
                />
                <ProductGrid
                  products={sectionProducts(catalog, s, layout.limit)}
                  rail={layout.rail}
                  className={layout.className}
                />
              </section>
            )
          case 'promotion':
            return <PromoBlock key={s.id} section={s} seller={seller} />
          case 'countdown':
            return <DealBand key={s.id} />
          case 'testimonials':
            return <Testimonials key={s.id} section={s} Heading={Heading} />
          case 'comparison':
            return <Comparison key={s.id} section={s} Heading={Heading} />
          case 'brand_story':
            return <BrandStory key={s.id} section={s} />
          case 'faq':
            return <Faq key={s.id} section={s} Heading={Heading} />
          case 'cta':
            return seller ? (
              <CtaBand
                key={s.id}
                section={s}
                action={
                  <a
                    href={waLink(seller.whatsapp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(buttonClass('light', 'lg'))}
                  >
                    <MessageCircle aria-hidden="true" />
                    {s.ctaLabel || t('theme.messageMe')}
                    <span className="sr-only">{t('theme.onWhatsApp')}</span>
                  </a>
                }
              />
            ) : sellsThroughSales(catalog) ? (
              <SalesBand key={s.id} section={s} />
            ) : (
              <CtaBand
                key={s.id}
                section={s}
                action={
                  <SectionButton
                    section={s}
                    fallback={paths.search(store, '', { sort: 'best' })}
                    label={s.ctaLabel || t('theme.shopBest')}
                    variant="light"
                    size="lg"
                  />
                }
              />
            )
          default:
            return null
        }
      })}
    </SectionStack>
  )
}
