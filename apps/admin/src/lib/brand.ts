/**
 * Hex mirror of the theme tokens in packages/tailwind-config/theme.css (the WIT.id palette), for code
 * that classes cannot reach (inline styles, SVG fills). Keep the two files in sync when the palette changes.
 * Tenant storefront colours are data (Tenant.brand) and never come from here.
 */
export const BRAND = {
  accent: '#ed1c24',
  accentStrong: '#c9141b',
  accentSoft: '#fdeced',
  ink: '#101112',
  info: '#83b3ee',
  infoText: '#2f6db5',
  infoSoft: '#eaf2fc',
  border: '#e6e5e7',
  muted: '#686868',
  silver: '#c0c0c0',
  chartMuted: '#d4d3d6',
} as const

/**
 * Categorical chart series in the order the chart rules give: ink, red, soft blue, then greys.
 * `fill` is the same colour as a class for legends and bars, `color` for SVG and inline styles.
 */
export const SERIES = [
  { color: BRAND.ink, fill: 'bg-ink' },
  { color: BRAND.accent, fill: 'bg-accent' },
  { color: BRAND.info, fill: 'bg-info' },
  { color: BRAND.muted, fill: 'bg-muted' },
  { color: BRAND.silver, fill: 'bg-silver' },
  { color: BRAND.chartMuted, fill: 'bg-chart-muted' },
] as const
