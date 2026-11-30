import { Link } from 'react-router'
import { paths } from '../lib/paths'
import { useShop } from '../state/shop'
import { t, tx } from '../i18n'

/** Shown when a shopper places an order without ticking the consent box. */
export const termsRequired = () => t('checkout.terms.required')

/**
 * The checkout's required consent (PP 80/2019 Pasal 46). The API refuses a shopper order that does
 * not carry the version of the terms the store shows now.
 */
export function TermsConsent({
  checked,
  onChange,
  id,
  error,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  /** With `error`, the sentence under the box that says why the order waits. */
  id?: string
  error?: string | null
}) {
  const { store } = useShop()
  const label = (
    <label className="gap-3 text-sm flex items-start">
      <input
        id={id}
        type="checkbox"
        required
        className="size-5 mt-0.5 shrink-0 accent-[var(--sf-primary)]"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error && id ? `${id}-error` : undefined}
      />
      <span>
        {tx('checkout.terms.agree', {
          terms: (
            <Link key="terms" to={paths.terms(store)} target="_blank" className="font-semibold underline underline-offset-4">
              {t('checkout.terms.terms')}
            </Link>
          ),
          privacy: (
            <Link
              key="privacy"
              to={paths.privacy(store)}
              target="_blank"
              className="font-semibold underline underline-offset-4"
            >
              {t('checkout.terms.privacy')}
            </Link>
          ),
        })}
      </span>
    </label>
  )
  if (!error) return label
  return (
    <div>
      {label}
      <p id={id && `${id}-error`} className="mt-1.5 pl-8 text-sm text-danger">
        {error}
      </p>
    </div>
  )
}

/** The buying agent asks before it pays, so approving is the shopper's consent; this line says so. */
export function ApproveMeansConsent() {
  const { store } = useShop()
  return (
    <p className="mt-2 text-xs">
      {tx('checkout.terms.approving', {
        terms: (
          <Link key="terms" to={paths.terms(store)} target="_blank" className="font-semibold underline underline-offset-4">
            {t('checkout.terms.terms')}
          </Link>
        ),
        privacy: (
          <Link key="privacy" to={paths.privacy(store)} target="_blank" className="font-semibold underline underline-offset-4">
            {t('checkout.terms.privacy')}
          </Link>
        ),
      })}
    </p>
  )
}
