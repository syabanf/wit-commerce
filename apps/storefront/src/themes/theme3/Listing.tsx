import { cn } from '@rc/ui'
import { Search } from 'lucide-react'
import { type FormEvent, useId, useState } from 'react'
import { Link } from 'react-router'
import { FilterControls, FilterSheetButton, LoadMore, SortSelect } from '../../components/filters'
import { SuggestInput } from '../../components/SearchSuggest'
import { useSearchSubmit } from '../../components/shell'
import { listingCount } from '../../features/listing'
import { t, tp } from '../../i18n'
import type { ListingViewProps } from '../types'
import { ProductGrid } from './ProductCard'

function SearchForm({ query }: { query: string }) {
  const [q, setQ] = useState(query)
  const submit = useSearchSubmit()
  const id = useId()
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    submit(q)
  }
  return (
    <form
      role="search"
      onSubmit={onSubmit}
      className="mb-8 gap-3 pb-2 relative flex max-w-2xl items-center border-b border-[color:var(--sf-text)]"
    >
      <label htmlFor={id} className="sr-only">
        {t('theme.searchProducts')}
      </label>
      <SuggestInput
        id={id}
        value={q}
        onChange={setQ}
        placeholder={t('theme.searchProducts')}
        className="lb-display h-12 min-w-0 text-2xl flex-1 bg-transparent outline-none placeholder:text-[color:var(--sf-muted)]"
      />
      <button
        type="submit"
        aria-label={t('theme.search')}
        className="size-11 inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--sf-primary)] text-[color:var(--sf-on-primary)]"
      >
        <Search className="size-4" aria-hidden="true" />
      </button>
    </form>
  )
}

/** Theme 3 listing: a large serif title, chips as underlined text, filters in a quiet column. */
export function Listing({ title, description, crumbs, chips, listing, query, empty }: ListingViewProps) {
  const hasFilters = listing.facets.length > 0
  return (
    <div>
      {query !== undefined && <SearchForm key={query} query={query} />}
      {crumbs.length > 0 && (
        <nav aria-label={t('theme.breadcrumb')}>
          <ol className="gap-2 text-xs flex flex-wrap text-[color:var(--sf-muted)]">
            {crumbs.map((c) => (
              <li key={c.to} className="after:ml-2 after:content-['/'] last:after:content-none">
                <Link to={c.to} className="min-h-11 inline-flex items-center hover:underline">
                  {c.label}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <h1 className="lb-display text-[clamp(2.75rem,2rem+3vw,5rem)] break-words">{title}</h1>
      {description && <p className="mt-3 max-w-2xl text-sm text-[color:var(--sf-muted)]">{description}</p>}
      {chips.length > 1 && (
        <nav
          aria-label={t('theme.narrowDown')}
          className="mt-6 gap-x-5 text-sm no-scrollbar flex overflow-x-auto border-b border-[color:var(--sf-line)] whitespace-nowrap"
        >
          {chips.map((c) => (
            <Link
              key={c.to}
              to={c.to}
              aria-current={c.active ? 'page' : undefined}
              className={cn(
                '-mb-px min-h-11 inline-flex shrink-0 items-center border-b',
                c.active
                  ? 'font-semibold border-[color:var(--sf-text)]'
                  : 'border-transparent text-[color:var(--sf-muted)] hover:text-[color:var(--sf-text)]',
              )}
            >
              {c.label}
              {c.count !== undefined && <sup className="ml-0.5 text-[10px]">{c.count}</sup>}
            </Link>
          ))}
        </nav>
      )}
      <div className={cn('mt-8 gap-10 grid grid-cols-1', hasFilters && 'lg:grid-cols-[220px_minmax(0,1fr)]')}>
        {hasFilters && (
          <aside aria-label={t('theme.filters')} className="lg:block hidden self-start">
            <h2 className="lb-display mb-4 text-2xl">{t('theme.filter')}</h2>
            <FilterControls listing={listing} />
          </aside>
        )}
        <div className="min-w-0">
          <div className="mb-6 gap-3 flex flex-wrap items-center justify-between">
            <FilterSheetButton listing={listing} className="lg:hidden" label={t('theme.filter')} />
            <p className="text-xs text-[color:var(--sf-muted)]" aria-live="polite">
              {tp('theme.itemsFound', listingCount(listing))}
            </p>
            <SortSelect listing={listing} className="ml-auto" />
          </div>
          {listing.results.length ? (
            <>
              <ProductGrid products={listing.results} className={hasFilters ? 'lg:grid-cols-3 xl:grid-cols-4' : undefined} />
              <LoadMore listing={listing} />
            </>
          ) : (
            empty
          )}
        </div>
      </div>
    </div>
  )
}
