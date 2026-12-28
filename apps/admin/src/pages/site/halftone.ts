import { BRAND } from '../../lib/brand'

/**
 * Halftone particle shapes for the scroll story. Each shape is drawn as grey paths on a 100 x 100 board,
 * rendered at grid size so every pixel holds the coverage of one cell, then read back as dots whose
 * radius follows the brightness. Every shape is resampled to the same particle count, so one particle can
 * travel from its dot in one shape to its dot in the next.
 */

type Paint = (ctx: CanvasRenderingContext2D) => void

const grey = (v: number) => {
  const c = Math.round(v * 255)
  return `rgb(${c},${c},${c})`
}

function vertical(ctx: CanvasRenderingContext2D, y0: number, y1: number, top: number, bottom: number) {
  const g = ctx.createLinearGradient(0, y0, 0, y1)
  g.addColorStop(0, grey(top))
  g.addColorStop(1, grey(bottom))
  return g
}

function horizontal(ctx: CanvasRenderingContext2D, x0: number, x1: number, left: number, right: number) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0)
  g.addColorStop(0, grey(left))
  g.addColorStop(1, grey(right))
  return g
}

function rect(
  ctx: CanvasRenderingContext2D,
  fill: string | CanvasGradient,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.fillStyle = fill
  ctx.fillRect(x, y, w, h)
}

function circle(
  ctx: CanvasRenderingContext2D,
  fill: string | CanvasGradient,
  x: number,
  y: number,
  r: number,
) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

function polygon(ctx: CanvasRenderingContext2D, fill: string | CanvasGradient, points: number[]) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.closePath()
  ctx.fill()
}

/** A soft band of dots under the object, so it stands on something. */
function ground(ctx: CanvasRenderingContext2D, y: number) {
  const g = ctx.createRadialGradient(50, y, 0, 50, y, 46)
  g.addColorStop(0, grey(0.34))
  g.addColorStop(1, grey(0))
  ctx.fillStyle = g
  ctx.fillRect(2, y - 3, 96, 6)
}

function star(ctx: CanvasRenderingContext2D, fill: string, cx: number, cy: number, outer: number) {
  const points: number[] = []
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? outer * 0.45 : outer
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    points.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
  }
  polygon(ctx, fill, points)
}

const storefront: Paint = (ctx) => {
  ground(ctx, 91)
  rect(ctx, vertical(ctx, 30, 88, 0.72, 0.5), 14, 30, 72, 58)
  rect(ctx, grey(1), 10, 16, 80, 12)
  rect(ctx, grey(0.3), 30, 19, 40, 6)
  // Awning: eight stripes with a scalloped edge.
  for (let i = 0; i < 8; i++) {
    const x = 10 + i * 10
    const tone = grey(i % 2 ? 0.5 : 1)
    rect(ctx, tone, x, 30, 10, 11)
    circle(ctx, tone, x + 5, 41, 5)
  }
  rect(ctx, grey(0.08), 20, 54, 28, 26)
  polygon(ctx, grey(0.42), [24, 78, 34, 56, 39, 56, 29, 78])
  rect(ctx, grey(0.12), 56, 52, 22, 36)
  circle(ctx, grey(1), 73, 71, 1.8)
}

const bag: Paint = (ctx) => {
  ground(ctx, 93)
  ctx.lineWidth = 5
  ctx.strokeStyle = grey(0.95)
  ctx.beginPath()
  ctx.arc(50, 36, 15, Math.PI, 0)
  ctx.stroke()
  polygon(ctx, horizontal(ctx, 22, 78, 1, 0.62), [24, 34, 76, 34, 81, 90, 19, 90])
  polygon(ctx, grey(0.4), [70, 34, 76, 34, 81, 90, 74, 90])
  rect(ctx, grey(0.7), 24, 34, 46, 6)
  circle(ctx, grey(0.2), 47, 63, 11)
  // A tick in the badge: the order went through.
  ctx.lineWidth = 3.4
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = grey(1)
  ctx.beginPath()
  ctx.moveTo(41.5, 63.5)
  ctx.lineTo(45.5, 67.5)
  ctx.lineTo(53, 58.5)
  ctx.stroke()
}

const boxes: Paint = (ctx) => {
  ground(ctx, 93)
  const box = (x: number, y: number, s: number) => {
    rect(ctx, vertical(ctx, y, y + s, 0.98, 0.62), x, y, s, s)
    rect(ctx, grey(0.78), x, y, s, s * 0.16)
    rect(ctx, grey(0.32), x + s / 2 - 3, y, 6, s * 0.46)
    rect(ctx, grey(0.2), x + s * 0.12, y + s * 0.66, s * 0.3, s * 0.16)
  }
  box(14, 56, 34)
  box(52, 56, 34)
  box(33, 19, 34)
}

const truck: Paint = (ctx) => {
  ground(ctx, 87)
  rect(ctx, vertical(ctx, 26, 72, 1, 0.66), 4, 26, 60, 46)
  // An arrow on the cargo box: on its way.
  polygon(ctx, grey(0.3), [16, 45, 38, 45, 38, 38, 52, 49, 38, 60, 38, 53, 16, 53])
  polygon(ctx, grey(0.78), [66, 40, 84, 40, 95, 56, 95, 72, 66, 72])
  polygon(ctx, grey(0.14), [70, 44, 82, 44, 90, 56, 70, 56])
  for (const x of [22, 80]) {
    circle(ctx, grey(0), x, 74, 12)
    circle(ctx, grey(1), x, 74, 9.5)
    circle(ctx, grey(0.2), x, 74, 4)
  }
}

const loyalty: Paint = (ctx) => {
  ground(ctx, 93)
  const heart = new Path2D(
    'M50 88 C22 68 8 52 8 36 C8 22 18 13 30 13 C39 13 46 18 50 27 C54 18 61 13 70 13 C82 13 92 22 92 36 C92 52 78 68 50 88 Z',
  )
  ctx.fillStyle = vertical(ctx, 13, 88, 0.95, 0.6)
  ctx.fill(heart)
  ctx.save()
  ctx.clip(heart)
  circle(ctx, grey(1), 28, 32, 9)
  ctx.restore()
  circle(ctx, grey(0), 80, 21, 17)
  circle(ctx, grey(0.95), 80, 21, 13)
  star(ctx, grey(0.18), 80, 21.5, 8.5)
}

export const SHAPES = [storefront, bag, boxes, truck, loyalty]

/** Dot targets of one shape on the unit square: position, radius and visibility per particle. */
export type Target = { x: Float32Array; y: Float32Array; r: Float32Array }

/** Renders a shape at grid resolution and turns each bright cell into a dot. */
function sample(paint: Paint, grid: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = grid
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []
  ctx.fillStyle = grey(0)
  ctx.fillRect(0, 0, grid, grid)
  ctx.scale(grid / 100, grid / 100)
  paint(ctx)
  const { data } = ctx.getImageData(0, 0, grid, grid)
  const dots: { x: number; y: number; r: number }[] = []
  for (let row = 0; row < grid; row++) {
    for (let col = 0; col < grid; col++) {
      // A gamma curve pushes dark areas toward empty, so the picture reads at a glance.
      const v = (data[(row * grid + col) * 4] / 255) ** 1.7
      if (v < 0.03) continue
      // Halftone: the dot's area follows the tone, so its radius follows the square root.
      dots.push({ x: (col + 0.5) / grid, y: (row + 0.5) / grid, r: (0.48 / grid) * Math.sqrt(v) })
    }
  }
  return dots
}

/**
 * Samples every shape and resamples each to the count of the largest. A repeated dot gets radius 0, so
 * the spare particles sit hidden inside the shape and grow when they fly to a shape that needs them.
 */
export function buildTargets(grid: number) {
  const sampled = SHAPES.map((paint) => sample(paint, grid))
  const count = Math.max(...sampled.map((d) => d.length))
  const targets: Target[] = sampled.map((dots) => {
    const t = { x: new Float32Array(count), y: new Float32Array(count), r: new Float32Array(count) }
    let previous = -1
    for (let i = 0; i < count; i++) {
      const src = Math.floor((i * dots.length) / count)
      const d = dots[src]
      t.x[i] = d.x
      t.y[i] = d.y
      t.r[i] = src === previous ? 0 : d.r
      previous = src
    }
    return t
  })
  return { count, targets }
}

/** A small seeded random source, so the scatter looks the same on every visit. */
function seeded(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// White and cream dots at a few strengths; each particle keeps its tone through every shape.
const TONES = [
  { color: 'white', alpha: 0.95 },
  { color: 'white', alpha: 0.78 },
  { color: 'white', alpha: 0.58 },
  { color: BRAND.accentSoft, alpha: 0.75 },
] as const

/** Per-particle randomness: drift phase, scatter direction and length, tone. Built once per count. */
export function buildParticles(count: number) {
  const rand = seeded(7)
  const phase = new Float32Array(count)
  const angle = new Float32Array(count)
  const reach = new Float32Array(count)
  const jitter = new Float32Array(count)
  const tone = new Uint8Array(count)
  for (let i = 0; i < count; i++) {
    phase[i] = rand() * Math.PI * 2
    angle[i] = rand() * Math.PI * 2
    reach[i] = 0.05 + rand() * rand() * 0.4
    jitter[i] = rand()
    tone[i] = Math.floor(rand() * TONES.length)
  }
  // Draw order grouped by tone, so each tone is one path and one fill.
  const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => tone[a] - tone[b])
  return { phase, angle, reach, jitter, tone, order: Uint32Array.from(order) }
}

export type Particles = ReturnType<typeof buildParticles>

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2)

/**
 * Draws the field at story position `from` (shape index) morphing to `from + 1` by `morph` (0 to 1).
 * `box` is the shape's square in canvas pixels. Between shapes each particle leaves in a sweep from left
 * to right, bows out to a scattered point and settles into its place in the next shape.
 */
export function drawField(
  ctx: CanvasRenderingContext2D,
  targets: Target[],
  p: Particles,
  box: { x: number; y: number; size: number },
  from: number,
  morph: number,
  time: number,
) {
  const a = targets[from]
  const b = targets[Math.min(from + 1, targets.length - 1)]
  const { size } = box
  const drift = 0.0018
  let tone = -1
  for (let k = 0; k < p.order.length; k++) {
    const i = p.order[k]
    if (p.tone[i] !== tone) {
      if (tone >= 0) ctx.fill()
      tone = p.tone[i]
      ctx.fillStyle = TONES[tone].color
      ctx.globalAlpha = TONES[tone].alpha
      ctx.beginPath()
    }
    let x = a.x[i]
    let y = a.y[i]
    let r = a.r[i]
    if (morph > 0) {
      const delay = a.x[i] * 0.4 + p.jitter[i] * 0.1
      const u = clamp01((morph - delay) / 0.5)
      const e = ease(u)
      const bow = Math.sin(Math.PI * u)
      // Out from the centre, with a twist of its own, and a little lift like dust.
      const dx = a.x[i] - 0.5 + Math.cos(p.angle[i]) * 0.6
      const dy = a.y[i] - 0.5 + Math.sin(p.angle[i]) * 0.6
      x = x + (b.x[i] - x) * e + dx * p.reach[i] * bow
      y = y + (b.y[i] - y) * e + dy * p.reach[i] * bow - 0.06 * bow * p.jitter[i]
      r = (r + (b.r[i] - r) * e) * (1 - 0.45 * bow)
    }
    x += Math.sin(time * 0.6 + p.phase[i]) * drift
    y += Math.cos(time * 0.5 + p.phase[i]) * drift
    const pr = r * size
    if (pr < 0.35) continue
    const px = box.x + x * size
    const py = box.y + y * size
    ctx.moveTo(px + pr, py)
    ctx.arc(px, py, pr, 0, Math.PI * 2)
  }
  if (tone >= 0) ctx.fill()
  ctx.globalAlpha = 1
}
