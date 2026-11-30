import assert from 'node:assert/strict'
import { test } from 'node:test'
import { complaintBlocker, seedState } from '@rc/fixtures'
import type { Order, PaymentType } from '@rc/types'
import {
  CITIES,
  CITY_PROVINCE,
  citiesByProvince,
  complaintFieldErrors,
  formatPhone,
  nationalNumber,
  paymentChoices,
  paymentFieldErrors,
  paymentOrderProblem,
  phoneOk,
  postalCodeOk,
} from '../src/lib/fields'

test('an Indonesian phone reads the same with 08, 62, +62 or +62 0', () => {
  for (const raw of [
    '081234567890',
    '0812 3456 7890',
    '0812-3456-7890',
    '+62 812 3456 7890',
    '+62 812-3456-7890',
    '6281234567890',
    '+62 0812 3456 7890',
    '(0812) 3456.7890',
    ' 812 3456 7890 ',
  ])
    assert.equal(nationalNumber(raw), '81234567890', raw)
  assert.equal(nationalNumber('021 555 1234'), '215551234')
})

test('a phone that cannot be Indonesian is refused by the normaliser', () => {
  for (const raw of ['', '0812', '08123', '+1 415 555 0100', '0812 3456 7890 1234', 'call me', '0812abc4567'])
    assert.equal(nationalNumber(raw), null, raw)
})

test('a phone is written as +62 with groups, and anything else stays as typed', () => {
  assert.equal(formatPhone('081234567890'), '+62 812-3456-7890')
  assert.equal(formatPhone('+6281234567'), '+62 812-3456-7')
  assert.equal(formatPhone('0215551234'), '+62 215551234')
  assert.equal(formatPhone('  +1 415 555 0100 '), '+1 415 555 0100')
  // Formatting twice changes nothing.
  assert.equal(formatPhone(formatPhone('0812 3456 7890')), '+62 812-3456-7890')
})

test('a courier phone is Indonesian, or abroad with its + code', () => {
  assert.ok(phoneOk('0812 3456 7890'))
  assert.ok(phoneOk('+62 812-3456-7890'))
  assert.ok(phoneOk('+1 415 555 0100'))
  assert.ok(!phoneOk('415 555 0100 99 88'))
  assert.ok(!phoneOk('12345'))
  // The formatted phone still passes the complaint rule's 8 to 15 digits.
  const contact = { name: 'Rina', email: '', phone: formatPhone('081234567890') }
  assert.equal(
    complaintBlocker({ subject: 'Wrong size', message: 'The shoes are too small.', contact }),
    null,
  )
})

test('postcodes have five digits and never start with 0', () => {
  assert.ok(postalCodeOk('12920'))
  assert.ok(postalCodeOk(' 80361 '))
  for (const raw of ['', '1292', '129201', '02920', '12a20']) assert.ok(!postalCodeOk(raw), raw)
})

test('every delivery city has a province, and grouping keeps every city once', () => {
  for (const city of CITIES) assert.ok(CITY_PROVINCE[city], city)
  const groups = citiesByProvince(CITIES)
  assert.deepEqual(groups.flatMap(([, cities]) => cities).sort(), [...CITIES].sort())
  assert.deepEqual(groups.find(([p]) => p === 'Jawa Barat')?.[1], ['Bekasi', 'Depok', 'Bogor', 'Bandung'])
  assert.deepEqual(citiesByProvince(['Atlantis']), [['Atlantis', ['Atlantis']]])
})

const type = (id: string, over: Partial<PaymentType>): PaymentType => ({
  id,
  tenantId: 'ten-x',
  name: id,
  method: 'qris',
  provider: 'Test',
  enabled: true,
  feePercent: 0,
  feeFixed: 0,
  minAmount: 0,
  maxAmount: null,
  instructions: '',
  sort: 0,
  ...over,
})

test('payment choices keep the store order and say which limit rules a type out', () => {
  const types = [
    type('cod', { method: 'cod', maxAmount: 2_000_000, sort: 3 }),
    type('qris', { sort: 1 }),
    type('later', { method: 'paylater', minAmount: 100_000, sort: 2 }),
    type('off', { enabled: false, sort: 0 }),
  ]
  const big = paymentChoices(types, 4_297_000)
  assert.deepEqual(
    big.map((c) => [c.type.id, c.block]),
    [
      ['qris', null],
      ['later', null],
      ['cod', { kind: 'max', amount: 2_000_000 }],
    ],
  )
  const small = paymentChoices(types, 50_000)
  assert.deepEqual(small.find((c) => c.type.id === 'later')?.block, { kind: 'min', amount: 100_000 })
  assert.equal(small.find((c) => c.type.id === 'cod')?.block, null)
})

test('a complaint marks each field with the shared rule sentence', () => {
  const blank = complaintFieldErrors({ subject: '', message: '', name: '', email: '', phone: '' })
  assert.deepEqual(blank, {
    subject: 'Give your complaint a subject of 3 to 120 characters.',
    message: 'Describe the problem in 10 to 2000 characters.',
    name: 'Enter your name, up to 80 characters.',
    email: 'Leave an email or a phone number so we can reply.',
  })
  assert.deepEqual(
    complaintFieldErrors({
      subject: 'Late',
      message: 'My parcel is late.',
      name: 'Rina',
      email: 'rina@',
      phone: '12',
    }),
    { email: 'Enter an email such as you@example.com.', phone: 'Enter a phone number of 8 to 15 digits.' },
  )
  const fine = {
    subject: 'Late',
    message: 'My parcel is late.',
    name: 'Rina',
    email: '',
    phone: '0812 3456 7890',
  }
  assert.deepEqual(complaintFieldErrors(fine), {})
  assert.equal(complaintBlocker({ subject: fine.subject, message: fine.message, contact: fine }), null)
})

test('a payment confirmation marks each field, and an order that takes none marks no field', () => {
  const state = seedState()
  const base = state.orders.find((o) => o.paymentMethod !== 'cod')!
  const waiting: Order = {
    ...base,
    status: 'confirmed',
    paymentStatus: 'pending',
    paymentConfirmation: undefined,
  }
  assert.equal(paymentOrderProblem(waiting), null)
  assert.deepEqual(
    paymentFieldErrors(waiting, { amount: 0, channel: ' ', senderName: '', transferredAt: '' }),
    {
      amount: 'Enter the amount you sent.',
      channel: 'Enter the bank or wallet you paid from.',
      senderName: 'Enter the name on the account you paid from.',
      transferredAt: 'Enter when you sent the money.',
    },
  )
  assert.deepEqual(
    paymentFieldErrors(waiting, {
      amount: 100,
      channel: 'BCA',
      senderName: 'Rina',
      transferredAt: '2026-11-30T10:00',
    }),
    {},
  )
  const cod: Order = { ...waiting, paymentMethod: 'cod' }
  assert.equal(paymentOrderProblem(cod), 'Cash on delivery is paid to the courier.')
  assert.deepEqual(paymentFieldErrors(cod, { amount: 0, channel: '', senderName: '', transferredAt: '' }), {})
})
