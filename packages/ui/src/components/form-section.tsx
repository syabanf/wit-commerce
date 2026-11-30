import { useId, type ReactNode } from 'react'
import { cn } from '../lib/cn'

export type FormSectionProps = {
  title: ReactNode
  description?: ReactNode
  /** Heading level: h3 inside dialogs and cards, h2 when the section sits on the page. */
  as?: 'h2' | 'h3'
  /** Two columns from `sm` (the default), or one column for long fields. */
  columns?: 1 | 2
  className?: string
  children: ReactNode
}

/** A titled group of fields in a form, on the shared grid: one column on phones, two from `sm`. */
export function FormSection({
  title,
  description,
  as: Heading = 'h3',
  columns = 2,
  className,
  children,
}: FormSectionProps) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={cn('min-w-0', className)}>
      <Heading id={id} className="text-sm font-semibold text-foreground">
        {title}
      </Heading>
      {description !== undefined && <p className="mt-1 text-xs text-muted">{description}</p>}
      <div className={cn('mt-3 gap-4 grid grid-cols-1', columns === 2 && 'sm:grid-cols-2')}>{children}</div>
    </section>
  )
}
