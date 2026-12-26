import { productPhoto } from '@rc/fixtures'
import type { Category, Collection, PageSection, Product, Variant } from '@rc/types'
import { type CartLine, cartTotals, lineKey } from '../../lib/cart'
import {
  type Catalog,
  collectionItems,
  featuredCollections,
  isBuyable,
  modifiersFor,
  popularCategories,
  productsIn,
  sortProducts,
  variantAvailable,
} from '../../lib/catalog'

/** Pieces a look hangs; the hero's rail is drawn for up to three. */
export const LOOK_PIECES = 3
const MAX_LOOKS = 6
/** Categories only top a store up to this many looks; collections and page sections come first. */
const CATEGORY_TOP_UP = 3

export type LookSource =
  | { kind: 'section'; section: PageSection }
  | { kind: 'collection'; collection: Collection }
  | { kind: 'category'; category: Category }

export interface Look {
  id: string
  title: string
  caption: string
  source: LookSource
  pieces: Product[]
  /** An uploaded image (src) wins over a sample photo id. */
  photo: { src?: string; id?: string }
}

/** A piece the shopper can add straight from a look: sold through the cart, in stock, no add-on to pick. */
export const lookable = (catalog: Catalog, product: Product) =>
  product.status === 'active' &&
  isBuyable(catalog, product) &&
  !modifiersFor(catalog, product.id).some((g) => g.required)

/**
 * The store's looks, built from data it already has: featured collections, then page sections that name
 * products, then its most viewed categories when it has fewer than three. Each look keeps the first
 * pieces a shopper can add, needs at least two, and never repeats another look's title or pieces. `lifestyle`
 * holds the store's sample lifestyle photos, used in order when a look has no uploaded image.
 */
export function buildLooks(
  catalog: Catalog,
  sections: readonly PageSection[],
  lifestyle: readonly string[] = [],
): Look[] {
  const named = (ids: readonly string[]) =>
    ids.map((id) => catalog.productMap.get(id)).filter((p): p is Product => !!p)
  const candidates: (Omit<Look, 'pieces' | 'photo'> & { products: Product[] })[] = []
  const add = (look: Omit<Look, 'pieces' | 'photo'>, products: Product[]) =>
    candidates.push({ ...look, products })
  for (const c of featuredCollections(catalog))
    add(
      { id: c.id, title: c.name, caption: c.description, source: { kind: 'collection', collection: c } },
      collectionItems(catalog, c),
    )
  for (const s of sections)
    if ((s.kind === 'featured_product' || s.kind === 'collection') && s.headline.trim() && s.productIds.length)
      add({ id: s.id, title: s.headline, caption: s.body, source: { kind: 'section', section: s } }, named(s.productIds))
  for (const c of popularCategories(catalog))
    add(
      { id: c.id, title: c.name, caption: c.description, source: { kind: 'category', category: c } },
      sortProducts(productsIn(catalog, c.id), 'best'),
    )

  const looks: Look[] = []
  const seen = new Set<string>()
  const titles = new Set<string>()
  for (const { products, ...look } of candidates) {
    if (looks.length >= MAX_LOOKS) break
    if (look.source.kind === 'category' && looks.length >= CATEGORY_TOP_UP) break
    const pieces = products.filter((p) => lookable(catalog, p)).slice(0, LOOK_PIECES)
    const key = pieces.map((p) => p.id).sort().join('|')
    const title = look.title.trim().toLowerCase()
    if (pieces.length < 2 || seen.has(key) || titles.has(title)) continue
    seen.add(key)
    titles.add(title)
    const upload = look.source.kind === 'section' ? look.source.section.imageUrl : undefined
    const sample = lifestyle.length ? lifestyle[looks.length % lifestyle.length] : undefined
    const first = pieces[0]!
    looks.push({
      ...look,
      pieces,
      photo: upload ? { src: upload } : sample ? { id: sample } : { src: first.imageUrl, id: productPhoto(first.id) },
    })
  }
  return looks
}

// --- one piece's choices ---

export interface ScaleValue {
  value: string
  /** Some in-stock variant carries this value. */
  available: boolean
  selected: boolean
}

export interface PieceState {
  /** The option drawn as a scale: Size when there is one, else the option with the most values. */
  scale: { name: string; values: ScaleValue[] } | null
  /** The other options, set from the chosen variant ("Colour: Volt"). */
  fixed: { name: string; value: string }[]
  variant: Variant | null
  /** The chosen variant is in stock. */
  inStock: boolean
}

const fits = (v: Variant, values: Record<string, string>) =>
  Object.entries(values).every(([k, val]) => v.optionValues[k] === val)

const variantInStock = (catalog: Catalog, product: Product, v: Variant) => {
  const n = variantAvailable(catalog, product, v.id)
  return n === null || n > 0
}

function scaleOption(product: Product) {
  return (
    product.options.find((o) => /size|ukuran/i.test(o.name)) ??
    [...product.options].sort((a, b) => b.values.length - a.values.length)[0] ??
    null
  )
}

/** The option values of the first in-stock variant, so a look opens on something the shopper can buy. */
export function initialValues(catalog: Catalog, product: Product): Record<string, string> {
  const v = product.variants.find((x) => variantInStock(catalog, product, x)) ?? product.variants[0]
  return { ...(v?.optionValues ?? {}) }
}

/**
 * Picks a value. When the other options have no stock with it, the piece moves to an in-stock variant
 * that carries the value, so a size on the scale is never a dead end.
 */
export function chooseValue(
  catalog: Catalog,
  product: Product,
  values: Record<string, string>,
  option: string,
  value: string,
): Record<string, string> {
  const next = { ...values, [option]: value }
  if (product.variants.some((v) => fits(v, next) && variantInStock(catalog, product, v))) return next
  const other = product.variants.find((v) => v.optionValues[option] === value && variantInStock(catalog, product, v))
  return other ? { ...other.optionValues } : next
}

export function pieceState(catalog: Catalog, product: Product, values: Record<string, string>): PieceState {
  const scale = scaleOption(product)
  const variant = product.options.length
    ? (product.variants.find((v) => fits(v, values)) ?? null)
    : (product.variants[0] ?? null)
  return {
    scale: scale && {
      name: scale.name,
      values: scale.values.map((value) => ({
        value,
        available: product.variants.some(
          (v) => v.optionValues[scale.name] === value && variantInStock(catalog, product, v),
        ),
        selected: values[scale.name] === value,
      })),
    },
    fixed: product.options
      .filter((o) => o.name !== scale?.name && values[o.name])
      .map((o) => ({ name: o.name, value: values[o.name]! })),
    variant,
    inStock: !!variant && variantInStock(catalog, product, variant),
  }
}

/**
 * The look's pieces priced together through the cart's own pricing engine, so a discount shows only
 * when one of the store's running automatic promotions covers the set.
 */
export function priceLook(
  catalog: Catalog,
  lines: Omit<CartLine, 'key'>[],
  sellerId: string | null,
  now: number,
) {
  const keyed = lines.map((l) => ({ ...l, key: lineKey(l.productId, l.variantId, l.modifiers) }))
  return cartTotals(catalog, { lines: keyed, voucher: null }, sellerId, now)
}
