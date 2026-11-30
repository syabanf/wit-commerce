import { fmtIdrShort } from '@rc/fixtures'
import type { LoyaltyConfig, LoyaltyTier } from '@rc/types'
import { BRAND } from '../../lib/brand'

/** Fill classes for tier bars and legends, lowest tier lightest. */
export const TIER_FILL: Record<LoyaltyTier, string> = {
  member: 'bg-chart-muted',
  silver: 'bg-silver',
  gold: 'bg-info',
  platinum: 'bg-ink',
}

/** The same tier colours for SVG charts, from the BRAND mirror. */
export const TIER_COLOR: Record<LoyaltyTier, string> = {
  member: BRAND.chartMuted,
  silver: BRAND.silver,
  gold: BRAND.info,
  platinum: BRAND.ink,
}

/** Lifetime spend a tier starts at. */
export function tierMinimum(tier: LoyaltyTier, loyalty: LoyaltyConfig): number {
  return tier === 'member' ? 0 : loyalty.thresholds[tier]
}

export function tierRequirement(tier: LoyaltyTier, loyalty: LoyaltyConfig): string {
  return tier === 'member'
    ? 'Everyone who signs up'
    : `Lifetime spend from ${fmtIdrShort(loyalty.thresholds[tier])}`
}

export interface Reward {
  key: string
  name: string
  points: number
  detail: string
}

/** The rewards catalogue members can redeem points for. */
export const REWARDS: Reward[] = [
  {
    key: 'voucher-50',
    name: 'Rp 50 rb voucher',
    points: 500,
    detail: 'Off the next order, no minimum spend',
  },
  { key: 'free-shipping', name: 'Free shipping', points: 300, detail: 'One order, any courier' },
  {
    key: 'early-access',
    name: 'Exclusive colourway early access',
    points: 1500,
    detail: 'Shop limited drops 48 hours early',
  },
  { key: 'event', name: 'Event invitation', points: 2000, detail: 'A seat at the next community event' },
  { key: 'free-product', name: 'Free product', points: 3000, detail: 'One item from the rewards shelf' },
]
