import type { ComponentProps, ReactNode } from 'react'
import { cva } from 'class-variance-authority'
import { cn } from '../lib/cn'
import { useFieldControl } from './form-field'

/**
 * The one field standard: 44px tall, 16px text on phones (iOS never zooms) and 14px from md,
 * the accent focus ring, and a quiet read-only look that still lets people select and copy.
 */
export const inputVariants = cva(
  'h-11 w-full min-w-0 px-4 text-base text-foreground md:text-sm transition-colors placeholder:text-muted focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 read-only:cursor-default read-only:text-body',
  {
    variants: {
      variant: {
        default:
          'rounded-2xl border border-border bg-card focus:border-accent focus:ring-2 focus:ring-accent/40 disabled:bg-surface read-only:border-transparent read-only:bg-surface-2 read-only:focus:ring-0',
        soft: 'rounded-2xl border-0 bg-surface focus:ring-2 focus:ring-accent/40 read-only:bg-surface-2 read-only:focus:ring-0',
        pill: 'rounded-full border-0 bg-card shadow-card focus:ring-2 focus:ring-accent/40',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

/** Error styling shared by inputs, textareas and select triggers. */
export function invalidClass(variant: string): string {
  return variant === 'default' ? 'border-danger focus:border-danger' : 'ring-2 ring-danger/25'
}

/** Width of the text adornment, so the typed value starts after it. */
const prefixPad = { 1: 'pl-8', 2: 'pl-11', 3: 'pl-12', 4: 'pl-14' } as const
const suffixPad = { 1: 'pr-8', 2: 'pr-11', 3: 'pr-12', 4: 'pr-14' } as const

function padFor(text: ReactNode, pads: Record<1 | 2 | 3 | 4, string>, fallback: string) {
  if (typeof text !== 'string') return fallback
  return pads[Math.min(4, Math.max(1, text.length)) as 1 | 2 | 3 | 4]
}

export type InputProps = Omit<ComponentProps<'input'>, 'prefix'> & {
  leftIcon?: ReactNode
  rightSlot?: ReactNode
  /** Short text before the value, such as "Rp". */
  prefix?: ReactNode
  /** Short text after the value, such as "%", "kg" or "days". */
  suffix?: ReactNode
  invalid?: boolean
  variant?: 'default' | 'soft' | 'pill'
  /** Classes for the `<input>` itself; `className` styles the wrapper. */
  inputClassName?: string
}

export function Input({
  leftIcon,
  rightSlot,
  prefix,
  suffix,
  invalid = false,
  variant = 'default',
  className,
  inputClassName,
  id,
  'aria-describedby': describedBy,
  ...props
}: InputProps) {
  const field = useFieldControl(id, describedBy)
  const isInvalid = invalid || field.invalid
  const lead = leftIcon ?? prefix
  const trail = rightSlot ?? suffix
  return (
    <div className={cn('relative w-full', className)}>
      {lead !== undefined && (
        <span
          className={cn(
            'left-3.5 [&_svg]:size-4 pointer-events-none absolute top-1/2 flex -translate-y-1/2 text-muted',
            leftIcon === undefined && 'text-sm font-medium',
          )}
        >
          {lead}
        </span>
      )}
      <input
        id={field.id}
        aria-describedby={field.describedBy}
        aria-invalid={isInvalid || undefined}
        className={cn(
          inputVariants({ variant }),
          leftIcon !== undefined && 'pl-10',
          leftIcon === undefined && prefix !== undefined && padFor(prefix, prefixPad, 'pl-10'),
          rightSlot !== undefined && 'pr-11',
          rightSlot === undefined && suffix !== undefined && padFor(suffix, suffixPad, 'pr-11'),
          isInvalid && invalidClass(variant),
          inputClassName,
        )}
        {...props}
      />
      {trail !== undefined && (
        <span
          className={cn(
            '[&_svg]:size-4 absolute top-1/2 flex -translate-y-1/2 items-center text-muted',
            rightSlot !== undefined ? 'right-2' : 'right-3.5 text-sm font-medium pointer-events-none',
          )}
        >
          {trail}
        </span>
      )}
    </div>
  )
}
