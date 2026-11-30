import { ConfirmDialog } from '@rc/ui'
import { useEffect } from 'react'
import { useBlocker } from 'react-router'

/**
 * Asks before the person leaves a page form with unsaved changes: a confirm for links inside the
 * console, the browser's own prompt for a reload or a closed tab.
 */
export function LeaveGuard({ when, what = 'your changes' }: { when: boolean; what?: string }) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => when && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!when) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [when])

  return (
    <ConfirmDialog
      open={blocker.state === 'blocked'}
      onOpenChange={(open) => {
        if (!open && blocker.state === 'blocked') blocker.reset()
      }}
      title="Leave without saving?"
      description={`You have not saved ${what}. Leaving now drops them.`}
      confirmLabel="Leave page"
      cancelLabel="Keep editing"
      destructive
      onConfirm={() => blocker.state === 'blocked' && blocker.proceed()}
    />
  )
}
