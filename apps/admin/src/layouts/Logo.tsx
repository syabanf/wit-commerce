import { cn } from '@rc/ui'

const BASE = import.meta.env.BASE_URL

/** The RedCommerce logo: dark lettering on light surfaces, white lettering on ink ones. */
export function RedCommerceLogo({ onDark, className }: { onDark?: boolean; className?: string }) {
  return (
    <img
      src={`${BASE}${onDark ? 'redcommerce-logo-white.png' : 'redcommerce-logo.png'}`}
      alt="RedCommerce"
      width={860}
      height={109}
      className={cn('h-6 w-auto', className)}
    />
  )
}

/** The RedCommerce mark alone, the R with the cart, for tight spots such as the collapsed rail. */
export function RedCommerceMark({ className }: { className?: string }) {
  return (
    <img
      src={`${BASE}redcommerce-mark.png`}
      alt="RedCommerce"
      width={240}
      height={111}
      className={cn('h-5 w-auto', className)}
    />
  )
}
