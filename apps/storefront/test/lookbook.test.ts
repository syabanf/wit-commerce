import assert from 'node:assert/strict'
import { test } from 'node:test'
import { seedState } from '../../../packages/fixtures/src/data.ts'
import { buildCatalog } from '../src/lib/catalog'
import {
  LOOK_PIECES,
  buildLooks,
  chooseValue,
  initialValues,
  lookable,
  pieceState,
  priceLook,
} from '../src/themes/theme3/looks'

const catalogOf = (subdomain: string) => {
  const state = seedState()
  return buildCatalog(state, state.tenants.find((t) => t.subdomain === subdomain)!)
}

test('looks lead with featured collections, two or three pieces a shopper can add, in a stable order', () => {
  const catalog = catalogOf('lari')
  const looks = buildLooks(catalog, [])
  assert.ok(looks.length >= 2)
  assert.deepEqual(
    looks.slice(0, 2).map((l) => l.source.kind),
    ['collection', 'collection'],
  )
  for (const look of looks) {
    assert.ok(look.pieces.length >= 2 && look.pieces.length <= LOOK_PIECES, look.title)
    assert.ok(look.pieces.every((p) => lookable(catalog, p)), look.title)
  }
  assert.deepEqual(
    buildLooks(catalog, []).map((l) => l.id),
    looks.map((l) => l.id),
  )
  const keys = looks.map((l) => l.pieces.map((p) => p.id).join('|'))
  assert.equal(new Set(keys).size, keys.length, 'no two looks hang the same pieces')
})

test('a store without collections gets looks from its categories, after page sections that name products', () => {
  const catalog = { ...catalogOf('aruna'), collections: [] }
  const looks = buildLooks(catalog, [])
  assert.ok(looks.length >= 2)
  assert.ok(looks.every((l) => l.source.kind === 'category'))

  const [a, b] = catalog.products.filter((p) => lookable(catalog, p))
  const section = {
    id: 'sec-1',
    kind: 'collection' as const,
    rule: 'optional' as const,
    hidden: false,
    headline: 'Weekend',
    body: 'Two pieces for Saturday.',
    productIds: [a!.id, b!.id],
    ctaLabel: '',
    imageUrl: 'https://example.com/look.jpg',
  }
  const withSection = buildLooks(catalog, [section], ['sample-photo'])
  assert.equal(withSection[0]!.title, 'Weekend')
  assert.deepEqual(withSection[0]!.photo, { src: 'https://example.com/look.jpg' })
  assert.deepEqual(withSection[1]!.photo, { id: 'sample-photo' })
})

test('a piece scales its size option and moves to an in-stock variant when a size needs another colour', () => {
  const catalog = catalogOf('lari')
  const shoe = catalog.products.find((p) => p.options.length === 2 && p.options.some((o) => o.name === 'Size'))!
  const values = initialValues(catalog, shoe)
  const state = pieceState(catalog, shoe, values)
  assert.equal(state.scale?.name, 'Size')
  assert.equal(state.fixed.length, 1)
  assert.ok(state.inStock)
  const size = state.scale!.values.find((v) => v.available && !v.selected)
  if (size) {
    const next = pieceState(catalog, shoe, chooseValue(catalog, shoe, values, 'Size', size.value))
    assert.equal(next.scale!.values.find((v) => v.selected)?.value, size.value)
    assert.ok(next.inStock)
  }
  const plain = catalog.products.find((p) => !p.options.length)!
  assert.equal(pieceState(catalog, plain, {}).scale, null)
})

test('a look shows a discount only when a running automatic promotion covers it', () => {
  const catalog = catalogOf('lari')
  const apparel = catalog.products.filter((p) => p.categoryId === 'cat-lari-apparel' && lookable(catalog, p))
  const lines = apparel.slice(0, 2).map((p) => ({
    productId: p.id,
    variantId: p.variants[0]!.id,
    qty: 1,
    modifiers: [],
  }))
  const promo = catalog.promotions.find((p) => p.trigger === 'automatic' && p.categoryIds.includes('cat-lari-apparel'))!
  const during = priceLook(catalog, lines, null, Date.parse(promo.startAt) + 1000)
  assert.ok(during.discount > 0)
  assert.ok(during.discounts.some((d) => d.promotionId === promo.id))
  const after = priceLook(catalog, lines, null, Date.parse(promo.endAt) + 86_400_000 * 400)
  assert.equal(after.discounts.some((d) => d.promotionId === promo.id), false)
})
