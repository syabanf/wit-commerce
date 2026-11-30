import { cn } from '../lib/cn'
import { AVATAR_PAIRS } from '../lib/palette'

const sizes = {
  xs: 'size-6 text-[0.5625rem]',
  sm: 'size-7 text-[0.625rem]',
  md: 'size-9 text-xs',
  lg: 'size-12 text-sm',
  xl: 'size-20 text-2xl',
} as const

type AvatarSize = keyof typeof sizes

/**
 * The pop pair for a person. A stored colour from the WIT pop set is kept; any other stored colour
 * (older seeds used a muted olive, teal and purple set) maps to a pop pair by its own value, so the
 * same person keeps the same avatar everywhere.
 */
function pairFor(name: string, color?: string): { fill: string; text: string } {
  const stored = color?.toLowerCase()
  const own = AVATAR_PAIRS.find((pair) => pair.fill === stored)
  if (own) return own
  let hash = 0
  for (const char of stored ?? name) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0
  return AVATAR_PAIRS[hash % AVATAR_PAIRS.length]!
}

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toUpperCase()
}

export type AvatarProps = {
  name: string
  color?: string
  size?: AvatarSize
  ring?: boolean
  className?: string
}

export function Avatar({ name, color, size = 'md', ring = false, className }: AvatarProps) {
  const pair = pairFor(name, color)
  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      style={{ backgroundColor: pair.fill, color: pair.text }}
      className={cn(
        'font-semibold inline-flex shrink-0 items-center justify-center rounded-full leading-none select-none',
        sizes[size],
        ring && 'shadow-card ring-4 ring-card',
        className,
      )}
    >
      <span aria-hidden="true">{initialsOf(name)}</span>
    </span>
  )
}

export type AvatarStackProps = {
  people: { name: string; color?: string }[]
  max?: number
  size?: 'xs' | 'sm' | 'md'
  className?: string
}

export function AvatarStack({ people, max = 4, size = 'sm', className }: AvatarStackProps) {
  const shown = people.slice(0, max)
  const extra = people.length - shown.length
  return (
    <div className={cn('-space-x-2 flex items-center', className)}>
      {shown.map((person, index) => (
        <Avatar
          key={`${person.name}-${index}`}
          name={person.name}
          color={person.color}
          size={size}
          className="ring-2 ring-card"
        />
      ))}
      {extra > 0 && (
        <span
          className={cn(
            'font-semibold inline-flex shrink-0 items-center justify-center rounded-full bg-surface leading-none text-body ring-2 ring-card',
            sizes[size],
          )}
        >
          +{extra}
        </span>
      )}
    </div>
  )
}
