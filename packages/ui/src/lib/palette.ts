// Hex values the kit needs outside class strings. Keep in step with packages/tailwind-config/theme.css.

const INK = '#101112'
const WHITE = '#ffffff'

/**
 * The WIT pop pairs for avatars: each fill with the text colour that keeps
 * initials readable (white on red 5.24:1 and on ink 18.9:1; ink on soft blue 8.68:1, blush 14.0:1, mist 15.1:1).
 */
export const AVATAR_PAIRS = [
  { fill: '#d7141c', text: WHITE },
  { fill: '#83b3ee', text: INK },
  { fill: '#101112', text: WHITE },
  { fill: '#fbd5d6', text: INK },
  { fill: '#e6e5e7', text: INK },
] as const

/** The pop fills alone, for code that stores an avatar colour as data. */
export const AVATAR_PALETTE: string[] = AVATAR_PAIRS.map((pair) => pair.fill)

/** The ink token, for canvas strokes when the CSS variable cannot be read. */
export const INK_FALLBACK = INK
