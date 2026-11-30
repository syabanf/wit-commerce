import { DEFAULT_RETURN_WINDOW_DAYS, LEGAL_RETURN_WORKING_DAYS, returnWindowDays } from '@rc/fixtures'
import type { ShopperEmailKind, StoreLanguage } from '@rc/types'
import { SHOPPER_EMAIL_KINDS, SHOPPER_EMAIL_LABEL, STORE_LANGUAGES, STORE_LANGUAGE_LABEL } from '@rc/types'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  FormSection,
  Input,
  NativeSelect,
  SwitchField,
  toast,
} from '@rc/ui'
import { useState } from 'react'
import { useAuth } from '../../auth/auth'
import { LeaveGuard } from '../../components/LeaveGuard'
import { useScoped } from '../../state/scoped'

const LANGUAGE_OPTIONS = STORE_LANGUAGES.map((value) => ({ value, label: STORE_LANGUAGE_LABEL[value] }))

/** How long shoppers may ask for a return, which emails the store sends them, and in which language. */
export function ShopSettingsCard() {
  const { tenant } = useScoped()
  const days = returnWindowDays(tenant)
  const off = tenant.shopperEmailsOff ?? []
  const language = tenant.storeLanguage ?? 'id'
  // The draft restarts when the tenant switches or its saved settings change.
  return (
    <ShopSettingsEditor
      key={`${tenant.id}:${days}:${off.join()}:${language}`}
      savedDays={days}
      savedOff={off}
      savedLanguage={language}
    />
  )
}

function ShopSettingsEditor({
  savedDays,
  savedOff,
  savedLanguage,
}: {
  savedDays: number
  savedOff: ShopperEmailKind[]
  savedLanguage: StoreLanguage
}) {
  const s = useScoped()
  const { can } = useAuth()
  const canManage = can('brand.manage')
  const [days, setDays] = useState(String(savedDays))
  const [off, setOff] = useState<ShopperEmailKind[]>(savedOff)
  const [language, setLanguage] = useState(savedLanguage)
  const [saving, setSaving] = useState(false)
  const value = Number(days)
  // PP 80/2019 Pasal 69(1): a window may not undercut the legal floor; 0 turns change of mind off.
  const invalid =
    days === '' ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > 90 ||
    (value > 0 && value < LEGAL_RETURN_WORKING_DAYS)
  const [tried, setTried] = useState(false)
  const dirty = value !== savedDays || off.join() !== savedOff.join() || language !== savedLanguage

  const toggle = (kind: ShopperEmailKind, on: boolean) =>
    setOff((list) => SHOPPER_EMAIL_KINDS.filter((k) => (k === kind ? !on : list.includes(k))))
  const save = async () => {
    setTried(true)
    if (invalid) return
    setSaving(true)
    try {
      await s.dispatchAsync({
        type: 'tenants/setShopSettings',
        tenantId: s.tenantId,
        returnWindowDays: value,
        shopperEmailsOff: off,
        storeLanguage: language,
      })
      toast('Shop settings saved', {
        tone: 'success',
        description: value
          ? `Shoppers can ask for a return within ${value} days of delivery.`
          : 'Change-of-mind returns go by message. Damaged, wrong, late, defective or expired items still come back within 2 working days.',
      })
    } catch (err) {
      toast('Not saved', { tone: 'danger', description: (err as Error).message })
    }
    setSaving(false)
  }

  return (
    <Card>
      <LeaveGuard when={canManage && dirty} what="the shop settings" />
      <CardHeader>
        <CardTitle>Returns, shopper emails and language</CardTitle>
        <CardDescription>
          Shoppers ask for a return from their order page within the window. Whatever you set, damaged, wrong,
          late, defective or expired items can come back for at least 2 working days after delivery, and the
          store pays their return shipping (PP 80/2019 Pasal 69). Emails go out only when the platform has
          email set up and the shopper gave an address.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <FormField
          label="Return window in days"
          hint={`0 turns change-of-mind and fit returns off. ${DEFAULT_RETURN_WINDOW_DAYS} unless you change it.`}
          error={
            tried && invalid
              ? `Enter 0, or a whole number from ${LEGAL_RETURN_WORKING_DAYS} to 90.`
              : undefined
          }
          htmlFor="return-window"
        >
          <Input
            id="return-window"
            variant="soft"
            inputMode="numeric"
            className="max-w-40"
            inputClassName="tabular-nums"
            suffix="days"
            readOnly={!canManage}
            value={days}
            onChange={(e) => setDays(e.target.value.replace(/[^\d]/g, ''))}
          />
        </FormField>
        <FormField
          label="Store language"
          hint="Shoppers see the store and get its emails in this language, and can switch it in the footer. Indonesian law (PP 80/2019 Pasal 55) asks for Bahasa Indonesia with Indonesian shoppers."
          htmlFor="store-language"
        >
          <NativeSelect
            id="store-language"
            variant="soft"
            className="max-w-64"
            disabled={!canManage}
            options={LANGUAGE_OPTIONS}
            value={language}
            onChange={(e) => setLanguage(e.target.value as StoreLanguage)}
          />
        </FormField>
        <FormSection
          title="Shopper emails"
          description="Switch off an email your store sends some other way."
        >
          {SHOPPER_EMAIL_KINDS.map((kind) => (
            <SwitchField
              key={kind}
              label={SHOPPER_EMAIL_LABEL[kind]}
              disabled={!canManage}
              checked={!off.includes(kind)}
              onCheckedChange={(on) => toggle(kind, on)}
            />
          ))}
        </FormSection>
        {canManage ? (
          <div className="gap-2 flex justify-end">
            <Button
              variant="outline"
              disabled={!dirty || saving}
              onClick={() => {
                setDays(String(savedDays))
                setOff(savedOff)
                setLanguage(savedLanguage)
                setTried(false)
              }}
            >
              Reset
            </Button>
            <Button loading={saving} disabled={!dirty} onClick={save}>
              Save shop settings
            </Button>
          </div>
        ) : (
          <p className="text-xs text-muted">Your role cannot change these settings.</p>
        )}
      </CardContent>
    </Card>
  )
}
