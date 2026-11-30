import { addedTax, fmtIdr, nowMs, orderPlaceBlocker } from '@rc/fixtures'
import type { Courier, LoyaltyTier, PaymentMethod, PaymentType } from '@rc/types'
import { cn } from '@rc/ui'
import {
  ArrowLeft,
  Banknote,
  CalendarClock,
  Check,
  ChevronDown,
  CreditCard,
  Landmark,
  type LucideIcon,
  QrCode,
  ShoppingBag,
  Wallet,
} from 'lucide-react'
import { type FormEvent, type ReactNode, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { SummaryRows, VoucherForm } from '../components/cartParts'
import { ChoiceCard, FormAlert, RequiredNote, useErrorFocus } from '../components/form'
import { TermsConsent, termsRequired } from '../components/TermsConsent'
import { ProductImage } from '../components/product'
import { Button, ButtonLink, EmptyState, Field, describedBy, inputClass } from '../components/ui'
import { ApiError } from '@rc/api'
import { HTTP } from '../lib/api'
import { type CartTotals, cartTotals } from '../lib/cart'
import {
  demoPaymentNote,
  CITIES,
  couriersFor,
  defaultCourierFor,
  EMAIL_PATTERN,
  buildOrder,
  cartTax,
  courierFee,
  withTerms,
} from '../lib/checkout'
import { citiesByProvince, formatPhone, paymentChoices, phoneOk, postalCodeOk } from '../lib/fields'
import { paths } from '../lib/paths'
import { parseStored, readRaw, writeStored } from '../lib/storage'
import { useTitle } from '../lib/useTitle'
import { useShop } from '../state/shop'
import { useStore } from '../state/store'
import { PayInRupiahNote } from '../components/Money'
import { RupiahOnlyArea } from '../state/currency'
import { problemText, refusalText } from '../i18n/refusals'
import { MARKETING_CONSENT_VERSION } from '@rc/types'
import { type MessageKey, t, tp, tx } from '../i18n'
import { codeErrorText, describePromotion } from '../i18n/format'
import { useCartView } from './cartView'

const STEP_KEYS: MessageKey[] = [
  'checkout.step.contact',
  'checkout.step.delivery',
  'checkout.step.payment',
  'checkout.step.review',
]
const REVIEW = STEP_KEYS.length - 1
const stepName = (i: number) => t(STEP_KEYS[i]!)
/** The primary button of each step before the review names where it leads. */
const NEXT_KEYS: MessageKey[] = ['checkout.next.delivery', 'checkout.next.payment', 'checkout.next.review']

const TIER_KEY: Record<LoyaltyTier, MessageKey> = {
  member: 'checkout.tier.member',
  silver: 'checkout.tier.silver',
  gold: 'checkout.tier.gold',
  platinum: 'checkout.tier.platinum',
}

const METHOD_ICON: Record<PaymentMethod, LucideIcon> = {
  qris: QrCode,
  va: Landmark,
  bank_transfer: Landmark,
  ewallet: Wallet,
  credit_card: CreditCard,
  paylater: CalendarClock,
  cod: Banknote,
}

type Errors = Partial<
  Record<'name' | 'email' | 'phone' | 'lookup' | 'city' | 'address' | 'postal' | 'payment', string>
>
const hasErrors = (e: Errors) => Object.values(e).some(Boolean)

/** Why the last press of the pay button did not place the order. */
type Problem =
  | { kind: 'price'; was: number }
  | { kind: 'payment'; method: string }
  | { kind: 'terms' }
  | { kind: 'refusal'; text: () => string; toCart?: boolean }

/** The delivery address a signed-in shopper chose to keep on this device. */
interface SavedAddress {
  city: string
  street: string
  postal: string
  notes: string
}
const addressKey = (tenantId: string, customerId: string) => `rc.storefront.address.${tenantId}.${customerId}`
const readSavedAddress = (key: string | null) =>
  key ? parseStored<SavedAddress | null>(readRaw('local', key), null) : null

/**
 * Where the shopper is: every step with a number, finished ones with a check. Any step reached so far
 * is a button. Phones stack the number over a short label so all four fit at 375px.
 */
function Stepper({ step, reached, onGo }: { step: number; reached: number; onGo: (i: number) => void }) {
  return (
    <nav aria-label={t('checkout.steps')} className="md:w-auto w-full">
      <p className="sr-only" aria-live="polite">
        {t('checkout.stepOf', { n: step + 1, total: STEP_KEYS.length, name: stepName(step) })}
      </p>
      <ol className="gap-1 md:gap-2 flex items-center">
        {STEP_KEYS.map((key, i) => {
          const current = i === step
          const done = i < reached && !current
          const content = (
            <>
              <span
                className={cn(
                  'size-7 text-xs font-bold flex shrink-0 items-center justify-center rounded-full',
                  current &&
                    'bg-[var(--sf-text)] text-[color:var(--sf-bg)] ring-4 ring-[color:var(--sf-line)]',
                  done && 'bg-[var(--sf-text)] text-[color:var(--sf-bg)]',
                  !current && !done && 'border border-[color:var(--sf-line)] text-[color:var(--sf-muted)]',
                )}
              >
                {done ? <Check className="size-4" aria-hidden="true" /> : i + 1}
              </span>
              <span
                className={cn(
                  'text-xs md:text-sm font-semibold whitespace-nowrap',
                  !current && !done && 'text-[color:var(--sf-muted)]',
                )}
              >
                {t(key)}
                {done && <span className="sr-only">{t('checkout.stepDone')}</span>}
              </span>
            </>
          )
          const box = 'min-h-11 w-full gap-1 md:gap-2 md:w-auto flex flex-col items-center md:flex-row'
          return (
            <li
              key={key}
              className="min-w-0 md:flex-none gap-2 flex flex-1 items-center"
              aria-current={current ? 'step' : undefined}
            >
              {i > 0 && <span aria-hidden="true" className="w-6 md:block hidden h-px bg-[var(--sf-line)]" />}
              {!current && i <= reached ? (
                <button
                  type="button"
                  onClick={() => onGo(i)}
                  className={cn(box, 'py-1 md:pr-2 rounded-[var(--sf-tile-radius)] hover:underline')}
                >
                  {content}
                </button>
              ) : (
                <span className={cn(box, 'py-1')}>{content}</span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** A deterministic fake QR pattern for the simulated QRIS payment. */
function FakeQr({ seed }: { seed: string }) {
  const n = 21
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0
  const cells: [number, number][] = []
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const finder = (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7)
      if (finder) {
        const fx = x < 7 ? x : x - (n - 7)
        const fy = y < 7 ? y : y - (n - 7)
        const ring = Math.max(Math.abs(fx - 3), Math.abs(fy - 3))
        if (ring !== 2) cells.push([x, y])
        continue
      }
      h = Math.imul(h ^ (x * 31 + y), 2654435761) >>> 0
      if (h % 3 === 0) cells.push([x, y])
    }
  return (
    <svg
      viewBox={`-1 -1 ${n + 2} ${n + 2}`}
      className="size-44 bg-white text-black"
      role="img"
      aria-label={t('checkout.qrisLabel')}
    >
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />
      ))}
    </svg>
  )
}

/** The cart lines with picture, options and line total. */
function LineItems({ totals }: { totals: CartTotals }) {
  return (
    <ul className="space-y-3">
      {totals.items.map((i) => (
        <li key={i.line.key} className="gap-3 flex">
          <ProductImage
            product={i.product}
            size="sm"
            className="size-14 shrink-0 rounded-[var(--sf-tile-radius)]"
          />
          <div className="min-w-0 text-sm flex-1">
            <p className="font-semibold truncate">{i.product.name}</p>
            <p className="text-xs text-[color:var(--sf-muted)]">
              {[i.variant.name !== 'Standard' ? i.variant.name : null, ...i.modifiers.map((m) => m.name)]
                .filter(Boolean)
                .join(' · ') || t('checkout.standard')}{' '}
              · {t('checkout.qty', { qty: i.line.qty })}
            </p>
          </div>
          <p className="text-sm font-semibold shrink-0 tabular-nums">{fmtIdr(i.total)}</p>
        </li>
      ))}
    </ul>
  )
}

export function CheckoutPage() {
  const { state } = useStore()
  const shop = useShop()
  const {
    catalog,
    cart,
    customer,
    customers,
    referral,
    store,
    tenant,
    send,
    signIn,
    paysOnline,
    reloadStore,
  } = shop
  const cartView = useCartView()
  const navigate = useNavigate()
  const uid = useId()
  const formId = `${uid}-form`
  useTitle(t('checkout.pageTitle', { store: tenant.name }))

  const [step, setStep] = useState(0)
  // The furthest step the shopper has unlocked; the stepper lets them jump to any step up to it.
  const [reached, setReached] = useState(0)
  const [tried, setTried] = useState<number[]>([])
  const previousStep = useRef(step)
  const stepHeading = useRef<HTMLHeadingElement>(null)
  const totalsRef = useRef<HTMLElement>(null)
  const [mode, setMode] = useState<'guest' | 'account'>(customer ? 'account' : 'guest')
  const [contact, setContact] = useState({ name: '', email: '', phone: '' })
  const [lookup, setLookup] = useState(customer?.email ?? '')
  const [lookupError, setLookupError] = useState<string | null>(null)
  const [accountId, setAccountId] = useState<string | null>(customer?.id ?? null)
  const account = customers.find((c) => c.id === accountId) ?? null
  const savedKey = mode === 'account' && account ? addressKey(tenant.id, account.id) : null
  const [city, setCity] = useState<string>(
    customer && (CITIES as readonly string[]).includes(customer.city) ? customer.city : '',
  )
  const [address, setAddress] = useState('')
  const [postal, setPostal] = useState('')
  const [notes, setNotes] = useState('')
  const [saveAddress, setSaveAddress] = useState(false)
  const [usedSaved, setUsedSaved] = useState(false)
  const availableCouriers = couriersFor(tenant)
  const firstCourier = defaultCourierFor(tenant)
  const [courierId, setCourierId] = useState<Courier>(firstCourier.id)
  const [paymentId, setPaymentId] = useState<string | null>(null)
  const [problem, setProblem] = useState<Problem | null>(null)
  const [agreed, setAgreed] = useState(false)
  const [termsError, setTermsError] = useState(false)
  const [placing, setPlacing] = useState(false)
  // Marketing consent is optional and starts unticked (UU PDP Pasal 20 to 24).
  const [offers, setOffers] = useState(false)
  const [summaryOpen, setSummaryOpen] = useState(false)

  useLayoutEffect(() => {
    if (previousStep.current === step) return
    previousStep.current = step
    window.scrollTo(0, 0)
    stepHeading.current?.focus({ preventScroll: true })
  }, [step])
  // Declared after the step effect, so a refused step focuses its first error rather than the heading.
  const [formRef, focusFirstError] = useErrorFocus<HTMLDivElement>()

  const totals = useMemo(
    () => cartTotals(catalog, cart.cart, referral?.id ?? null, nowMs(), paymentId),
    [catalog, cart.cart, referral, paymentId],
  )
  const courier = availableCouriers.find((c) => c.id === courierId) ?? firstCourier
  const shipping = courierFee(courier, totals.freeShipping)
  const tax = useMemo(() => cartTax(tenant, totals), [tenant, totals])
  const total = Math.max(0, totals.subtotal - totals.discount + addedTax(tax) + shipping)
  const choices = paymentChoices(catalog.paymentTypes, shop.totals.subtotal - shop.totals.discount + shipping)
  const payment: PaymentType | null = choices.find((c) => !c.block && c.type.id === paymentId)?.type ?? null
  const pickup = catalog.warehouses[0]
  const demo = useMemo(() => {
    const pick = (fn: (c: (typeof customers)[number]) => boolean) => customers.find(fn)
    return [
      pick((c) => c.stage === 'vip'),
      pick((c) => c.tier === 'gold' && c.stage !== 'vip'),
      pick((c) => c.stage === 'repeat_buyer'),
    ].filter((c): c is NonNullable<typeof c> => !!c)
  }, [customers])

  if (!totals.items.length)
    return (
      <div className="max-w-xl space-y-6 md:pt-12 mx-auto">
        <h1 className="sf-display text-3xl font-bold">{t('checkout.title')}</h1>
        <EmptyState
          icon={<ShoppingBag aria-hidden="true" />}
          title={t('checkout.cart.empty')}
          text={t('checkout.emptyText')}
          action={<ButtonLink to={paths.home(store)}>{t('checkout.cart.startShopping')}</ButtonLink>}
        />
      </div>
    )

  const findAccount = (email: string) => {
    const match = customers.find((c) => c.email.toLowerCase() === email.trim().toLowerCase())
    setAccountId(match?.id ?? null)
    setLookupError(match ? null : t('checkout.error.noAccount'))
    if (match && (CITIES as readonly string[]).includes(match.city) && !city) setCity(match.city)
  }

  const validate = (s: number): Errors => {
    const e: Errors = {}
    if (s === 0) {
      if (mode === 'account') {
        if (!account) e.lookup = t('checkout.error.findAccount')
      } else {
        if (!contact.name.trim()) e.name = t('checkout.error.name')
        if (!EMAIL_PATTERN.test(contact.email.trim())) e.email = t('checkout.error.email')
        if (!phoneOk(contact.phone)) e.phone = t('checkout.error.phone')
      }
    }
    if (s === 1) {
      if (!city) e.city = t('checkout.error.city')
      if (courier.id !== 'pickup') {
        if (address.trim().length < 8) e.address = t('checkout.error.address')
        if (!postalCodeOk(postal)) e.postal = t('checkout.error.postal')
      }
    }
    if (s === 2) {
      if (!payment) e.payment = t('checkout.error.payment')
    }
    return e
  }
  // Errors show once the shopper has pressed the step's button, then follow each change.
  const errors: Errors = {
    ...(tried.includes(step) ? validate(step) : {}),
    ...(lookupError && { lookup: lookupError }),
  }

  /** A signed-in shopper's saved address fills an empty delivery step. */
  const fillSavedAddress = () => {
    const saved = readSavedAddress(savedKey)
    if (!saved || address.trim()) return
    if ((CITIES as readonly string[]).includes(saved.city)) setCity(saved.city)
    setAddress(saved.street)
    setPostal(saved.postal)
    setNotes(saved.notes)
    setSaveAddress(true)
    setUsedSaved(true)
  }

  /** Back to any step, or forward through steps that still pass their checks. */
  const goTo = (target: number) => {
    if (target <= step) {
      setStep(target)
      return
    }
    for (let s = step; s < target; s++) {
      if (hasErrors(validate(s))) {
        setTried((list) => [...new Set([...list, s])])
        setStep(s)
        focusFirstError()
        return
      }
    }
    if (step === 0) fillSavedAddress()
    setReached((r) => Math.max(r, target))
    setStep(target)
  }

  const next = (e: FormEvent) => {
    e.preventDefault()
    goTo(step + 1)
  }

  const place = () => {
    if (!payment || placing) return
    if (!agreed) {
      setTermsError(true)
      focusFirstError()
      return
    }
    setProblem(null)
    const contactInfo =
      mode === 'account' && account
        ? { name: account.name, email: account.email, phone: account.phone }
        : contact
    const existing =
      account ?? customers.find((c) => c.email.toLowerCase() === contact.email.trim().toLowerCase()) ?? null
    const { order, customer: created } = buildOrder({
      catalog,
      totals,
      stock: state.stock,
      modifierStock: state.modifierStock,
      orderCodes: state.orders.map((o) => o.code),
      customerCodes: state.customers.map((c) => c.code),
      customer: existing,
      contact: contactInfo,
      sellerId: referral?.id ?? null,
      city,
      courier,
      payment,
    })
    const blocker = orderPlaceBlocker(
      order,
      state.stock,
      state.modifierStock,
      state.modifiers,
      state.products,
    )
    if (blocker) {
      setProblem({ kind: 'refusal', text: () => refusalText(blocker), toCart: true })
      return
    }
    setPlacing(true)
    send({ type: 'orders/place', order: withTerms(order, tenant, catalog.paymentTypes), customer: created })
      .then(async (answer) => {
        if (savedKey)
          writeStored(
            'local',
            savedKey,
            saveAddress && courier.id !== 'pickup'
              ? ({
                  city,
                  street: address.trim(),
                  postal: postal.trim(),
                  notes: notes.trim(),
                } satisfies SavedAddress)
              : null,
          )
        await signIn(order.customerId)
        // Someone who already agreed is refused as unchanged, which changes nothing here.
        if (offers)
          await send({
            type: 'customers/setConsent',
            id: order.customerId,
            granted: true,
            source: 'checkout',
            textVersion: MARKETING_CONSENT_VERSION,
          }).catch(() => undefined)
        cart.clear()
        // The provider's page takes the payment and sends the shopper back to the order page.
        if (answer?.payment) window.location.assign(answer.payment.redirectUrl)
        else navigate(paths.order(store, order.id), { replace: true })
      })
      .catch((err: unknown) => {
        setPlacing(false)
        const code = err instanceof ApiError ? err.code : null
        // The store changed its terms (or the payment types they list) since this page loaded: read
        // them again and ask for a fresh agreement.
        if (code === 'TERMS_NOT_ACCEPTED') {
          reloadStore()
          setAgreed(false)
          setProblem({ kind: 'terms' })
          return
        }
        // The store's prices or offers moved since this page loaded: load them again so the summary
        // shows the total the server will charge, and say what it was.
        if (code === 'PRICE_CHANGED') {
          reloadStore()
          setProblem({ kind: 'price', was: total })
          return
        }
        // The payment type was switched off or no longer fits the total: keep everything else.
        if (code === 'PAYMENT_UNAVAILABLE') {
          reloadStore()
          setProblem({ kind: 'payment', method: payment.name })
          return
        }
        setProblem({ kind: 'refusal', text: () => problemText(err) })
      })
  }

  const field = (key: keyof typeof contact) => ({
    id: `${uid}-${key}`,
    value: contact[key],
    onChange: (e: { target: { value: string } }) => setContact((c) => ({ ...c, [key]: e.target.value })),
    className: inputClass,
    ...describedBy(`${uid}-${key}`, errors[key]),
  })
  const vaDigits = ((mode === 'account' ? account?.phone : contact.phone) ?? '')
    .replace(/\D/g, '')
    .slice(-10)
    .padStart(10, '0')
  const offersFor = (typeId: string) =>
    shop.totals.paymentOffers
      .filter((p) => p.paymentTypeIds.includes(typeId))
      .map((p) => describePromotion(p))
  const deliveryLine =
    courier.id === 'pickup'
      ? `${pickup?.name}, ${pickup?.city}`
      : [address.trim(), city, postal.trim()].filter(Boolean).join(', ')

  const summary = (
    <>
      <LineItems totals={totals} />
      <RupiahOnlyArea>
        <SummaryRows
          subtotal={totals.subtotal}
          discounts={totals.discounts}
          shipping={shipping}
          total={total}
          tax={tax}
        />
      </RupiahOnlyArea>
      <PayInRupiahNote />
      {totals.codeError && cart.cart.voucher && (
        <p className="text-sm text-danger">
          {cart.cart.voucher}: {codeErrorText(totals.codeError)}
        </p>
      )}
      <p className="text-sm text-[color:var(--sf-muted)]">
        {t('checkout.earnPoints', { points: Math.floor(total / 10_000) * tenant.loyalty.pointsPer10k })}
      </p>
    </>
  )

  const banner = problem && (
    <>
      {problem.kind === 'price' && (
        <FormAlert
          tone="warning"
          title={t('checkout.priceChanged.title')}
          action={
            <Button
              variant="dark"
              size="sm"
              onClick={() => {
                totalsRef.current?.scrollIntoView({ block: 'center' })
                totalsRef.current?.focus({ preventScroll: true })
              }}
            >
              {t('checkout.priceChanged.action')}
            </Button>
          }
        >
          {problem.was === total
            ? t('checkout.priceChanged')
            : t('checkout.priceChanged.diff', { was: fmtIdr(problem.was), now: fmtIdr(total) })}
        </FormAlert>
      )}
      {problem.kind === 'payment' && (
        <FormAlert
          tone="warning"
          title={t('checkout.paymentUnavailable.title')}
          action={
            <Button
              variant="dark"
              size="sm"
              onClick={() => {
                setProblem(null)
                setPaymentId(null)
                setStep(2)
              }}
            >
              {t('checkout.paymentUnavailable.action')}
            </Button>
          }
        >
          {t('checkout.paymentUnavailable.text', { method: problem.method })}
        </FormAlert>
      )}
      {problem.kind === 'terms' && <FormAlert tone="warning">{t('checkout.terms.changed')}</FormAlert>}
      {problem.kind === 'refusal' && (
        <FormAlert
          title={t('checkout.placeError.title')}
          action={
            problem.toCart && (
              <ButtonLink to={paths.cart(store)} variant="dark" size="sm">
                {t('checkout.backToCart')}
              </ButtonLink>
            )
          }
        >
          {problem.text()}
        </FormAlert>
      )}
    </>
  )

  const contactStep = (
    <>
      <fieldset className="gap-2 sm:grid-cols-2 grid grid-cols-1">
        <legend className="sr-only">{t('checkout.mode.legend')}</legend>
        <ChoiceCard
          name="mode"
          value="guest"
          checked={mode === 'guest'}
          onChange={() => setMode('guest')}
          title={t('checkout.mode.guest')}
          note={HTTP ? t('checkout.mode.guestNoteApi') : t('checkout.mode.guestNoteDemo')}
        />
        <ChoiceCard
          name="mode"
          value="account"
          checked={mode === 'account'}
          onChange={() => setMode('account')}
          title={t('checkout.mode.account')}
          note={HTTP ? t('checkout.mode.accountNoteApi') : t('checkout.mode.accountNoteDemo')}
        />
      </fieldset>
      {mode === 'guest' ? (
        <div className="space-y-4">
          <RequiredNote />
          <div className="gap-4 sm:grid-cols-2 grid grid-cols-1">
            <Field
              id={`${uid}-name`}
              label={t('checkout.field.name')}
              error={errors.name}
              required
              className="sm:col-span-2"
            >
              <input
                {...field('name')}
                required
                autoComplete="name"
                autoCapitalize="words"
                enterKeyHint="next"
                placeholder={t('checkout.field.namePlaceholder')}
              />
            </Field>
            <Field id={`${uid}-email`} label={t('checkout.field.email')} error={errors.email} required>
              <input
                {...field('email')}
                required
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                placeholder={t('checkout.field.emailPlaceholder')}
              />
            </Field>
            <Field
              id={`${uid}-phone`}
              label={t('checkout.field.phone')}
              error={errors.phone}
              hint={t('checkout.field.phoneHint')}
              required
            >
              <input
                {...field('phone')}
                {...describedBy(`${uid}-phone`, errors.phone, 'hint')}
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                enterKeyHint="done"
                placeholder="0812 3456 7890"
                onBlur={(e) => setContact((c) => ({ ...c, phone: formatPhone(e.target.value) }))}
              />
            </Field>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {HTTP && !account ? (
            <>
              <ButtonLink to={`${paths.account(store)}?next=${encodeURIComponent(paths.checkout(store))}`}>
                {t('checkout.signIn')}
              </ButtonLink>
              {errors.lookup && (
                <p role="alert" className="text-sm font-semibold text-danger">
                  {errors.lookup}
                </p>
              )}
            </>
          ) : (
            <>
              {!HTTP && (
                <Field
                  id={`${uid}-lookup`}
                  label={t('checkout.field.accountEmail')}
                  error={errors.lookup}
                  required
                >
                  <div className="gap-2 flex">
                    <input
                      id={`${uid}-lookup`}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      required
                      placeholder={t('checkout.field.emailPlaceholder')}
                      value={lookup}
                      onChange={(e) => setLookup(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key !== 'Enter') return
                        e.preventDefault()
                        findAccount(lookup)
                      }}
                      className={inputClass}
                      {...describedBy(`${uid}-lookup`, errors.lookup)}
                    />
                    <Button variant="dark" onClick={() => findAccount(lookup)}>
                      {t('checkout.find')}
                    </Button>
                  </div>
                </Field>
              )}
              {account ? (
                <p
                  role="status"
                  className="gap-3 p-4 text-sm flex items-center rounded-[var(--sf-tile-radius)] bg-[var(--sf-soft)]"
                >
                  <Check className="size-5 shrink-0 text-[color:var(--sf-primary-text)]" aria-hidden="true" />
                  <span>
                    {tx(
                      'checkout.checkingOutAs',
                      { name: <strong key="name">{account.name}</strong> },
                      { tier: t(TIER_KEY[account.tier]), points: account.points },
                    )}
                  </span>
                </p>
              ) : (
                demo.length > 0 && (
                  <div>
                    <p className="mb-2 text-sm text-[color:var(--sf-muted)]">{t('checkout.demoAccounts')}</p>
                    <ul className="gap-2 flex flex-wrap">
                      {demo.map((c) => (
                        <li key={c.id}>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setLookup(c.email)
                              findAccount(c.email)
                            }}
                          >
                            {c.name} · {t(TIER_KEY[c.tier])}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              )}
            </>
          )}
        </div>
      )}
    </>
  )

  const deliveryStep = (
    <>
      <RequiredNote />
      <Field id={`${uid}-city`} label={t('checkout.field.city')} error={errors.city} required>
        <select
          id={`${uid}-city`}
          value={city}
          required
          autoComplete="address-level2"
          onChange={(e) => {
            setCity(e.target.value)
            if (e.target.value !== 'Jakarta' && courierId === 'gojek') setCourierId(firstCourier.id)
          }}
          className={cn(inputClass, !city && 'text-[color:var(--sf-muted)]')}
          {...describedBy(`${uid}-city`, errors.city)}
        >
          <option value="">{t('checkout.chooseCity')}</option>
          {citiesByProvince(CITIES).map(([province, cities]) => (
            <optgroup key={province} label={province}>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </Field>
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">{t('checkout.courierLegend')}</legend>
        {availableCouriers.map((c) => {
          const fee = courierFee(c, totals.freeShipping)
          const blocked = !!c.jakartaOnly && city !== 'Jakarta'
          return (
            <ChoiceCard
              key={c.id}
              name="courier"
              value={c.id}
              checked={courierId === c.id}
              disabled={blocked}
              onChange={() => setCourierId(c.id)}
              title={c.label}
              note={
                blocked
                  ? t('checkout.jakartaOnly')
                  : c.id === 'pickup' && pickup
                    ? t('checkout.pickupAt', { eta: c.eta, place: `${pickup.name}, ${pickup.city}` })
                    : c.eta
              }
              aside={
                fee === 0 ? (
                  <>
                    {c.fee > 0 && (
                      <span className="mr-1 text-xs font-normal text-[color:var(--sf-muted)] line-through">
                        {fmtIdr(c.fee)}
                      </span>
                    )}
                    {t('checkout.free')}
                  </>
                ) : (
                  fmtIdr(fee)
                )
              }
            />
          )
        })}
      </fieldset>
      {courier.id === 'pickup' ? (
        pickup && (
          <p className="p-4 text-sm rounded-[var(--sf-tile-radius)] bg-[var(--sf-soft)]">
            {t('checkout.pickupNoAddress', { place: `${pickup.name}, ${pickup.city}` })}
          </p>
        )
      ) : (
        <fieldset className="gap-4 sm:grid-cols-[10rem_minmax(0,1fr)] grid grid-cols-1">
          <legend className="mb-3 text-sm font-semibold">{t('checkout.address.legend')}</legend>
          {usedSaved && (
            <p role="status" className="text-sm sm:col-span-2 text-[color:var(--sf-muted)]">
              {t('checkout.savedAddress')}
            </p>
          )}
          <Field
            id={`${uid}-address`}
            label={t('checkout.field.address')}
            error={errors.address}
            hint={t('checkout.field.addressHint')}
            required
            className="sm:col-span-2"
          >
            <textarea
              id={`${uid}-address`}
              rows={2}
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              autoComplete="street-address"
              placeholder={t('checkout.field.addressPlaceholder')}
              className={cn(inputClass, 'py-3 h-auto')}
              {...describedBy(`${uid}-address`, errors.address, 'hint')}
            />
          </Field>
          <Field id={`${uid}-postal`} label={t('checkout.field.postal')} error={errors.postal} required>
            <input
              id={`${uid}-postal`}
              required
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={5}
              placeholder="12920"
              value={postal}
              onChange={(e) => setPostal(e.target.value.replace(/\D/g, ''))}
              className={cn(inputClass, 'tabular-nums')}
              {...describedBy(`${uid}-postal`, errors.postal)}
            />
          </Field>
          <Field id={`${uid}-notes`} label={t('checkout.field.notes')} optional>
            <input
              id={`${uid}-notes`}
              maxLength={200}
              autoComplete="off"
              placeholder={t('checkout.field.notesPlaceholder')}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={inputClass}
            />
          </Field>
          {savedKey && (
            <label className="min-h-11 gap-3 text-sm sm:col-span-2 flex items-center">
              <input
                type="checkbox"
                checked={saveAddress}
                onChange={(e) => setSaveAddress(e.target.checked)}
                className="size-5 shrink-0 accent-[var(--sf-primary)]"
              />
              {t('checkout.saveAddress')}
            </label>
          )}
        </fieldset>
      )}
    </>
  )

  const paymentStep = (
    <fieldset
      className="space-y-2"
      data-invalid={errors.payment ? true : undefined}
      aria-describedby={errors.payment ? `${uid}-payment-error` : undefined}
    >
      <legend className="mb-2 text-sm font-semibold">
        {t('checkout.paymentLegend')}
        <span aria-hidden="true" className="ml-0.5 text-danger">
          *
        </span>
      </legend>
      {errors.payment && (
        <p id={`${uid}-payment-error`} className="text-sm text-danger">
          {errors.payment}
        </p>
      )}
      {choices.map(({ type: pt, block }) => {
        const Icon = METHOD_ICON[pt.method]
        const promos = offersFor(pt.id)
        const limit =
          pt.maxAmount !== null ? t('checkout.payment.upTo', { amount: fmtIdr(pt.maxAmount) }) : null
        return (
          <ChoiceCard
            key={pt.id}
            name="payment"
            value={pt.id}
            checked={!block && paymentId === pt.id}
            disabled={!!block}
            onChange={() => setPaymentId(pt.id)}
            icon={<Icon aria-hidden="true" />}
            title={pt.name}
            note={
              block
                ? t(block.kind === 'max' ? 'checkout.payment.blockedMax' : 'checkout.payment.blockedMin', {
                    amount: fmtIdr(block.amount),
                  })
                : [promos.length ? promos.join(' · ') : pt.provider, limit].filter(Boolean).join(' · ')
            }
            aside={!block && <span className="text-xs font-normal">{t('checkout.payment.noFee')}</span>}
          >
            <p className="text-sm text-[color:var(--sf-muted)]">{pt.instructions}</p>
            {paysOnline(pt.id) && <p className="mt-3 text-sm">{t('checkout.payOnMidtrans')}</p>}
            {pt.method === 'qris' && !paysOnline(pt.id) && (
              <div className="mt-4 gap-3 sm:flex-row sm:items-center flex flex-col items-center">
                <div className="bg-white p-3 rounded-[var(--sf-tile-radius)] border border-[color:var(--sf-line)]">
                  <FakeQr seed={`${tenant.id}-${totals.subtotal}`} />
                </div>
                <div className="space-y-2 sm:text-left text-center">
                  <p className="text-sm">
                    {tx(
                      'checkout.qrisPay',
                      { amount: <strong key="amount">{fmtIdr(total)}</strong> },
                      { store: tenant.name },
                    )}
                  </p>
                  <p className="text-sm text-[color:var(--sf-muted)]">{t('payment.qrisAfter')}</p>
                </div>
              </div>
            )}
            {pt.method === 'va' && !paysOnline(pt.id) && (
              <p className="mt-3 text-sm">
                {tx('checkout.vaNumber', {
                  number: (
                    <strong key="number" className="tracking-wider font-mono">
                      8808 {vaDigits}
                    </strong>
                  ),
                })}
              </p>
            )}
          </ChoiceCard>
        )
      })}
    </fieldset>
  )

  const reviewRow = (i: number, children: ReactNode) => (
    <div className="gap-3 py-3 flex items-start justify-between">
      <div className="min-w-0 text-sm">
        <dt className="text-[color:var(--sf-muted)]">{stepName(i)}</dt>
        {children}
      </div>
      <Button
        variant="ghost"
        onClick={() => setStep(i)}
        aria-label={t('checkout.review.editStep', { step: stepName(i).toLowerCase() })}
      >
        {t('checkout.review.edit')}
      </Button>
    </div>
  )

  const reviewStep = (
    <div className="space-y-6">
      {banner}
      <section aria-labelledby={`${uid}-items`} className="space-y-3">
        <h3 id={`${uid}-items`} className="text-sm font-bold">
          {t('checkout.review.items')} · {tp('checkout.items', totals.count)}
        </h3>
        <LineItems totals={totals} />
      </section>
      <dl className="divide-y divide-[color:var(--sf-line)] border-y border-[color:var(--sf-line)]">
        {reviewRow(
          0,
          <>
            <dd className="font-semibold">{mode === 'account' ? account?.name : contact.name}</dd>
            <dd className="break-all">
              {mode === 'account' ? account?.email : contact.email}
              {mode === 'guest' && (
                <>
                  {' · '}
                  <span className="whitespace-nowrap">{contact.phone}</span>
                </>
              )}
            </dd>
          </>,
        )}
        {reviewRow(
          1,
          <>
            <dd className="font-semibold">
              {courier.label} · {courier.eta}
            </dd>
            <dd>{deliveryLine}</dd>
            {courier.id !== 'pickup' && notes.trim() && (
              <dd className="text-[color:var(--sf-muted)]">{notes.trim()}</dd>
            )}
          </>,
        )}
        {reviewRow(
          2,
          <>
            <dd className="font-semibold">{payment?.name}</dd>
            <dd>
              {payment?.method === 'cod'
                ? t('checkout.review.cod')
                : paysOnline(payment?.id)
                  ? t('checkout.review.midtrans')
                  : HTTP
                    ? t('payment.qrisAfter')
                    : demoPaymentNote()}
            </dd>
          </>,
        )}
      </dl>
      <VoucherForm view={cartView} />
      <section
        ref={totalsRef}
        tabIndex={-1}
        aria-labelledby={`${uid}-totals`}
        className="space-y-3 p-4 rounded-[var(--sf-tile-radius)] bg-[var(--sf-soft)]"
      >
        <h3 id={`${uid}-totals`} className="text-sm font-bold">
          {t('checkout.review.totals')}
        </h3>
        <RupiahOnlyArea>
          <SummaryRows
            subtotal={totals.subtotal}
            discounts={totals.discounts}
            shipping={shipping}
            total={total}
            tax={tax}
            showDpp={!!tax}
          />
        </RupiahOnlyArea>
      </section>
      {referral && <p className="text-sm">{t('checkout.referral', { name: referral.name })}</p>}
      <fieldset className="space-y-2" data-invalid={termsError && !agreed ? true : undefined}>
        <legend className="mb-2 text-sm font-semibold">
          {t('checkout.review.consent')}
          <span aria-hidden="true" className="ml-0.5 text-danger">
            *
          </span>
        </legend>
        <TermsConsent
          id={`${uid}-terms`}
          checked={agreed}
          onChange={(checked) => {
            setAgreed(checked)
            if (checked) setTermsError(false)
          }}
          error={termsError && !agreed ? termsRequired() : null}
        />
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="mb-2 pt-5 text-sm font-semibold w-full border-t border-[color:var(--sf-line)]">
          {t('checkout.review.offersTitle')}
          <span className="ml-1 font-normal text-[color:var(--sf-muted)]">({t('common.optional')})</span>
        </legend>
        <label className="gap-3 text-sm flex items-start">
          <input
            type="checkbox"
            checked={offers}
            onChange={(e) => setOffers(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-[var(--sf-primary)]"
          />
          <span>
            {t('checkout.offers')}
            <span className="text-xs block text-[color:var(--sf-muted)]">{t('checkout.offersNote')}</span>
          </span>
        </label>
      </fieldset>
    </div>
  )

  const steps = [contactStep, deliveryStep, paymentStep]
  const amount = fmtIdr(total)

  return (
    <div className="space-y-6 md:pt-12">
      <div className="gap-4 md:flex-row md:items-center md:justify-between flex flex-col">
        <h1 className="sf-display text-3xl font-bold">{t('checkout.title')}</h1>
        <Stepper step={step} reached={reached} onGo={goTo} />
      </div>

      <section aria-label={t('checkout.cart.orderSummary')} className="sf-card lg:hidden">
        <button
          type="button"
          aria-expanded={summaryOpen}
          aria-controls={`${uid}-summary`}
          onClick={() => setSummaryOpen((open) => !open)}
          className="min-h-14 gap-3 px-5 py-3 flex w-full items-center text-left"
        >
          <span className="min-w-0 flex-1">
            <span className="text-sm font-semibold block">{t('checkout.cart.orderSummary')}</span>
            <span className="text-xs block text-[color:var(--sf-muted)]">
              {tp('checkout.items', totals.count)}
            </span>
          </span>
          <span className="text-base font-bold tabular-nums">{amount}</span>
          <ChevronDown
            className={cn('size-5 shrink-0 transition', summaryOpen && 'rotate-180')}
            aria-hidden="true"
          />
        </button>
        {summaryOpen && (
          <div
            id={`${uid}-summary`}
            className="space-y-5 px-5 pb-5 pt-4 border-t border-[color:var(--sf-line)]"
          >
            {summary}
          </div>
        )}
      </section>

      <div className="gap-6 lg:grid-cols-[minmax(0,1fr)_380px] grid grid-cols-1">
        <div ref={formRef} className="sf-card min-w-0 space-y-6 p-5 md:p-6">
          <h2 ref={stepHeading} tabIndex={-1} className="sf-display text-2xl font-bold">
            {step + 1}. {stepName(step)}
          </h2>
          {step < REVIEW ? (
            <form id={formId} onSubmit={next} noValidate className="space-y-6">
              {steps[step]}
            </form>
          ) : (
            reviewStep
          )}
          <div className="gap-2 pt-5 md:flex-row md:items-center md:justify-between flex flex-col-reverse items-stretch border-t border-[color:var(--sf-line)]">
            {step > 0 ? (
              <Button variant="outline" size="lg" onClick={() => setStep((s) => s - 1)}>
                <ArrowLeft aria-hidden="true" />
                {t('checkout.backTo', { step: stepName(step - 1).toLowerCase() })}
              </Button>
            ) : (
              <ButtonLink to={paths.cart(store)} variant="outline" size="lg">
                <ArrowLeft aria-hidden="true" />
                {t('checkout.backToCart')}
              </ButtonLink>
            )}
            {step < REVIEW ? (
              <Button type="submit" form={formId} size="lg" className="md:w-auto w-full">
                {t(NEXT_KEYS[step]!)}
              </Button>
            ) : (
              <Button size="lg" onClick={place} disabled={placing} className="md:w-auto w-full">
                {placing
                  ? t('checkout.placing')
                  : payment?.method === 'cod'
                    ? t('checkout.payCod', { amount })
                    : t('checkout.pay', { amount })}
              </Button>
            )}
          </div>
        </div>

        <aside
          aria-label={t('checkout.cart.orderSummary')}
          className="sf-card space-y-5 p-5 md:p-6 lg:block lg:sticky lg:top-[var(--sf-sticky-top)] hidden self-start"
        >
          <h2 className="sf-display text-xl font-bold">{tp('checkout.items', totals.count)}</h2>
          {summary}
        </aside>
      </div>
    </div>
  )
}
