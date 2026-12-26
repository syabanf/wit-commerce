import { photoUrl, productPhoto } from '@rc/fixtures'
import type { Product } from '@rc/types'
import { cn } from '@rc/ui'
import { useId } from 'react'
import { ProductImage } from '../../components/product'
import type { ScaleValue } from './looks'

/** A drawn hanger: a hook that sits on the rail and the two shoulders a piece hangs from. */
export function Hanger({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 40"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('h-10 w-[120px]', className)}
    >
      <path d="M60 20v-6c0-3.5 6-4.5 6-9 0-2.5-2-4-4.5-4S57 2.5 57 4.5" />
      <path d="M60 20 14 37.5c-1.6.6-1.2 2.5.5 2.5h91c1.7 0 2.1-1.9.5-2.5Z" />
    </svg>
  )
}

const WIDTH = { sm: 320, md: 480, lg: 960 } as const

/**
 * A product photo hung as a print: a light card, the photo contained at the card's ratio, so every
 * piece on a rail has the same height whatever the photo's background.
 */
export function PieceImage({
  product,
  size = 'md',
  ratio = 1.25,
  className,
  eager,
}: {
  product: Pick<Product, 'id' | 'name' | 'imageUrl'>
  size?: keyof typeof WIDTH
  /** Height over width. */
  ratio?: number
  className?: string
  eager?: boolean
}) {
  const photo = productPhoto(product.id)
  const url = product.imageUrl || (photo && photoUrl(photo, WIDTH[size], ratio))
  return (
    <div
      className={cn('lb-paper p-2 relative overflow-hidden rounded-[2px]', className)}
      style={{ aspectRatio: `1 / ${ratio}` }}
    >
      {url ? (
        <img
          src={url}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          className="size-full object-contain select-none"
        />
      ) : (
        <ProductImage product={product} size={size} className="size-full" />
      )}
    </div>
  )
}

/**
 * An option drawn as a small scale: value labels over tick marks on a thin line, with a marker under
 * the chosen value. The values are native radios, so arrow keys move along the scale.
 */
export function SizeScale({
  legend,
  values,
  onSelect,
  soldOutLabel,
}: {
  legend: string
  values: ScaleValue[]
  onSelect: (value: string) => void
  soldOutLabel: (value: string) => string
}) {
  const name = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div
        className="relative grid after:absolute after:inset-x-0 after:bottom-2 after:h-px after:bg-[var(--sf-line)]"
        style={{ gridTemplateColumns: `repeat(${values.length}, minmax(0, 1fr))` }}
      >
        {values.map((v) => (
          <label
            key={v.value}
            className={cn(
              'min-h-11 min-w-0 relative flex cursor-pointer flex-col items-center justify-between pb-0.5 rounded-sm',
              'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--sf-primary)]',
              !v.available && 'cursor-not-allowed',
            )}
          >
            <input
              type="radio"
              name={name}
              value={v.value}
              checked={v.selected}
              disabled={!v.available}
              onChange={() => onSelect(v.value)}
              aria-label={v.available ? v.value : soldOutLabel(v.value)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={cn(
                'pt-1 text-[11px] leading-tight max-w-full truncate tabular-nums',
                v.selected ? 'font-bold text-[color:var(--sf-text)]' : 'text-[color:var(--sf-muted)]',
                !v.available && 'line-through opacity-50',
              )}
            >
              {v.value}
            </span>
            <span aria-hidden="true" className="relative z-10 flex h-3 items-end">
              {v.selected ? (
                <span className="size-2.5 mb-px rounded-full bg-[var(--sf-primary)] ring-2 ring-[var(--sf-bg)]" />
              ) : (
                <span className="h-1.5 w-px mb-1 bg-[color:var(--sf-muted)]" />
              )}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
