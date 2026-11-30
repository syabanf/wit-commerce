import { type ChangeEvent, useLayoutEffect, useRef } from 'react'
import { cn } from '../lib/cn'
import { Input, type InputProps } from './input'

/** 2499000 → "2.499.000", the Indonesian grouping the rest of the app prints. */
export function groupDigits(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export type NumberInputProps = Omit<InputProps, 'value' | 'onChange' | 'type' | 'inputMode'> & {
  /** The plain digits ("2499000"), or "" when empty. */
  value: string
  onValueChange: (digits: string) => void
  /** Longest number accepted, in digits. */
  maxDigits?: number
}

/**
 * A whole-number field that shows thousands separators while the person types and hands back plain
 * digits, so a form keeps the same string state it had with a bare Input. The caret stays beside the
 * digit it was next to as dots appear and disappear.
 */
export function NumberInput({
  value,
  onValueChange,
  maxDigits = 15,
  inputClassName,
  ...props
}: NumberInputProps) {
  const ref = useRef<HTMLInputElement>(null)
  const caret = useRef<number | null>(null)
  const shown = groupDigits(value)

  useLayoutEffect(() => {
    const el = ref.current
    const digitsBefore = caret.current
    caret.current = null
    if (digitsBefore === null || !el || document.activeElement !== el) return
    let pos = 0
    for (let left = digitsBefore; pos < shown.length && left > 0; pos++) {
      if (/\d/.test(shown[pos]!)) left--
    }
    el.setSelectionRange(pos, pos)
  })

  const change = (e: ChangeEvent<HTMLInputElement>) => {
    const el = e.target
    const at = el.selectionStart ?? el.value.length
    let before = el.value.slice(0, at).replace(/\D/g, '')
    let digits = el.value.replace(/\D/g, '')
    // Backspace over a dot removes nothing; take the digit before it instead.
    if (digits === value && el.value.length < shown.length && before.length > 0) {
      digits = digits.slice(0, before.length - 1) + digits.slice(before.length)
      before = before.slice(0, -1)
    }
    const trimmed = digits.replace(/^0+(?=\d)/, '').slice(0, maxDigits)
    caret.current = Math.max(0, before.length - (digits.length - digits.replace(/^0+(?=\d)/, '').length))
    onValueChange(trimmed)
  }

  return (
    <Input
      ref={ref}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={shown}
      onChange={change}
      inputClassName={cn('tabular-nums', inputClassName)}
      {...props}
    />
  )
}

/** A rupiah amount: NumberInput with "Rp" in front. */
export function MoneyInput(props: NumberInputProps) {
  return <NumberInput prefix="Rp" {...props} />
}
