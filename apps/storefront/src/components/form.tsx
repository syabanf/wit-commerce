import { cn } from '@rc/ui'
import { CircleAlert, TriangleAlert } from 'lucide-react'
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { t } from '../i18n'

// Form pieces shared by checkout, account, help, returns and payment confirmation. Colours come from
// the theme's --sf-* variables, so they read right in either theme.

/** Moves focus to the first control marked invalid inside `root`, or the first option of an invalid group. */
function focusFirstInvalid(root: HTMLElement | null) {
  const target = root?.querySelector<HTMLElement>(
    '[aria-invalid="true"], [data-invalid="true"] input:not(:disabled)',
  )
  target?.focus()
  target?.scrollIntoView({ block: 'center' })
}

/**
 * A ref for the form and a function to call after a refused submit: once React has drawn the errors,
 * focus lands on the first one.
 */
export function useErrorFocus<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [round, setRound] = useState(0)
  useLayoutEffect(() => {
    if (round) focusFirstInvalid(ref.current)
  }, [round])
  return [ref, () => setRound((n) => n + 1)] as const
}

/** The line above a form that explains the asterisk. */
export function RequiredNote({ className }: { className?: string }) {
  return (
    <p className={cn('text-xs text-[color:var(--sf-muted)]', className)}>
      <span aria-hidden="true" className="text-danger">
        *
      </span>{' '}
      {t('common.requiredNote')}
    </p>
  )
}

/**
 * A notice inside a form: `warning` for something the shopper can fix with the action, `danger` for a
 * refusal. The action is the single next step.
 */
export function FormAlert({
  tone = 'danger',
  title,
  children,
  action,
  className,
}: {
  tone?: 'warning' | 'danger'
  title?: string
  children: ReactNode
  action?: ReactNode
  className?: string
}) {
  const Icon = tone === 'warning' ? TriangleAlert : CircleAlert
  return (
    <div
      role="alert"
      className={cn(
        'gap-3 p-4 text-sm flex items-start rounded-[var(--sf-tile-radius)] border',
        className,
        tone === 'warning'
          ? 'border-[color:var(--sf-line)] bg-[var(--sf-soft)]'
          : 'border-danger bg-[var(--sf-bg)]',
      )}
    >
      <Icon className={cn('mt-0.5 size-5 shrink-0', tone === 'danger' && 'text-danger')} aria-hidden="true" />
      <div className="min-w-0 space-y-3 flex-1">
        <div className="space-y-1">
          {title && <p className="font-bold">{title}</p>}
          <div>{children}</div>
        </div>
        {action}
      </div>
    </div>
  )
}

/**
 * One option of a radio group drawn as a card. The native radio keeps the group's arrow keys and
 * screen reader semantics; the whole card is its label. A disabled card says why in `note`, and the
 * picked card shows `children`, such as the payment instructions.
 */
export function ChoiceCard({
  name,
  value,
  checked,
  onChange,
  disabled,
  icon,
  title,
  note,
  aside,
  children,
}: {
  name: string
  value: string
  checked: boolean
  onChange: () => void
  disabled?: boolean
  icon?: ReactNode
  title: string
  note?: ReactNode
  aside?: ReactNode
  children?: ReactNode
}) {
  return (
    <div
      className={cn(
        'rounded-[var(--sf-tile-radius)] border bg-[var(--sf-bg)] transition',
        'has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-[color:var(--sf-primary)]',
        checked
          ? 'border-[color:var(--sf-text)] ring-1 ring-[color:var(--sf-text)]'
          : 'border-[color:var(--sf-line)]',
        !checked && !disabled && 'hover:border-[color:var(--sf-text)]',
      )}
    >
      <label
        className={cn(
          'min-h-14 gap-3 px-4 py-3 flex cursor-pointer items-center',
          disabled && 'cursor-not-allowed',
        )}
      >
        <input
          type="radio"
          name={name}
          value={value}
          checked={checked}
          disabled={disabled}
          onChange={onChange}
          className="size-5 shrink-0 accent-[var(--sf-primary)] focus-visible:outline-none"
        />
        {icon && <span className={cn('[&_svg]:size-5 shrink-0', disabled && 'opacity-50')}>{icon}</span>}
        <span className="min-w-0 flex-1">
          <span className={cn('text-sm font-semibold block', disabled && 'text-[color:var(--sf-muted)]')}>
            {title}
          </span>
          {note && <span className="text-xs block text-[color:var(--sf-muted)]">{note}</span>}
        </span>
        {aside && (
          <span
            className={cn(
              'text-sm font-semibold shrink-0 text-right tabular-nums',
              disabled && 'text-[color:var(--sf-muted)]',
            )}
          >
            {aside}
          </span>
        )}
      </label>
      {checked && children && (
        <div className="px-4 py-4 border-t border-[color:var(--sf-line)]">{children}</div>
      )}
    </div>
  )
}
