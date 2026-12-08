import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Rail,
  RailAction,
  RailCollapse,
  RailItem,
  RailWorkspace,
  cn,
} from '@rc/ui'
import { BriefcaseBusiness, Building2, Check, ChevronDown, IdCard, LogOut, Plus, Search } from 'lucide-react'
import { Fragment } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/auth'
import { storeAddress } from '../lib/storefront'
import { AreaTabs } from './AreaTabs'
import { CreateMenu } from './CreateMenu'
import { RedCommerceLogo, RedCommerceMark } from './Logo'
import {
  AREA_HOME,
  AREA_LABEL,
  type NavArea,
  areaNav,
  areaOfPath,
  areasFor,
  leafFor,
  sectionFor,
} from './nav'
import { useNavCounts } from './useNavCounts'

export function SideRail({
  expanded,
  canExpand,
  onToggle,
  onSearch,
  showCodes,
}: {
  expanded: boolean
  canExpand: boolean
  onToggle: () => void
  onSearch: () => void
  showCodes: boolean
}) {
  const { pathname } = useLocation()
  const counts = useNavCounts()
  const navigate = useNavigate()
  const role = useAuth().user?.role
  // A role with no back-office menu gets no tabs: the employee list shows directly.
  const tabs = areasFor(role).length > 1
  const area: NavArea = tabs ? areaOfPath(pathname) : 'employee'
  const other: NavArea = area === 'employee' ? 'backoffice' : 'employee'
  const nav = areaNav(role, area)
  const current = sectionFor(pathname)
  const leaf = leafFor(pathname)
  // The shown menu follows the page, so choosing the other area opens its home. Focus stays on the tab.
  const switchArea = (next: NavArea) =>
    next !== area && navigate(AREA_HOME[next], { state: { keepFocus: true } })

  return (
    <Rail
      expanded={expanded}
      header={
        <div className={cn('gap-3 flex flex-col', expanded ? 'w-full' : 'items-center')}>
          <Link
            to={AREA_HOME[area]}
            className={cn('gap-3 rounded-2xl flex items-center', expanded && 'px-1 w-full')}
            aria-label="Home"
          >
            {expanded ? (
              <span className="min-w-0 py-1">
                <RedCommerceLogo onDark className="h-5" />
                <span className="mt-1.5 block text-[0.6875rem] text-on-ink-muted">
                  Brand · Commerce · CRM
                </span>
              </span>
            ) : (
              <span className="size-11 rounded-2xl bg-white/5 flex shrink-0 items-center justify-center">
                <RedCommerceMark className="h-4" />
              </span>
            )}
          </Link>
          {tabs &&
            (expanded ? (
              <div className="gap-2 flex items-center">
                <AreaTabs value={area} onChange={switchArea} />
                <button
                  type="button"
                  onClick={onSearch}
                  aria-label="Quick search"
                  className="size-9 bg-white/10 hover:bg-white/20 hover:text-white [&_svg]:size-4 flex shrink-0 items-center justify-center rounded-full text-on-ink-muted transition-colors focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-none"
                >
                  <Search aria-hidden="true" />
                </button>
              </div>
            ) : (
              <RailItem
                expanded={false}
                icon={area === 'employee' ? <BriefcaseBusiness /> : <IdCard />}
                label={`Switch to ${AREA_LABEL[other]}`}
                onClick={() => switchArea(other)}
              />
            ))}
        </div>
      }
      action={
        <CreateMenu
          side="right"
          align="start"
          trigger={
            <RailAction label="Create" expanded={expanded}>
              <Plus />
            </RailAction>
          }
        />
      }
      workspace={<WorkspaceMenu expanded={expanded} />}
      footer={canExpand ? <RailCollapse expanded={expanded} onToggle={onToggle} /> : undefined}
    >
      {nav.map((section, index) => {
        const Icon = section.icon
        const firstInGroup = !!section.group && nav[index - 1]?.group !== section.group
        const isCurrent = section.id === current.id
        const open = expanded && isCurrent && !!section.items
        const badge = section.badge
          ? counts[section.badge]
          : (section.items?.reduce((sum, item) => sum + (item.badge ? counts[item.badge] : 0), 0) ?? 0)
        return (
          <Fragment key={section.id}>
            {firstInGroup &&
              (expanded ? (
                <p className="px-3 pb-1 pt-3 font-semibold tracking-wider text-[0.6562rem] text-on-ink-muted uppercase">
                  {section.group}
                </p>
              ) : (
                <span aria-hidden className="my-1.5 w-6 bg-white/10 mx-auto h-px shrink-0" />
              ))}
            <RailItem
              asChild
              expanded={expanded}
              active={isCurrent && !open}
              icon={<Icon />}
              label={section.label}
              badge={open ? 0 : badge}
              className={open ? 'text-white' : undefined}
              trailing={
                expanded && section.items ? (
                  <ChevronDown className={cn('!size-4 transition-transform', open && 'rotate-180')} />
                ) : showCodes ? (
                  <RailCode code={section.code} />
                ) : undefined
              }
            >
              <NavLink to={section.to} end={section.to === '/' || section.to === AREA_HOME.employee} />
            </RailItem>
            {open &&
              section.items!.map((item) => (
                <RailItem
                  key={item.to}
                  asChild
                  sub
                  expanded
                  active={leaf?.to === item.to}
                  label={item.label}
                  badge={item.badge ? counts[item.badge] : 0}
                  trailing={showCodes ? <RailCode code={item.code} /> : undefined}
                >
                  <NavLink to={item.to} end={item.to === '/integrations'} />
                </RailItem>
              ))}
          </Fragment>
        )
      })}
    </Rail>
  )
}

const RailCode = ({ code }: { code?: string }) => <span className="font-mono text-[0.625rem]">{code}</span>

function WorkspaceMenu({ expanded }: { expanded: boolean }) {
  const { tenant, tenants, switchTenant, signOut } = useAuth()
  const navigate = useNavigate()
  if (!tenant) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <RailWorkspace
          icon={<Building2 />}
          kicker="Brand"
          name={tenant.name}
          expanded={expanded}
          aria-label={`Brand: ${tenant.name}`}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={expanded ? 'top' : 'right'}
        align={expanded ? 'start' : 'end'}
        className="w-64"
      >
        <DropdownMenuLabel>Switch brand</DropdownMenuLabel>
        {tenants.map((t) => (
          <DropdownMenuItem key={t.id} onSelect={() => switchTenant(t.id)}>
            <Building2 />
            <span className="flex-1">
              {t.name}
              <span className="text-xs block text-muted">{storeAddress(t)}</span>
            </span>
            {t.id === tenant.id && <Check className="text-accent" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            signOut()
            navigate('/login')
          }}
        >
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
