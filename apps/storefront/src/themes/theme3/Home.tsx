import { tenantPhotos } from '@rc/fixtures'
import type { Product } from '@rc/types'
import { cn } from '@rc/ui'
import { ArrowUpRight } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { EditableSection } from '../../components/sections'
import { SPACING, useTemplateLook } from '../../components/templateLook'
import type { HomeData } from '../../features/home'
import { t, tp } from '../../i18n'
import { popularCategories, productsIn, sortProducts } from '../../lib/catalog'
import { useShop } from '../../state/shop'
import { RAIL_VIEW, railPath } from './Layout'
import { LookHero } from './LookHero'
import { buildLooks } from './looks'
import { Heading, ProductGrid } from './ProductCard'
import { Rail } from './Rail'
import { CategoryIndex, Sections } from './Sections'

/** "Lari Running Co. · Jakarta": the registered address when the brand filled it in, else its first warehouse city. */
function useWhere(): string {
  const { tenant, catalog } = useShop()
  const legal = tenant.legal
  return [legal?.address, legal?.city].filter(Boolean).join(', ') || catalog.warehouses[0]?.city || ''
}

function RailMeta({ products, label }: { products: Product[]; label?: string }) {
  const where = useWhere()
  return (
    <p className="gap-x-6 gap-y-1 flex min-w-0 flex-1 flex-wrap justify-between">
      <span>{[label, tp('theme.lb.pieces', products.length)].filter(Boolean).join(' · ')}</span>
      {where && <span>{where}</span>}
    </p>
  )
}

/** `?view=rail`: every piece, or one category's, on the long rail. */
function RailPage() {
  const { catalog, store } = useShop()
  const [params] = useSearchParams()
  const cat = params.get('cat')
  const category = cat ? catalog.categoryMap.get(cat) : undefined
  const products = sortProducts(category ? productsIn(catalog, category.id) : catalog.products, 'best')
  const chips = [
    { label: t('theme.lb.all'), to: railPath(store), active: !category },
    ...popularCategories(catalog).map((c) => ({
      label: c.name,
      to: `${railPath(store)}&cat=${c.id}`,
      active: c.id === category?.id,
    })),
  ]
  return (
    <div className="pt-8 md:pt-12">
      <div className="px-4 md:px-8 mx-auto max-w-[1440px]">
        <h1 className="lb-display text-[clamp(3rem,2rem+4vw,6rem)]">{t('theme.lb.rail')}</h1>
        <p className="mt-3 max-w-xl text-sm text-[color:var(--sf-muted)]">{t('theme.lb.railIntro')}</p>
        <nav aria-label={t('theme.lb.filterRail')} className="mt-6 gap-x-5 text-sm no-scrollbar flex overflow-x-auto">
          {chips.map((c) => (
            <Link
              key={c.to}
              to={c.to}
              aria-current={c.active ? 'page' : undefined}
              className={cn(
                'min-h-11 inline-flex shrink-0 items-center border-b whitespace-nowrap',
                c.active ? 'font-semibold border-[color:var(--sf-text)]' : 'border-transparent text-[color:var(--sf-muted)]',
              )}
            >
              {c.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="mt-8">
        <Rail
          key={category?.id ?? 'all'}
          products={products}
          meta={<RailMeta products={products} label={category?.name} />}
          watermark={t('theme.lb.rail')}
        />
      </div>
    </div>
  )
}

export function Home({ data }: { data: HomeData }) {
  const { catalog, tenant, store } = useShop()
  const [params] = useSearchParams()
  const look = useTemplateLook()
  const looks = useMemo(
    () => buildLooks(catalog, data.sections, tenantPhotos(tenant.id)?.posts),
    [catalog, data.sections, tenant.id],
  )
  const railProducts = useMemo(() => sortProducts(catalog.products, 'best'), [catalog.products])
  if (params.get('view') === RAIL_VIEW) return <RailPage />
  // Looks stand in for the hero.
  const sections = data.sections.filter((s) => s.kind !== 'hero')
  return (
    <div data-template={data.template?.id ?? 'default'}>
      <h1 className="sr-only">{t('theme.lb.homeTitle', { store: tenant.name })}</h1>
      <EditableSection id={data.hero?.id ?? 'hero'}>
        {looks.length ? (
          <LookHero looks={looks} />
        ) : (
          <p className="px-4 py-16 md:px-8 mx-auto max-w-[1440px] text-[color:var(--sf-muted)]">{t('theme.lb.noLooks')}</p>
        )}
      </EditableSection>
      {railProducts.length > 0 && (
        <section aria-labelledby="lb-rail-h" className="pt-10 border-t border-[color:var(--sf-line)]">
          <div className="px-4 md:px-8 mx-auto flex max-w-[1440px] flex-wrap items-end justify-between gap-3">
            <h2 id="lb-rail-h" className="lb-display text-4xl md:text-5xl">
              {t('theme.lb.rail')}
            </h2>
            <Link
              to={railPath(store)}
              className="min-h-11 gap-1 text-sm inline-flex items-center underline underline-offset-4 hover:no-underline"
            >
              {t('theme.lb.openRail')}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-4">
            <Rail products={railProducts} meta={<RailMeta products={railProducts} />} />
          </div>
        </section>
      )}
      <div className={cn('mt-16 px-4 md:px-8 mx-auto max-w-[1440px]', SPACING[look.spacing])}>
        {!sections.some((s) => s.kind === 'category') && <CategoryIndex />}
        <Sections sections={sections} />
        {data.recommended.length > 0 && (
          <section aria-labelledby="lb-rec-h">
            <Heading id="lb-rec-h" title={data.recommendedTitle} />
            <ProductGrid products={data.recommended} rail />
          </section>
        )}
      </div>
    </div>
  )
}
