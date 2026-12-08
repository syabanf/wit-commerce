import { ApiError, type SubdomainCheck } from '@rc/api'
import { slugify } from '@rc/fixtures'
import { INDUSTRY_LABEL, type Industry } from '@rc/types'
import {
  Banner,
  Chip,
  FormField,
  IconTile,
  Input,
  SetupFrame,
  StepShell,
  Turnstile,
  cn,
  type SetupStep,
} from '@rc/ui'
import {
  Check,
  Coffee,
  Eye,
  EyeOff,
  Factory,
  Footprints,
  Lock,
  Mail,
  Shirt,
  Smartphone,
  Sparkles,
  Store,
  UserRound,
} from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../../auth/auth'
import { RedCommerceLogo } from '../../layouts/Logo'
import { HTTP, api } from '../../lib/api'
import { SUBDOMAIN_PATTERN } from '../settings/lib'

/** The domain every store's address sits under. */
const STORE_ROOT =
  (import.meta.env.VITE_STORE_ROOT_DOMAIN as string | undefined)?.trim() || 'commerce.reddie.id'

const STEPS: SetupStep[] = [
  { key: 'name', label: 'Store name and address', hint: 'What shoppers see and type' },
  { key: 'look', label: 'What you sell and the look', hint: 'Industry and a starting template' },
  { key: 'account', label: 'Owner account', hint: 'The email you sign in with' },
]

const INDUSTRY_ICON: Record<Industry, ReactNode> = {
  sport: <Footprints />,
  beauty: <Sparkles />,
  industrial: <Factory />,
  fnb: <Coffee />,
  fashion: <Shirt />,
  electronics: <Smartphone />,
}

type Look = { id: string; name: string; body: string; thumb: ReactNode }

/** The three store templates sign-up offers, with a sketch of each layout. */
const LOOKS: Look[] = [
  {
    id: 'tpl-minimal',
    name: 'Minimal',
    body: 'A clean front page that puts your products first.',
    thumb: (
      <>
        <span className="h-6 rounded-md block bg-ink/80" />
        <span className="gap-1 grid grid-cols-3">
          <span className="h-8 rounded bg-surface" />
          <span className="h-8 rounded bg-surface" />
          <span className="h-8 rounded bg-surface" />
        </span>
        <span className="h-2 rounded block w-2/3 bg-surface" />
        <span className="h-2 rounded block w-1/3 bg-surface" />
      </>
    ),
  },
  {
    id: 'tpl-editorial',
    name: 'Editorial',
    body: 'Large pictures and room to tell your story.',
    thumb: (
      <>
        <span className="h-12 rounded-md block bg-accent/70" />
        <span className="h-1.5 rounded block w-3/4 bg-surface" />
        <span className="h-1.5 rounded block w-1/2 bg-surface" />
        <span className="h-5 rounded block bg-surface" />
      </>
    ),
  },
  {
    id: 'tpl-catalog',
    name: 'Catalog',
    body: 'Categories up front, for a store with many products.',
    thumb: (
      <>
        <span className="h-4 rounded-md block bg-ink/80" />
        <span className="gap-1 grid grid-cols-4">
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className="h-4 rounded bg-surface" />
          ))}
        </span>
      </>
    ),
  },
]

interface Draft {
  storeName: string
  subdomain: string
  /** Once the person types an address, the store name stops rewriting it. */
  subdomainEdited: boolean
  industry: Industry | ''
  templateId: string
  ownerName: string
  email: string
  password: string
  website: string
}

const INITIAL: Draft = {
  storeName: '',
  subdomain: '',
  subdomainEdited: false,
  industry: '',
  templateId: 'tpl-minimal',
  ownerName: '',
  email: '',
  password: '',
  website: '',
}

type Field = 'storeName' | 'subdomain' | 'industry' | 'ownerName' | 'email' | 'password' | 'captcha'
type Errors = Partial<Record<Field, ReactNode>>

/** The step each field lives on, so a refusal can send the person back to it. */
const STEP_OF: Record<Field, number> = {
  storeName: 1,
  subdomain: 1,
  industry: 2,
  ownerName: 3,
  email: 3,
  password: 3,
  captcha: 3,
}

const toSubdomain = (name: string) => slugify(name).slice(0, 30).replace(/-+$/, '')

/** The public sign-up: three short steps, then the new owner lands in the admin, signed in. */
export function StartPage() {
  const { user } = useAuth()
  if (user) return <Navigate to="/" replace />
  return <main>{HTTP ? <SignUpFlow /> : <NeedsServer />}</main>
}

function Frame({
  step,
  done,
  onSelect,
  canSelect,
  children,
}: {
  step: number
  done: number
  onSelect?: (step: number) => void
  canSelect?: (step: number) => boolean
  children: ReactNode
}) {
  return (
    <SetupFrame
      brand={
        <Link
          to="/"
          className="rounded-lg focus-visible:ring-white/60 inline-flex focus-visible:ring-2 focus-visible:outline-none"
        >
          <RedCommerceLogo onDark className="h-7" />
        </Link>
      }
      title="Create your store"
      subtitle="Free to start, ready in a few minutes"
      intro="Three short steps. You get a store address, a template to start from and an owner account for the console."
      footnote="We keep your password as a hash and never share your details."
      steps={STEPS}
      step={step}
      done={done}
      onSelect={onSelect}
      canSelect={canSelect}
      below={
        <p className="text-sm text-muted">
          Already have a store?{' '}
          <Link
            to="/login"
            className="font-semibold min-h-11 inline-flex items-center text-foreground underline"
          >
            Sign in
          </Link>
        </p>
      }
    >
      {children}
    </SetupFrame>
  )
}

function NeedsServer() {
  const navigate = useNavigate()
  return (
    <Frame step={1} done={0}>
      <StepShell
        title="Create your store"
        description="Sign-up creates a real store, so it runs only when the console talks to the server."
        onNext={() => navigate('/login')}
        nextLabel="Try the demo"
      >
        <Banner tone="info" title="Sign-up needs the server">
          This demo runs on sample data in your browser. Start the API to create a real store, or sign in with
          a demo account.
        </Banner>
      </StepShell>
    </Frame>
  )
}

/** Debounced availability of the address, or null while it is unchecked. */
function useAvailability(subdomain: string) {
  const [result, setResult] = useState<{ name: string; check: SubdomainCheck } | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!SUBDOMAIN_PATTERN.test(subdomain)) return
    let live = true
    const timer = setTimeout(() => {
      setFailed(false)
      api
        .checkSubdomain(subdomain)
        .then((check) => {
          if (live) setResult({ name: subdomain, check })
        })
        .catch(() => live && setFailed(true))
    }, 400)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [subdomain])
  return { check: result?.name === subdomain ? result.check : null, failed }
}

/** The Turnstile site key the platform saved, or '' while the CAPTCHA is off or the call fails. */
function useTurnstileSiteKey() {
  const [siteKey, setSiteKey] = useState('')
  useEffect(() => {
    let live = true
    api
      .config()
      .then((c) => live && setSiteKey(c.turnstileSiteKey))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [])
  return siteKey
}

function SignUpFlow() {
  const { startSession } = useAuth()
  const navigate = useNavigate()
  // The landing page passes the name typed in its hero, so the first step starts filled in.
  const [params] = useSearchParams()
  const [draft, setDraft] = useState<Draft>(() => {
    const storeName = (params.get('name') ?? '').trim().slice(0, 60)
    return storeName ? { ...INITIAL, storeName, subdomain: toSubdomain(storeName) } : INITIAL
  })
  const [step, setStep] = useState(1)
  const [reached, setReached] = useState(1)
  // Errors show per step after its first Next, and stay shown when the person comes back to it.
  const [tried, setTried] = useState<Record<number, boolean>>({})
  const [serverErrors, setServerErrors] = useState<Errors>({})
  const [failure, setFailure] = useState<{ tone: 'warning' | 'danger'; title: string; body: string } | null>(
    null,
  )
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const { check, failed } = useAvailability(draft.subdomain)
  const siteKey = useTurnstileSiteKey()
  const [captchaToken, setCaptchaToken] = useState('')
  // A token works once, so a refused submit renders a fresh widget.
  const [captchaRound, setCaptchaRound] = useState(0)

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }))
    setServerErrors((e) => ({ ...e, [key]: undefined }))
  }

  const errors: Errors = { ...localErrors(draft, check), ...serverErrors }
  const shown = (field: Field) => (tried[STEP_OF[field]] || serverErrors[field] ? errors[field] : undefined)
  const stepBlocked = (n: number) =>
    (Object.keys(errors) as Field[]).some((f) => STEP_OF[f] === n && errors[f]) ||
    (n === 1 && !check?.available)

  const go = (n: number) => {
    setStep(n)
    setReached((r) => Math.max(r, n))
  }

  const next = () => {
    setTried((t) => ({ ...t, [step]: true }))
    if (stepBlocked(step)) return
    if (step < STEPS.length) go(step + 1)
    else return submit()
  }

  const submit = async () => {
    // Every step again, in case the person jumped back and changed an earlier answer.
    const firstBlocked = [1, 2].find(stepBlocked)
    if (firstBlocked) {
      setTried({ 1: true, 2: true, 3: true })
      setStep(firstBlocked)
      return
    }
    if (siteKey && !captchaToken) {
      setServerErrors((e) => ({ ...e, captcha: 'Complete the check that shows you are a person.' }))
      return
    }
    setBusy(true)
    setFailure(null)
    try {
      const { token, user } = await api.signUp({
        storeName: draft.storeName.trim(),
        subdomain: draft.subdomain,
        industry: draft.industry as Industry,
        templateId: draft.templateId,
        ownerName: draft.ownerName.trim(),
        email: draft.email.trim(),
        password: draft.password,
        website: draft.website,
        ...(siteKey ? { captchaToken } : {}),
      })
      startSession(token, user)
      navigate('/', { replace: true })
    } catch (err) {
      setBusy(false)
      if (siteKey) {
        setCaptchaToken('')
        setCaptchaRound((n) => n + 1)
      }
      refusal(err)
    }
  }

  /** Puts a refused sign-up on the field it is about, or in the banner when no field fits. */
  const refusal = (err: unknown) => {
    if (!(err instanceof ApiError)) {
      setFailure({
        tone: 'danger',
        title: 'We could not reach the server',
        body: 'Your answers are still here. Try again in a moment.',
      })
      return
    }
    switch (err.code) {
      case 'SUBDOMAIN_TAKEN':
        setServerErrors({ subdomain: 'Someone took this address a moment ago. Pick another one.' })
        setStep(1)
        return
      case 'EMAIL_TAKEN':
        setServerErrors({
          email: (
            <>
              This email already has an account.{' '}
              <Link to="/login" className="font-semibold underline">
                Sign in
              </Link>{' '}
              instead, or use another email.
            </>
          ),
        })
        return
      case 'WEAK_PASSWORD':
        setServerErrors({ password: err.message })
        return
      case 'CAPTCHA_FAILED':
      case 'CAPTCHA_UNAVAILABLE':
        setServerErrors({ captcha: err.message })
        return
      case 'RATE_LIMITED':
        setFailure({ tone: 'warning', title: 'Too many tries from here', body: err.message })
        return
    }
    if (err.status === 422 && /email/i.test(err.message)) {
      setServerErrors({ email: err.message })
      return
    }
    setFailure({ tone: 'danger', title: 'We could not create your store', body: err.message })
  }

  const address = `${draft.subdomain || 'your-store'}.${STORE_ROOT}`

  return (
    <Frame step={step} done={reached - 1} onSelect={go} canSelect={(n) => n <= reached && !busy}>
      {step === 1 && (
        <StepShell
          title="Name your store"
          description="You can change the name later. The address stays with the store."
          onNext={next}
        >
          <div className="gap-4 @lg:grid-cols-2 grid grid-cols-1">
            <FormField label="Store name" required htmlFor="start-name" error={shown('storeName')}>
              <Input
                id="start-name"
                autoFocus
                autoComplete="organization"
                leftIcon={<Store />}
                inputClassName="h-12"
                placeholder="Kopi Senja"
                value={draft.storeName}
                onChange={(e) => {
                  const storeName = e.target.value
                  setDraft((d) => ({
                    ...d,
                    storeName,
                    subdomain: d.subdomainEdited ? d.subdomain : toSubdomain(storeName),
                  }))
                  setServerErrors({})
                }}
              />
            </FormField>
            <FormField
              label="Store address"
              required
              htmlFor="start-subdomain"
              error={check && !check.available ? errors.subdomain : shown('subdomain')}
              hint={<span className="break-all">{address}</span>}
            >
              <Input
                id="start-subdomain"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                inputClassName="h-12"
                value={draft.subdomain}
                onChange={(e) => {
                  set('subdomain', e.target.value.toLowerCase().trim())
                  set('subdomainEdited', true)
                }}
              />
            </FormField>
          </div>
          {!serverErrors.subdomain && (
            <Availability
              subdomain={draft.subdomain}
              check={check}
              failed={failed}
              tried={!!tried[1]}
              onPick={(name) => {
                set('subdomain', name)
                set('subdomainEdited', true)
              }}
            />
          )}
          <AddressPreview address={address} name={draft.storeName.trim() || 'Your store'} />
        </StepShell>
      )}

      {step === 2 && (
        <StepShell
          title="What do you sell?"
          description="We set your store up to suit it. Pick a look to start from; you can change it later."
          back={() => setStep(1)}
          onNext={next}
        >
          <fieldset>
            <legend className="mb-3 font-semibold tracking-wider text-[0.6875rem] text-muted uppercase">
              What you sell
              <span className="ml-0.5 text-accent" aria-hidden="true">
                *
              </span>
            </legend>
            <div className="gap-2 @md:grid-cols-2 @3xl:grid-cols-3 grid grid-cols-1">
              {(Object.keys(INDUSTRY_LABEL) as Industry[]).map((industry) => {
                const picked = draft.industry === industry
                return (
                  <button
                    key={industry}
                    type="button"
                    aria-pressed={picked}
                    onClick={() => set('industry', industry)}
                    className={cn(
                      'gap-3 rounded-2xl p-3 flex items-center bg-surface-2 text-left transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-none active:scale-[0.98]',
                      picked && 'bg-card shadow-card ring-2 ring-accent-strong hover:bg-card',
                    )}
                  >
                    <IconTile size="sm" tone={picked ? 'ink' : 'default'}>
                      {INDUSTRY_ICON[industry]}
                    </IconTile>
                    <span className="text-sm font-semibold flex-1">{INDUSTRY_LABEL[industry]}</span>
                    {picked && <Check aria-hidden="true" className="size-4 shrink-0 text-accent" />}
                  </button>
                )
              })}
            </div>
            {shown('industry') && (
              <p role="alert" className="mt-2 text-xs text-danger">
                {shown('industry')}
              </p>
            )}
          </fieldset>
          <fieldset>
            <legend className="mb-3 font-semibold tracking-wider text-[0.6875rem] text-muted uppercase">
              Store look
            </legend>
            <div className="gap-3 @md:grid-cols-3 grid grid-cols-1">
              {LOOKS.map((look) => (
                <LookCard
                  key={look.id}
                  look={look}
                  selected={draft.templateId === look.id}
                  onSelect={() => set('templateId', look.id)}
                />
              ))}
            </div>
          </fieldset>
        </StepShell>
      )}

      {step === 3 && (
        <StepShell
          title="Create your account"
          description={`You will manage ${draft.storeName.trim()} with this email and password.`}
          back={() => setStep(2)}
          onNext={next}
          nextLabel="Create my store"
          busy={busy}
        >
          <div className="gap-4 @lg:grid-cols-2 grid grid-cols-1">
            <FormField label="Your name" required htmlFor="start-owner" error={shown('ownerName')}>
              <Input
                id="start-owner"
                autoFocus
                autoComplete="name"
                leftIcon={<UserRound />}
                inputClassName="h-12"
                value={draft.ownerName}
                onChange={(e) => set('ownerName', e.target.value)}
              />
            </FormField>
            <FormField label="Email" required htmlFor="start-email" error={shown('email')}>
              <Input
                id="start-email"
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                leftIcon={<Mail />}
                inputClassName="h-12"
                placeholder="you@example.com"
                value={draft.email}
                onChange={(e) => set('email', e.target.value)}
              />
            </FormField>
            <FormField
              label="Password"
              required
              htmlFor="start-password"
              hint="10 or more characters. A short sentence is easy to remember and hard to guess."
              error={shown('password')}
              className="@lg:col-span-2"
            >
              <Input
                id="start-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                leftIcon={<Lock />}
                inputClassName="h-12"
                value={draft.password}
                onChange={(e) => set('password', e.target.value)}
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="size-9 flex items-center justify-center rounded-full hover:bg-surface focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-none"
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </button>
                }
              />
            </FormField>
          </div>
          <PasswordStrength password={draft.password} />
          {/* Hidden from people and screen readers; only a bot fills it. */}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="absolute -left-[9999px] h-px w-px opacity-0"
            value={draft.website}
            onChange={(e) => set('website', e.target.value)}
          />
          {siteKey && (
            <div>
              <Turnstile
                key={captchaRound}
                siteKey={siteKey}
                onToken={(t) => {
                  setCaptchaToken(t)
                  setServerErrors((e) => ({ ...e, captcha: undefined }))
                }}
              />
              {serverErrors.captcha && (
                <p role="alert" className="mt-1 text-xs text-danger">
                  {serverErrors.captcha}
                </p>
              )}
            </div>
          )}
          {failure && (
            <Banner tone={failure.tone} title={failure.title}>
              {failure.body}
            </Banner>
          )}
        </StepShell>
      )}
    </Frame>
  )
}

function localErrors(draft: Draft, check: SubdomainCheck | null): Errors {
  const e: Errors = {}
  if (!draft.storeName.trim()) e.storeName = 'Enter a name for your store.'
  else if (draft.storeName.trim().length > 80) e.storeName = 'Keep the name to 80 characters.'
  if (!SUBDOMAIN_PATTERN.test(draft.subdomain))
    e.subdomain =
      'Use 3 to 30 lowercase letters, numbers or dashes, starting and ending with a letter or number.'
  else if (check && !check.available) e.subdomain = check.reason
  if (!draft.industry) e.industry = 'Choose what you sell.'
  if (!draft.ownerName.trim()) e.ownerName = 'Enter your name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) e.email = 'Enter a valid email address.'
  if (draft.password.length < 10) e.password = 'Use a password of 10 or more characters.'
  return e
}

function Availability({
  subdomain,
  check,
  failed,
  tried,
  onPick,
}: {
  subdomain: string
  check: SubdomainCheck | null
  failed: boolean
  tried: boolean
  onPick: (name: string) => void
}) {
  if (!SUBDOMAIN_PATTERN.test(subdomain)) return null
  if (!check) {
    return (
      <p role="status" className="text-sm text-muted">
        {failed
          ? 'We could not check this address. Keep typing to try again.'
          : tried
            ? 'Checking the address. Press Next again once it is confirmed.'
            : 'Checking the address…'}
      </p>
    )
  }
  if (check.available) {
    return (
      <p role="status" className="gap-2 text-sm font-semibold flex items-center text-success">
        <Check className="size-4" aria-hidden />
        This address is free.
      </p>
    )
  }
  if (!check.suggestions.length) return null
  return (
    <div role="group" aria-label="Free addresses">
      <p className="text-sm text-muted">These are free. Tap one to use it:</p>
      <div className="mt-2 gap-2 flex flex-wrap">
        {check.suggestions.map((name) => (
          <Chip key={name} onClick={() => onPick(name)}>
            {name}
          </Chip>
        ))}
      </div>
    </div>
  )
}

/** How the address will look in a browser bar, so the person sees what shoppers type. */
function AddressPreview({ address, name }: { address: string; name: string }) {
  return (
    <div aria-hidden="true" className="rounded-2xl p-3 bg-surface-2">
      <div className="gap-2 px-3 py-2 text-xs min-w-0 flex items-center rounded-full bg-card text-body">
        <Lock className="size-3.5 shrink-0 text-muted" />
        <span className="truncate">{address}</span>
      </div>
      <p className="mt-3 px-1 text-sm font-semibold truncate">{name}</p>
    </div>
  )
}

/** A rough strength read: length matters most, then a mix of letters, digits and symbols. */
function strengthOf(password: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  if (!password) return { score: 0, label: '' }
  if (password.length < 10) return { score: 1, label: 'Too short' }
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length
  if (password.length >= 16 || (password.length >= 12 && kinds >= 3)) return { score: 4, label: 'Strong' }
  if (kinds >= 3 || password.length >= 13) return { score: 3, label: 'Good' }
  return { score: 2, label: 'Fair. Add a word or a number to make it stronger.' }
}

function PasswordStrength({ password }: { password: string }) {
  const { score, label } = strengthOf(password)
  if (!score) return null
  return (
    <div className="-mt-3">
      <div className="gap-1 max-w-56 flex" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <span
            key={n}
            className={cn(
              'h-1.5 flex-1 rounded-full',
              n <= score ? (score === 1 ? 'bg-accent' : 'bg-ink') : 'bg-surface',
            )}
          />
        ))}
      </div>
      <p aria-live="polite" className="mt-1.5 text-xs text-muted">
        Password strength: {label}
      </p>
    </div>
  )
}

function LookCard({ look, selected, onSelect }: { look: Look; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        'rounded-2xl p-3 flex flex-col items-stretch bg-surface-2 text-left transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-none active:scale-[0.98]',
        selected && 'bg-card shadow-card ring-2 ring-ink hover:bg-card',
      )}
    >
      <span aria-hidden className="gap-1.5 rounded-xl p-2.5 flex flex-col bg-card shadow-card">
        <span className="gap-1 mb-0.5 flex">
          <span className="size-1.5 rounded-full bg-silver" />
          <span className="size-1.5 rounded-full bg-silver" />
          <span className="size-1.5 rounded-full bg-silver" />
        </span>
        {look.thumb}
      </span>
      <span className="mt-3 gap-2 flex items-center justify-between">
        <span className="text-sm font-semibold">{look.name}</span>
        {selected && <Check aria-hidden="true" className="size-4 shrink-0 text-foreground" />}
      </span>
      <span className="mt-0.5 text-xs text-muted">{look.body}</span>
    </button>
  )
}
