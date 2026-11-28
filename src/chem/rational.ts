// Exact rational arithmetic on bigint. The balancer must never lose precision: with floating point,
// Gaussian elimination on a 10-species equation can produce 0.9999999 instead of 1 and the
// "smallest integer coefficients" step would then fail.

export interface Rational {
  readonly n: bigint
  /** Always positive; the fraction is always in lowest terms. */
  readonly d: bigint
}

const abs = (x: bigint): bigint => (x < 0n ? -x : x)

export function gcd(a: bigint, b: bigint): bigint {
  let x = abs(a)
  let y = abs(b)
  while (y !== 0n) [x, y] = [y, x % y]
  return x
}

export const lcm = (a: bigint, b: bigint): bigint => (a === 0n || b === 0n ? 0n : abs(a * b) / gcd(a, b))

export function rat(n: bigint | number, d: bigint | number = 1n): Rational {
  let num = BigInt(n)
  let den = BigInt(d)
  if (den === 0n) throw new RangeError('Deljenje z 0')
  if (den < 0n) {
    num = -num
    den = -den
  }
  const g = gcd(num, den) || 1n
  return { n: num / g, d: den / g }
}

export const ZERO: Rational = rat(0)
export const ONE: Rational = rat(1)

export const add = (a: Rational, b: Rational): Rational => rat(a.n * b.d + b.n * a.d, a.d * b.d)
export const sub = (a: Rational, b: Rational): Rational => rat(a.n * b.d - b.n * a.d, a.d * b.d)
export const mul = (a: Rational, b: Rational): Rational => rat(a.n * b.n, a.d * b.d)
export const div = (a: Rational, b: Rational): Rational => rat(a.n * b.d, a.d * b.n)
export const neg = (a: Rational): Rational => ({ n: -a.n, d: a.d })
export const isZero = (a: Rational): boolean => a.n === 0n

export const toNumber = (a: Rational): number => Number(a.n) / Number(a.d)

export function toString(a: Rational): string {
  return a.d === 1n ? String(a.n) : `${a.n}/${a.d}`
}
