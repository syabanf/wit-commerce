import { createContext, useContext, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, Lock } from 'lucide-react'
import { cn } from '../lib/cn'
import { Button } from './button'
import { ProgressBar } from './progress'

export type SetupStep = { key: string; label: string; hint?: string }

type Progress = { step: number; total: number; label: string }

const WizardProgressContext = createContext<Progress | null>(null)

export type SetupFrameProps = {
  /** The product or client mark, drawn for an ink background. */
  brand: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  intro?: ReactNode
  footnote?: ReactNode
  steps: readonly SetupStep[]
  /** The active step, from 1. */
  step: number
  /** How many steps are finished. */
  done: number
  onSelect?: (step: number) => void
  canSelect?: (step: number) => boolean
  /** A slot in the panel foot (on phones beside the title), such as "Finish later". */
  action?: ReactNode
  /** A line under the frame, such as a sign-in link. */
  below?: ReactNode
  children: ReactNode
}

/**
 * The two-panel wizard frame: an ink panel with the mark, the intro and the step list, and the
 * active step on the right. On phones the step list folds into a segmented strip and a live line.
 */
export function SetupFrame({
  brand,
  title,
  subtitle,
  intro,
  footnote,
  steps,
  step,
  done,
  onSelect,
  canSelect,
  action,
  below,
  children,
}: SetupFrameProps) {
  const current = steps[step - 1]
  return (
    <div className="p-3 md:p-6 min-h-[var(--admin-viewport-height,100dvh)] bg-surface">
      <div className="max-w-6xl md:grid-cols-[15.5rem_minmax(0,1fr)] lg:grid-cols-[18rem_minmax(0,1fr)] md:h-[min(52rem,calc(var(--admin-viewport-height,100dvh)-3rem))] md:grid mx-auto flex flex-col overflow-clip rounded-card bg-card shadow-float">
        <aside className="p-4 sm:p-5 md:p-6 relative isolate flex flex-col overflow-hidden bg-ink text-on-ink">
          <div
            aria-hidden="true"
            className="-bottom-24 -left-24 size-72 blur-3xl pointer-events-none absolute -z-10 rounded-full bg-accent/30"
          />
          <div className="gap-3 flex items-start justify-between">
            <div className="min-w-0">
              {brand}
              <p className="mt-3 font-bold tracking-tight text-[0.9375rem]">{title}</p>
              {subtitle !== undefined && <p className="text-[0.6875rem] text-on-ink-muted">{subtitle}</p>}
            </div>
            {action !== undefined && <div className="md:hidden shrink-0">{action}</div>}
          </div>
          {intro !== undefined && <p className="mt-4 text-sm md:block hidden text-on-ink-muted">{intro}</p>}

          <div className="mt-4 md:hidden">
            <div className="gap-1 flex" aria-hidden="true">
              {steps.map((s, i) => (
                <span
                  key={s.key}
                  className={cn(
                    'h-1.5 flex-1 rounded-full',
                    i + 1 === step ? 'bg-accent' : i < done ? 'bg-white/60' : 'bg-white/15',
                  )}
                />
              ))}
            </div>
            <p aria-live="polite" className="mt-2 text-xs font-semibold text-on-ink-muted">
              Step {step} of {steps.length}
              {current ? `: ${current.label}` : ''}
            </p>
          </div>

          <ol aria-label="Setup steps" className="mt-8 md:block hidden">
            {steps.map((s, i) => {
              const n = i + 1
              const state = n === step ? 'active' : i < done ? 'done' : 'upcoming'
              const selectable = onSelect !== undefined && n !== step && (canSelect?.(n) ?? true)
              const body = (
                <>
                  <span
                    className={cn(
                      'size-8 text-xs font-bold relative z-10 flex shrink-0 items-center justify-center rounded-full',
                      state === 'active' && 'text-white bg-accent-strong ring-4 ring-accent/25',
                      state === 'done' && 'bg-white text-ink',
                      state === 'upcoming' && 'border-white/20 border text-on-ink-muted',
                    )}
                  >
                    {state === 'done' ? <Check aria-hidden="true" className="size-4" /> : n}
                  </span>
                  <span className="pt-1 min-w-0">
                    <span className="text-sm font-semibold block">{s.label}</span>
                    {s.hint !== undefined && (
                      <span className="block text-[0.6875rem] text-on-ink-muted">{s.hint}</span>
                    )}
                  </span>
                </>
              )
              return (
                <li key={s.key} className="relative">
                  {n < steps.length && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        'left-6 top-10 -bottom-2 absolute w-px -translate-x-1/2',
                        i < done ? 'bg-accent/60' : 'bg-white/15',
                      )}
                    />
                  )}
                  {onSelect !== undefined ? (
                    <button
                      type="button"
                      disabled={!selectable && n !== step}
                      aria-current={n === step ? 'step' : undefined}
                      onClick={() => selectable && onSelect(n)}
                      className={cn(
                        'gap-3 rounded-2xl p-2 focus-visible:ring-white/60 flex w-full items-start text-left transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed',
                        state === 'active' ? 'bg-white/10' : selectable && 'hover:bg-white/10',
                      )}
                    >
                      {body}
                    </button>
                  ) : (
                    <div
                      aria-current={n === step ? 'step' : undefined}
                      className={cn(
                        'gap-3 rounded-2xl p-2 flex items-start',
                        state === 'active' && 'bg-white/10',
                      )}
                    >
                      {body}
                    </div>
                  )}
                  {n < steps.length && <span aria-hidden="true" className="h-2 block" />}
                </li>
              )
            })}
          </ol>

          {(footnote !== undefined || action !== undefined) && (
            <div className="pt-8 gap-3 md:flex md:flex-col mt-auto hidden">
              {footnote !== undefined && (
                <p className="gap-2 text-xs flex items-start text-on-ink-muted">
                  <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                  <span>{footnote}</span>
                </p>
              )}
              {action}
            </div>
          )}
        </aside>
        <WizardProgressContext value={{ step, total: steps.length, label: current?.label ?? '' }}>
          <div className="min-h-0 min-w-0 flex flex-col">{children}</div>
        </WizardProgressContext>
      </div>
      {below !== undefined && <div className="mt-4 max-w-6xl px-1 mx-auto">{below}</div>}
    </div>
  )
}

export type StepShellProps = {
  title: string
  description?: ReactNode
  /** Back to the previous step; omit on the first step. */
  back?: () => void
  /** Validate, save and advance. Throw to stay on the step; the caller shows why. */
  onNext: () => unknown
  nextLabel?: string
  /** Hold Next and Back while something else runs, such as a submit the frame did not start. */
  busy?: boolean
  children: ReactNode
}

/**
 * One step of a wizard: kicker, the page's one h1 with the accent period, the form, and a sticky
 * foot with progress, Back and a single-flight Next.
 */
export function StepShell({
  title,
  description,
  back,
  onNext,
  nextLabel = 'Next',
  busy = false,
  children,
}: StepShellProps) {
  const progress = useContext(WizardProgressContext)
  const step = progress?.step ?? 1
  const total = progress?.total ?? 1
  const fraction = (step - 1) / total
  const endsInMark = /[?.!]$/.test(title)
  // Enter in a field clicks the submit button, which runs the same single-flight Next.
  return (
    <form noValidate onSubmit={(e) => e.preventDefault()} className="min-h-0 flex flex-1 flex-col">
      <div className="p-4 sm:p-8 lg:px-10 space-y-6 md:overflow-y-auto @container flex-1">
        <header>
          <p className="font-semibold tracking-wider text-[0.6875rem] text-muted uppercase">
            Step {step} of {total}
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            {title}
            {!endsInMark && <span className="text-accent">.</span>}
          </h1>
          {description !== undefined && <p className="mt-1 text-sm text-muted">{description}</p>}
        </header>
        {children}
      </div>
      <div className="px-4 py-3 sm:px-8 bottom-0 backdrop-blur sticky z-10 border-t border-border bg-card/95">
        <div className="gap-3 flex items-center">
          <div className="gap-3 sm:flex hidden flex-1 items-center">
            <ProgressBar
              value={fraction}
              size="sm"
              className="max-w-56"
              aria-label={`${Math.round(fraction * 100)}% done`}
            />
            <span className="text-xs text-muted tabular-nums">{Math.round(fraction * 100)}%</span>
          </div>
          <div className="gap-2 sm:flex-none flex flex-1 items-center">
            {back !== undefined && (
              <Button
                type="button"
                variant="ghost"
                size="lg"
                className="sm:flex-none sm:h-10 sm:px-4 sm:text-sm flex-1"
                onClick={back}
                disabled={busy}
              >
                <ArrowLeft />
                Back
              </Button>
            )}
            <Button
              type="submit"
              size="lg"
              singleFlight
              loading={busy}
              className="sm:flex-none sm:h-10 sm:px-4 sm:text-sm flex-[2]"
              onClick={(e) => {
                e.preventDefault()
                return onNext()
              }}
            >
              {nextLabel}
              <ArrowRight />
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}
