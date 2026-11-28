import { parseFormula, type ParsedFormula } from './formula.ts'
import { add, div, isZero, lcm, mul, neg, rat, sub, ZERO, gcd, type Rational } from './rational.ts'

export interface Species {
  /** Formula as the learner (or the data) wrote it, without the coefficient. */
  readonly formula: string
  readonly parsed: ParsedFormula
}

export interface ParsedEquation {
  readonly reactants: readonly Species[]
  readonly products: readonly Species[]
}

/** One row of the linear system: an element (or the charge) and its count in every species. */
export interface ConservationRow {
  /** Element symbol, or "naboj" for the charge-conservation row of ionic equations. */
  readonly label: string
  /** Count per species, reactants first; products are NOT negated here (display form). */
  readonly counts: readonly number[]
}

export type BalanceResult =
  | {
      readonly ok: true
      readonly equation: ParsedEquation
      /** Smallest positive integer coefficients, reactants first. */
      readonly coefficients: readonly number[]
      readonly rows: readonly ConservationRow[]
    }
  | {
      readonly ok: false
      readonly reason: 'impossible' | 'ambiguous' | 'parse'
      readonly message: string
      readonly equation?: ParsedEquation
      readonly rows?: readonly ConservationRow[]
    }

// Accepts "->", "→", "=", "⟶" between the sides and "+" between species.
const ARROW = /\s*(?:->|→|⟶|=)\s*/
// A "+" separates two species only when the next non-space character can start a species (digit
// coefficient, element symbol or bracket). A charge sign is followed by a space, another "+", or
// the end: "Na++Cl-" splits into "Na+" and "Cl-", "Fe^3+ + 3 OH-" into "Fe^3+" and "3 OH-".
const SPECIES_SEPARATOR = /\+(?=\s*[0-9A-Z([])/

/** Strips a leading stoichiometric coefficient: "2 H2O" / "2H2O" → { coefficient: 2, formula: "H2O" }. */
export function splitCoefficient(term: string): { coefficient: number | null; formula: string } {
  const match = /^(\d+)\s*(?=[A-Z([])/.exec(term.trim())
  if (!match) return { coefficient: null, formula: term.trim() }
  return { coefficient: Number(match[1]), formula: term.trim().slice(match[0].length) }
}

function parseSide(side: string): Species[] {
  return side
    .split(SPECIES_SEPARATOR)
    .map((term) => term.trim())
    .filter(Boolean)
    .map((term) => {
      const { formula } = splitCoefficient(term)
      return { formula, parsed: parseFormula(formula) }
    })
}

/** Parses "H2 + O2 -> H2O"; existing coefficients are ignored (the balancer recomputes them). */
export function parseEquation(text: string): ParsedEquation {
  const sides = text.split(ARROW)
  if (sides.length !== 2) throw new Error('Enačba mora imeti natanko eno puščico (->).')
  const [left = '', right = ''] = sides
  const reactants = parseSide(left)
  const products = parseSide(right)
  if (reactants.length === 0 || products.length === 0) {
    throw new Error('Na obeh straneh puščice mora biti vsaj ena snov.')
  }
  return { reactants, products }
}

/** Builds the conservation rows (one per element, plus a charge row when any species is charged). */
export function conservationRows(equation: ParsedEquation): ConservationRow[] {
  const all = [...equation.reactants, ...equation.products]
  const symbols = [...new Set(all.flatMap((s) => Object.keys(s.parsed.counts)))]
  const rows: ConservationRow[] = symbols.map((label) => ({
    label,
    counts: all.map((s) => s.parsed.counts[label] ?? 0),
  }))
  if (all.some((s) => s.parsed.charge !== 0)) {
    rows.push({ label: 'naboj', counts: all.map((s) => s.parsed.charge) })
  }
  return rows
}

/**
 * Null space of a rational matrix via Gauss–Jordan elimination (reduced row echelon form).
 * Returns one basis vector per free column. Matrices here are tiny (≤ ~10×12), so the cubic
 * algorithm with exact arithmetic is far below a millisecond.
 */
export function nullSpace(matrix: readonly (readonly Rational[])[], columns: number): Rational[][] {
  const m = matrix.map((row) => [...row])
  const pivotColumns: number[] = []
  let pivotRow = 0
  for (let col = 0; col < columns && pivotRow < m.length; col++) {
    const found = m.findIndex((row, r) => r >= pivotRow && !isZero(row[col] ?? ZERO))
    if (found < 0) continue
    ;[m[pivotRow], m[found]] = [m[found]!, m[pivotRow]!]
    const pivot = m[pivotRow]!
    const p = pivot[col]!
    for (let c = 0; c < columns; c++) pivot[c] = div(pivot[c]!, p)
    for (let r = 0; r < m.length; r++) {
      if (r === pivotRow) continue
      const row = m[r]!
      const factor = row[col]!
      if (isZero(factor)) continue
      for (let c = 0; c < columns; c++) row[c] = sub(row[c]!, mul(factor, pivot[c]!))
    }
    pivotColumns.push(col)
    pivotRow++
  }

  const free = [...Array(columns).keys()].filter((c) => !pivotColumns.includes(c))
  return free.map((freeCol) => {
    // Set the free variable to 1, the other free variables to 0, and read the pivots off the RREF.
    const vector: Rational[] = Array.from({ length: columns }, () => ZERO)
    vector[freeCol] = rat(1)
    pivotColumns.forEach((pivotCol, r) => {
      vector[pivotCol] = neg(m[r]![freeCol]!)
    })
    return vector
  })
}

/** Scales a rational vector to the smallest integer vector with the same direction. */
export function toSmallestIntegers(vector: readonly Rational[]): bigint[] {
  const denominator = vector.reduce((acc, x) => lcm(acc, x.d), 1n)
  const integers = vector.map((x) => (x.n * denominator) / x.d)
  const divisor = integers.reduce((acc, x) => gcd(acc, x), 0n) || 1n
  return integers.map((x) => x / divisor)
}

/**
 * Balances a chemical equation by solving the homogeneous linear system A·x = 0, where each row
 * says "atoms of one element on the left = atoms on the right" (and, for ionic equations, the same
 * for the charge). The unique-up-to-scale solution is scaled to the smallest positive integers.
 *
 * - no non-trivial solution → "impossible" (some element appears on one side only, or wrong formulas)
 * - more than one independent solution → "ambiguous" (two reactions are mixed in one equation,
 *   e.g. H2O2 → H2O + O2 + H2; the coefficients are then not determined by mass conservation alone)
 */
export function balance(input: string | ParsedEquation): BalanceResult {
  let equation: ParsedEquation
  try {
    equation = typeof input === 'string' ? parseEquation(input) : input
  } catch (error) {
    return { ok: false, reason: 'parse', message: (error as Error).message }
  }

  const rows = conservationRows(equation)
  const nReactants = equation.reactants.length
  const columns = nReactants + equation.products.length
  // Products move to the left-hand side of A·x = 0 with a negative sign.
  const matrix = rows.map((row) => row.counts.map((count, i) => rat(i < nReactants ? count : -count)))
  const basis = nullSpace(matrix, columns)

  if (basis.length === 0) {
    return {
      ok: false,
      reason: 'impossible',
      message: 'Enačbe ni mogoče urediti: preveri formule (vsak element mora biti na obeh straneh).',
      equation,
      rows,
    }
  }
  if (basis.length > 1) {
    return {
      ok: false,
      reason: 'ambiguous',
      message:
        'Enačba ima več neodvisnih rešitev: verjetno združuje dve reakciji. Razdeli jo na dve enačbi.',
      equation,
      rows,
    }
  }

  let integers = toSmallestIntegers(basis[0]!)
  // The basis vector may come out with all signs flipped.
  if (integers.every((x) => x <= 0n)) integers = integers.map((x) => -x)
  if (integers.some((x) => x <= 0n)) {
    return {
      ok: false,
      reason: 'impossible',
      message: 'Pozitivnih koeficientov ni: kakšna snov je verjetno na napačni strani puščice.',
      equation,
      rows,
    }
  }
  return { ok: true, equation, coefficients: integers.map(Number), rows }
}

/** True when the given coefficients conserve every element (and charge) of the equation. */
export function isBalanced(equation: ParsedEquation, coefficients: readonly number[]): boolean {
  const nReactants = equation.reactants.length
  if (coefficients.length !== nReactants + equation.products.length) return false
  if (coefficients.some((c) => !Number.isInteger(c) || c <= 0)) return false
  return conservationRows(equation).every((row) => {
    let total = ZERO
    row.counts.forEach((count, i) => {
      const term = rat(count * coefficients[i]!)
      total = i < nReactants ? add(total, term) : sub(total, term)
    })
    return isZero(total)
  })
}

/** True when a correct set of coefficients is also the smallest (their GCD is 1). */
export function isSmallest(coefficients: readonly number[]): boolean {
  return coefficients.reduce((acc, c) => Number(gcd(BigInt(acc), BigInt(c))), 0) === 1
}

/** "2 H2 + O2 -> 2 H2O" in ASCII, or with pretty formulas when `pretty` is passed. */
export function formatBalanced(
  equation: ParsedEquation,
  coefficients: readonly number[],
  pretty: (formula: string) => string = (f) => f,
): string {
  const n = equation.reactants.length
  const term = (s: Species, i: number) => `${coefficients[i] === 1 ? '' : `${coefficients[i]} `}${pretty(s.formula)}`
  const left = equation.reactants.map((s, i) => term(s, i)).join(' + ')
  const right = equation.products.map((s, i) => term(s, i + n)).join(' + ')
  return `${left} → ${right}`
}

/** Letters a, b, c … used as unknowns when the linear system is shown to the learner. */
export const unknownName = (i: number): string => String.fromCharCode(97 + i)

/**
 * The system of linear equations in readable form, one line per element, e.g. for H2 + O2 → H2O:
 *   H: 2a = 2c
 *   O: 2b = c
 */
export function describeSystem(equation: ParsedEquation, rows: readonly ConservationRow[]): string[] {
  const n = equation.reactants.length
  const side = (counts: readonly number[], from: number, to: number) => {
    const terms: string[] = []
    for (let i = from; i < to; i++) {
      const count = counts[i] ?? 0
      if (count === 0) continue
      const coefficient = Math.abs(count) === 1 ? (count < 0 ? '−' : '') : `${count < 0 ? '−' : ''}${Math.abs(count)}`
      terms.push(`${coefficient}${unknownName(i)}`)
    }
    return terms.length ? terms.join(' + ').replace(/\+ −/g, '− ') : '0'
  }
  return rows.map((row) => `${row.label}: ${side(row.counts, 0, n)} = ${side(row.counts, n, row.counts.length)}`)
}

/**
 * A balanced equation for display from its unbalanced (or balanced) text, e.g. "N2 + H2 -> NH3" →
 * "N₂ + 3 H₂ → 2 NH₃". Returns null if it cannot be balanced. `pretty` formats each formula.
 */
export function displayBalanced(text: string | null | undefined, pretty: (formula: string) => string = (f) => f): string | null {
  if (!text) return null
  const result = balance(text)
  return result.ok ? formatBalanced(result.equation, result.coefficients, pretty) : null
}
