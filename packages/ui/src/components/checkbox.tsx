import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '../lib/cn'
import { useFieldControl } from './form-field'

export type CheckboxProps = {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  /** Visible label beside the box; without one, pass `aria-label`. */
  label?: ReactNode
  description?: ReactNode
  disabled?: boolean
  id?: string
  name?: string
  'aria-label'?: string
  className?: string
}

/** A native checkbox drawn to match the kit, with a 44px tap row when it has a label. */
export function Checkbox({
  checked,
  onCheckedChange,
  label,
  description,
  disabled = false,
  id,
  name,
  'aria-label': ariaLabel,
  className,
}: CheckboxProps) {
  const field = useFieldControl(id)
  const box = (
    <span className="size-5 relative inline-flex shrink-0">
      <input
        type="checkbox"
        id={field.id}
        name={name}
        aria-label={ariaLabel}
        aria-describedby={field.describedBy}
        aria-invalid={field.invalid || undefined}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onCheckedChange(e.target.checked)}
        className={cn(
          'peer size-5 rounded-md m-0 cursor-pointer appearance-none border border-border bg-card transition-colors checked:border-accent-strong checked:bg-accent-strong focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
          field.invalid && 'border-danger',
        )}
      />
      <Check
        aria-hidden="true"
        strokeWidth={3}
        className="size-3.5 text-white inset-0 pointer-events-none absolute m-auto opacity-0 peer-checked:opacity-100"
      />
    </span>
  )
  if (label === undefined) return <span className={cn('inline-flex', className)}>{box}</span>
  return (
    <label
      className={cn(
        'min-h-11 gap-3 py-2 text-sm flex cursor-pointer items-start',
        disabled && 'cursor-not-allowed opacity-60',
        className,
      )}
    >
      <span className="mt-0.5 flex">{box}</span>
      <span className="min-w-0">
        <span className="font-medium block text-foreground">{label}</span>
        {description !== undefined && <span className="text-xs block text-muted">{description}</span>}
      </span>
    </label>
  )
}
