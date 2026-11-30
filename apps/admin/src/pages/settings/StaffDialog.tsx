import { ApiError, type IssuedStaff } from '@rc/api'
import { ROLE_LABEL, type Role, type User } from '@rc/types'
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Input,
  NativeSelect,
  toast,
} from '@rc/ui'
import { type FormEvent, useState } from 'react'
import { api } from '../../lib/api'
import { useStore } from '../../state/store'
import { useScoped } from '../../state/scoped'
import { ROLES } from './lib'

/** Adds a staff member, or edits one. A new person's temporary password goes to onIssued. */
export function StaffDialog({
  person,
  onClose,
  onIssued,
}: {
  person: User | null
  onClose: () => void
  onIssued: (issued: IssuedStaff) => void
}) {
  const s = useScoped()
  const { mergeUser } = useStore()
  const platform = s.user.role === 'platform_admin'
  const self = person?.id === s.user.id
  const [name, setName] = useState(person?.name ?? '')
  const [email, setEmail] = useState('')
  const [title, setTitle] = useState(person?.title ?? '')
  const [role, setRole] = useState<Role>(person?.role ?? 'marketing')
  const [tenantIds, setTenantIds] = useState<string[]>(person?.tenantIds ?? [s.tenant.id])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const brands = s.state.tenants.filter((t) => platform || s.user.tenantIds.includes(t.id))
  const roles = ROLES.filter((r) => platform || r !== 'platform_admin')

  const [tried, setTried] = useState(false)
  const errors = {
    name: !name.trim() ? 'Enter their full name.' : undefined,
    email:
      !person && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? 'Enter a valid work email.' : undefined,
    brands:
      role !== 'platform_admin' && !tenantIds.length ? 'Pick at least one brand they work on.' : undefined,
  }
  const show = (message: string | undefined) => (tried ? message : undefined)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    setBusy(true)
    setError('')
    const input = { name, title, role, tenantIds: role === 'platform_admin' ? [] : tenantIds }
    try {
      if (person) {
        const { user } = await api.staff.update(person.id, input)
        mergeUser(user)
        toast('Staff member updated', { tone: 'success', description: user.name })
      } else {
        const issued = await api.staff.create({ ...input, email })
        mergeUser(issued.user)
        onIssued(issued)
      }
      onClose()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'The server did not answer. Try again in a moment.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={(e) => void submit(e)} noValidate>
          <DialogHeader>
            <DialogTitle>{person ? `Edit ${person.name}` : 'Add staff'}</DialogTitle>
            <DialogDescription>
              {person
                ? 'The role decides which pages they see. Their email stays as it is.'
                : 'They get an email to choose a password, then see the pages their role allows.'}
            </DialogDescription>
          </DialogHeader>
          <div className="gap-4 sm:grid-cols-2 grid grid-cols-1">
            <FormField label="Full name" htmlFor="staff-name" required error={show(errors.name)}>
              <Input id="staff-name" value={name} onChange={(e) => setName(e.target.value)} />
            </FormField>
            {!person && (
              <FormField
                label="Work email"
                htmlFor="staff-email"
                required
                hint="It cannot change later."
                error={show(errors.email)}
              >
                <Input
                  id="staff-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </FormField>
            )}
            <FormField label="Job title" htmlFor="staff-title">
              <Input id="staff-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </FormField>
            <FormField
              label="Role"
              htmlFor="staff-role"
              hint={
                self
                  ? 'Another admin must change your own role and brands.'
                  : role === 'sales'
                    ? 'A sales agent also needs a seller profile in Sellers to use the seller app.'
                    : role === 'staff'
                      ? 'Employee area only: their own tasks and account, no back-office pages.'
                      : undefined
              }
            >
              <NativeSelect
                id="staff-role"
                value={role}
                disabled={self}
                onChange={(e) => setRole(e.target.value as Role)}
                options={roles.map((r) => ({
                  value: r,
                  label: r === 'staff' ? `${ROLE_LABEL[r]} (employee area only)` : ROLE_LABEL[r],
                }))}
              />
            </FormField>
            {role !== 'platform_admin' && (
              <fieldset
                className="sm:col-span-2"
                aria-describedby={show(errors.brands) ? 'staff-brands-error' : undefined}
              >
                <legend className="mb-1 text-sm font-medium">
                  Brands
                  <span aria-hidden="true" className="ml-0.5 text-accent">
                    *
                  </span>
                </legend>
                <div className="gap-x-4 sm:grid-cols-2 grid grid-cols-1">
                  {brands.map((t) => (
                    <Checkbox
                      key={t.id}
                      label={t.name}
                      disabled={self}
                      checked={tenantIds.includes(t.id)}
                      onCheckedChange={(checked) =>
                        setTenantIds((ids) => (checked ? [...ids, t.id] : ids.filter((id) => id !== t.id)))
                      }
                    />
                  ))}
                </div>
                {show(errors.brands) && (
                  <p id="staff-brands-error" className="mt-1 text-xs text-danger">
                    {errors.brands}
                  </p>
                )}
              </fieldset>
            )}
            {error && (
              <p role="alert" className="text-sm font-medium sm:col-span-2 text-danger">
                {error}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              {person ? 'Save changes' : 'Add staff'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
