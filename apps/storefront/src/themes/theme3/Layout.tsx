import { fmtIdr, loadFonts } from '@rc/fixtures'
import { cn } from '@rc/ui'
import { Menu, Search, ShoppingBag } from 'lucide-react'
import { type FormEvent, type ReactNode, useEffect, useId, useState } from 'react'
import { Link, useLocation, useMatch, useSearchParams } from 'react-router'
import { BrandLogo } from '../../components/BrandLogo'
import { MenuLink } from '../../components/MenuLink'
import { CurrencySwitcher } from '../../components/Money'
import { SuggestInput } from '../../components/SearchSuggest'
import { SellerIdentity } from '../../components/SellerIdentity'
import { AccountGlyph, CategoryMenu, GreetingBar, ReferralBanner, useSearchSubmit } from '../../components/shell'
import { t, tp } from '../../i18n'
import { LanguageSwitch } from '../../i18n/LanguageSwitch'
import { popularCategories } from '../../lib/catalog'
import { type MenuItem, useStoreMenu } from '../../lib/menus'
import { paths } from '../../lib/paths'
import { returnsPolicy } from '../../lib/policy'
import { useShop } from '../../state/shop'

/** The Rail lives on the home route, so it needs no route of its own. */
export const railPath = (store: string) => `${paths.home(store)}?view=rail`
export const RAIL_VIEW = 'rail'

/** Looks, The Rail, then the store's own header links, or its top categories and Help when it has none. */
function useNavLinks(): (MenuItem & { active: boolean })[] {
  const { catalog, store } = useShop()
  const menu = useStoreMenu('header')
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const isHome = !!useMatch('/:store') || pathname === '/'
  const rail = isHome && params.get('view') === RAIL_VIEW
  const own: MenuItem[] = menu.length
    ? menu
    : [
        ...popularCategories(catalog)
          .slice(0, 3)
          .map((c) => ({ label: c.name, to: paths.category(store, c.id), external: false })),
        { label: t('theme.lb.help'), to: paths.help(store), external: false },
      ]
  return [
    { label: t('theme.lb.looks'), to: paths.home(store), external: false, active: isHome && !rail },
    { label: t('theme.lb.rail'), to: railPath(store), external: false, active: rail },
    ...own.map((l) => ({ ...l, active: !l.external && pathname === l.to })),
  ]
}

function SearchPill({ className }: { className?: string }) {
  const [q, setQ] = useState('')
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
      className={cn(
        'h-10 gap-2 px-3.5 relative flex items-center rounded-full bg-[var(--sf-soft)] focus-within:ring-1 focus-within:ring-[color:var(--sf-text)]',
        className,
      )}
    >
      <Search className="size-4 shrink-0 text-[color:var(--sf-muted)]" aria-hidden="true" />
      <label htmlFor={id} className="sr-only">
        {t('shell.search.products')}
      </label>
      <SuggestInput
        id={id}
        value={q}
        onChange={setQ}
        placeholder={t('theme.lb.search')}
        className="h-10 min-w-0 text-sm flex-1 bg-transparent outline-none placeholder:text-[color:var(--sf-muted)]"
      />
    </form>
  )
}

const navLink = (active: boolean) =>
  cn(
    'min-h-11 inline-flex items-center border-b border-transparent whitespace-nowrap hover:border-[color:var(--sf-text)]',
    active && 'border-[color:var(--sf-text)] font-semibold',
  )

function Header({ onMenu, menuOpen }: { onMenu: () => void; menuOpen: boolean }) {
  const { tenant, store, cart, customer } = useShop()
  const links = useNavLinks()
  const icon =
    'size-11 relative inline-flex shrink-0 items-center justify-center rounded-full hover:bg-[var(--sf-soft)]'
  return (
    <header className="top-0 sticky z-40 border-b border-[color:var(--sf-line)] bg-[var(--sf-bg)]">
      <div className="h-16 gap-4 px-2 md:px-8 lg:gap-8 mx-auto flex max-w-[1440px] items-center">
        <button
          type="button"
          onClick={onMenu}
          aria-expanded={menuOpen}
          aria-label={t('shell.nav.openMenu')}
          className={cn(icon, 'md:hidden')}
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <Link to={paths.home(store)} className="min-h-11 min-w-0 flex shrink items-center">
          <BrandLogo tenant={tenant} />
        </Link>
        <nav aria-label={t('shell.nav.main')} className="min-w-0 md:flex hidden items-center">
          <ul className="gap-5 text-sm flex items-center">
            {links.map((l, i) => (
              <li key={`${i}-${l.label}`} className={cn(i >= 3 && 'lg:block hidden', i >= 5 && 'xl:block')}>
                {l.external ? (
                  <MenuLink item={l} className={navLink(false)} />
                ) : (
                  <Link to={l.to} aria-current={l.active ? 'page' : undefined} className={navLink(l.active)}>
                    {l.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto gap-1 flex shrink-0 items-center">
          <SearchPill className="lg:flex mr-2 w-64 hidden" />
          <Link to={paths.search(store)} aria-label={t('shell.search.store')} className={cn(icon, 'lg:hidden')}>
            <Search className="size-5" aria-hidden="true" />
          </Link>
          <CurrencySwitcher className="md:inline-flex hidden" />
          <Link
            to={paths.account(store)}
            aria-label={customer ? t('shell.nav.account') : t('shell.nav.signIn')}
            className={icon}
          >
            <AccountGlyph />
          </Link>
          <Link
            to={paths.cart(store)}
            aria-label={`${t('shell.nav.cart')}, ${tp('shell.items', cart.count)}`}
            className={icon}
          >
            <ShoppingBag className="size-5" aria-hidden="true" />
            {!!cart.count && (
              <span
                aria-hidden="true"
                className="top-1 right-0.5 h-4 min-w-4 px-1 font-bold absolute flex items-center justify-center rounded-full bg-[var(--sf-primary)] text-[10px] text-[color:var(--sf-on-primary)]"
              >
                {cart.count}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  )
}

function Footer() {
  const { tenant, catalog, store } = useShop()
  const menu = useStoreMenu('footer')
  const links: MenuItem[] = menu.length
    ? menu
    : popularCategories(catalog).map((c) => ({ label: c.name, to: paths.category(store, c.id), external: false }))
  const help: MenuItem[] = [
    { label: t('theme.lb.help'), to: paths.help(store), external: false },
    { label: t('shell.nav.account'), to: paths.account(store), external: false },
    { label: t('shell.nav.cart'), to: paths.cart(store), external: false },
  ]
  const column = 'space-y-1 text-sm'
  const link = 'min-h-11 md:min-h-8 inline-flex items-center hover:underline underline-offset-4'
  return (
    <footer id="help" className="mt-16 border-t border-[color:var(--sf-line)]">
      <div className="gap-10 px-4 py-12 md:grid-cols-[1.4fr_1fr_1fr] md:px-8 mx-auto grid max-w-[1440px] grid-cols-1">
        <div>
          <p className="lb-display text-3xl">{tenant.name}</p>
          <p className="mt-2 max-w-sm text-sm text-[color:var(--sf-muted)]">{tenant.brand.tagline}</p>
          <ul className="mt-6 space-y-1 text-xs text-[color:var(--sf-muted)]">
            <li>
              {t('shell.footer.freeShipping')} <span className="whitespace-nowrap">{fmtIdr(tenant.loyalty.freeShippingMin)}</span>.
            </li>
            <li>{returnsPolicy(tenant).sentence}</li>
            <li>
              {t('shell.footer.payWith')}{' '}
              {catalog.paymentTypes
                .filter((p) => p.enabled)
                .map((p) => p.name)
                .join(', ')}
              .
            </li>
          </ul>
        </div>
        <nav aria-label={t('shell.footer.storeLinks')}>
          <ul className={column}>
            {links.map((l, i) => (
              <li key={`${i}-${l.label}`}>
                <MenuLink item={l} className={link} />
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t('theme.lb.help')}>
          <ul className={column}>
            {help.map((l) => (
              <li key={l.to}>
                <MenuLink item={l} className={link} />
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <SellerIdentity className="px-4 pb-6 md:px-8 mx-auto max-w-[1440px]" />
      <div className="gap-x-6 gap-y-2 px-4 py-5 text-xs md:px-8 mx-auto flex max-w-[1440px] flex-wrap items-center justify-between border-t border-[color:var(--sf-line)] text-[color:var(--sf-muted)]">
        <p>
          © {tenant.name.replace(/\.$/, '')}. {t('shell.footer.prices')}
        </p>
        <LanguageSwitch />
      </div>
    </footer>
  )
}

/** Theme 3 · Lookbook shell: a thin white header with a text nav and a pill search, a quiet footer. */
export function Layout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const links = useNavLinks()
  const isHome = !!useMatch('/:store')
  // The serif display face; DM Sans comes with index.html.
  useEffect(() => {
    loadFonts(['Cormorant Garamond'], 'rc-lookbook-serif')
  }, [])
  return (
    <>
      <a
        href="#main"
        className="px-4 py-2 focus:top-2 focus:left-2 sr-only z-50 bg-[var(--sf-text)] text-[color:var(--sf-bg)] focus:not-sr-only focus:fixed"
      >
        {t('shell.skip')}
      </a>
      {isHome && <GreetingBar className="bg-[var(--sf-soft)]" />}
      <ReferralBanner className="border-b border-[color:var(--sf-line)]" />
      <Header onMenu={() => setMenuOpen(true)} menuOpen={menuOpen} />
      <main id="main" className={cn(!isHome && 'px-4 pt-8 pb-6 md:px-8 md:pt-12 mx-auto w-full max-w-[1440px]')}>
        {children}
      </main>
      <Footer />
      <CategoryMenu open={menuOpen} onOpenChange={setMenuOpen} extra={links} />
    </>
  )
}
