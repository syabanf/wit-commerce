import {
  type PaymentConfirmationInput,
  availablePaymentTypes,
  complaintBlocker,
  paymentConfirmationBlocker,
} from '@rc/fixtures'
import type { Order, PaymentType } from '@rc/types'

// Pure helpers behind the shopper forms: phone and postcode checks, the province of each delivery city,
// payment choices with the reason one is off, and per-field errors from the shared refusal rules.

/**
 * The national number of an Indonesian phone, without the leading 0 or +62: "0812-3456-7890",
 * "+62 812 3456 7890" and "6281234567890" all give "81234567890". Null when it cannot be one.
 */
export function nationalNumber(raw: string): string | null {
  const text = raw.trim()
  if (!/^\+?[\d\s().-]+$/.test(text)) return null
  let digits = text.replace(/\D/g, '')
  if (text.startsWith('+')) {
    if (!digits.startsWith('62')) return null
    digits = digits.slice(2)
  } else if (digits.startsWith('62')) digits = digits.slice(2)
  // "0812…" at home, and the common "+62 0812…" mix of both.
  digits = digits.replace(/^0/, '')
  return /^[1-9]\d{7,11}$/.test(digits) ? digits : null
}

/** An Indonesian phone written one way, "+62 812-3456-7890"; anything else comes back trimmed. */
export function formatPhone(raw: string): string {
  const n = nationalNumber(raw)
  if (!n) return raw.trim()
  return n.startsWith('8') ? `+62 ${n.slice(0, 3)}-${n.slice(3, 7)}-${n.slice(7)}` : `+62 ${n}`
}

/** A phone a courier can call: an Indonesian number, or a number abroad written with its + code. */
export const phoneOk = (raw: string) =>
  nationalNumber(raw) !== null || /^\+[1-9][\d\s().-]{7,18}$/.test(raw.trim())

/** Indonesian postcodes have five digits and never start with 0. */
export const postalCodeOk = (raw: string) => /^[1-9]\d{4}$/.test(raw.trim())

/** The cities the store delivers to. */
export const CITIES = [
  'Jakarta',
  'Bekasi',
  'Tangerang',
  'Depok',
  'Bogor',
  'Bandung',
  'Semarang',
  'Yogyakarta',
  'Surabaya',
  'Malang',
  'Denpasar',
  'Medan',
  'Makassar',
] as const

/** The province of each delivery city, for the grouped city list. */
export const CITY_PROVINCE: Record<string, string> = {
  Jakarta: 'DKI Jakarta',
  Bekasi: 'Jawa Barat',
  Depok: 'Jawa Barat',
  Bogor: 'Jawa Barat',
  Bandung: 'Jawa Barat',
  Tangerang: 'Banten',
  Semarang: 'Jawa Tengah',
  Yogyakarta: 'DI Yogyakarta',
  Surabaya: 'Jawa Timur',
  Malang: 'Jawa Timur',
  Denpasar: 'Bali',
  Medan: 'Sumatera Utara',
  Makassar: 'Sulawesi Selatan',
}

/** Cities grouped by province in the order the cities come; a city without a province goes last on its own. */
export function citiesByProvince(cities: readonly string[]): [province: string, cities: string[]][] {
  const groups = new Map<string, string[]>()
  for (const city of cities) {
    const province = CITY_PROVINCE[city] ?? city
    groups.set(province, [...(groups.get(province) ?? []), city])
  }
  return [...groups]
}

export interface PaymentChoice {
  type: PaymentType
  /** Why the shopper cannot pick it for this amount: below its minimum or above its maximum. */
  block: { kind: 'min' | 'max'; amount: number } | null
}

/** Every enabled payment type in the store's order, with the limit that rules one out for `amount`. */
export function paymentChoices(types: readonly PaymentType[], amount: number): PaymentChoice[] {
  const open = new Set(availablePaymentTypes(types, amount).map((t) => t.id))
  return types
    .filter((t) => t.enabled)
    .sort((a, b) => a.sort - b.sort)
    .map((type) => ({
      type,
      block: open.has(type.id)
        ? null
        : amount < type.minAmount
          ? { kind: 'min', amount: type.minAmount }
          : { kind: 'max', amount: type.maxAmount ?? 0 },
    }))
}

/**
 * Runs a shared refusal rule once per field, with every other field valid, so each field gets the
 * rule's own sentence. A field whose patch is null is skipped.
 */
function problemsByField<I, K extends string>(
  check: (input: I) => string | null,
  valid: I,
  fields: Record<K, Partial<I> | null>,
): Partial<Record<K, string>> {
  const out: Partial<Record<K, string>> = {}
  for (const key of Object.keys(fields) as K[]) {
    const patch = fields[key]
    const why = patch && check({ ...valid, ...patch })
    if (why) out[key] = why
  }
  return out
}

export interface ComplaintFields {
  subject: string
  message: string
  name: string
  email: string
  phone: string
}

/** The complaint rule's English sentence for each field it refuses; an empty email and phone mark the email. */
export function complaintFieldErrors(f: ComplaintFields): Partial<Record<keyof ComplaintFields, string>> {
  const valid = {
    subject: 'Subject',
    message: 'Ten characters or more.',
    contact: { name: 'A', email: 'a@example.com', phone: '' },
  }
  const noContact = !f.email.trim() && !f.phone.trim()
  return problemsByField(complaintBlocker, valid, {
    subject: { subject: f.subject },
    message: { message: f.message },
    name: { contact: { ...valid.contact, name: f.name } },
    email: noContact || f.email.trim() ? { contact: { name: 'A', email: f.email, phone: '' } } : null,
    phone: f.phone.trim() ? { contact: { name: 'A', email: '', phone: f.phone } } : null,
  })
}

export type PaymentFields = Pick<
  PaymentConfirmationInput,
  'amount' | 'channel' | 'senderName' | 'transferredAt'
>

const VALID_PAYMENT: PaymentConfirmationInput = {
  amount: 1,
  channel: 'BCA',
  senderName: 'A',
  transferredAt: '2026-01-01T10:00',
}

/** Why the order takes no payment confirmation at all, whatever the shopper types; null when it does. */
export const paymentOrderProblem = (order: Order) => paymentConfirmationBlocker(order, VALID_PAYMENT)

/** The payment confirmation rule's English sentence for each field it refuses. */
export function paymentFieldErrors(
  order: Order,
  f: PaymentFields,
): Partial<Record<keyof PaymentFields, string>> {
  if (paymentOrderProblem(order)) return {}
  return problemsByField(
    (input: PaymentConfirmationInput) => paymentConfirmationBlocker(order, input),
    VALID_PAYMENT,
    {
      amount: { amount: f.amount },
      channel: { channel: f.channel },
      senderName: { senderName: f.senderName },
      transferredAt: { transferredAt: f.transferredAt },
    },
  )
}
