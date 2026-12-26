import { STOREFRONT_THEME_LABEL } from '@rc/types'
import type { ThemeModule } from '../types'
import { Cart } from './Cart'
import { Home } from './Home'
import { Layout } from './Layout'
import { Listing } from './Listing'
import { Product } from './Product'
import { ProductGrid } from './ProductCard'
import { Sections } from './Sections'

/** Theme 3 · Lookbook: shoppable looks on a hanging rail, every piece on one sideways rail, serif display. */
export const theme3: ThemeModule = {
  id: 'theme3',
  name: STOREFRONT_THEME_LABEL.theme3,
  Layout,
  Home,
  Listing,
  Product,
  Cart,
  ProductGrid,
  Sections,
  assistant: 'hairline',
}
