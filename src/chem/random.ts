// Small seeded PRNG (mulberry32). Tasks must be reproducible from a seed so that a learner can
// share "naloga #1234" with a teacher, and so tests can pin exact numbers.

export type Random = () => number

export function createRandom(seed: number): Random {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const pick = <T>(random: Random, items: readonly T[]): T => {
  if (items.length === 0) throw new Error('pick: prazen seznam')
  return items[Math.floor(random() * items.length)]!
}

/** Uniform value in [min, max] rounded to `significant` significant figures. */
export function roundedBetween(random: Random, min: number, max: number, significant = 3): number {
  return roundSignificant(min + random() * (max - min), significant)
}

export function roundSignificant(value: number, significant: number): number {
  if (value === 0) return 0
  const magnitude = Math.floor(Math.log10(Math.abs(value)))
  const factor = 10 ** (significant - 1 - magnitude)
  return Math.round(value * factor) / factor
}
