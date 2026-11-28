import { requireElement } from '../elements.ts'
import { parseFormula } from '../formula.ts'
import { rat, toNumber, type Rational } from '../rational.ts'

export interface OxidationResult {
  /** Element symbol → oxidation number (exact; non-integers are averages, e.g. Fe in Fe3O4 = 8/3). */
  readonly numbers: Readonly<Record<string, Rational>>
  /** Step-by-step reasoning in Slovenian, in the order the rules were applied. */
  readonly steps: readonly string[]
  readonly charge: number
}

/** "+3", "−2", "0", "+8/3" (Unicode minus, explicit plus as textbooks write it). */
export function formatOxidation(n: Rational): string {
  if (n.n === 0n) return '0'
  const sign = n.n > 0n ? '+' : '−'
  const abs = n.n < 0n ? -n.n : n.n
  return `${sign}${n.d === 1n ? abs : `${abs}/${n.d}`}`
}

/** Roman numeral for Stock names: 3 → "III". */
export function roman(n: number): string {
  const table: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
  let rest = n
  let out = ''
  for (const [value, symbol] of table) {
    while (rest >= value) {
      out += symbol
      rest -= value
    }
  }
  return out
}

interface Rule {
  readonly applies: (symbol: string, counts: Record<string, number>) => boolean
  readonly value: (symbol: string) => number
  readonly reason: (symbol: string) => string
}

const isMetal = (s: string) => requireElement(s).metalClass === 'kovina'
const fixedCharge = (s: string) => {
  const charges = requireElement(s).cationCharges
  return isMetal(s) && charges?.length === 1 ? charges[0]! : null
}

// Rules in the order textbooks apply them. A rule never assigns the last unknown element: that
// one always follows from the charge balance, which is how peroxides (H2O2: O −1), OF2 (O +2) and
// metal hydrides (NaH: H −1) come out right without special cases.
const RULES: readonly Rule[] = [
  { applies: (s) => s === 'F', value: () => -1, reason: () => 'Fluor je najbolj elektronegativen element, zato ima v spojinah vedno −1.' },
  {
    applies: (s) => fixedCharge(s) !== null,
    value: (s) => fixedCharge(s)!,
    reason: (s) => {
      const e = requireElement(s)
      const group = e.group === 1 ? 'Kovine 1. skupine imajo' : e.group === 2 ? 'Kovine 2. skupine imajo' : `${e.name[0]!.toUpperCase()}${e.name.slice(1)} ima`
      return `${group} v spojinah oksidacijsko število ${formatOxidation(rat(fixedCharge(s)!))}.`
    },
  },
  {
    applies: (s, counts) => s === 'H' && !Object.keys(counts).some(isMetal),
    value: () => 1,
    reason: () => 'Vodik ima v spojinah z nekovinami oksidacijsko število +1.',
  },
  { applies: (s) => s === 'O', value: () => -2, reason: () => 'Kisik ima v večini spojin oksidacijsko število −2.' },
  {
    applies: (s, counts) => ['Cl', 'Br', 'I'].includes(s) && !('O' in counts) && !('F' in counts),
    value: () => -1,
    reason: (s) => `${requireElement(s).name[0]!.toUpperCase()}${requireElement(s).name.slice(1)} ima v spojinah brez kisika in fluora −1.`,
  },
]

/**
 * Oxidation numbers of all elements in a formula (molecule or ion), e.g. "Fe2O3", "SO4^2-", "H2O2".
 * The sum of oxidation numbers × atom counts equals the charge of the species.
 */
export function oxidationNumbers(formula: string): OxidationResult {
  const parsed = parseFormula(formula)
  const counts = { ...parsed.counts }
  const symbols = Object.keys(counts)
  const numbers: Record<string, Rational> = {}
  const steps: string[] = []

  if (symbols.length === 1 && parsed.charge === 0) {
    numbers[symbols[0]!] = rat(0)
    return { numbers, steps: ['Atomi v elementu (nevezani ali vezani sami s sabo) imajo oksidacijsko število 0.'], charge: 0 }
  }
  if (symbols.length === 1) {
    const s = symbols[0]!
    numbers[s] = rat(parsed.charge, counts[s]!)
    return { numbers, steps: [`Pri enoatomnem ali enoelementnem ionu je vsota oksidacijskih števil enaka naboju (${parsed.charge}).`], charge: parsed.charge }
  }

  const unknown = new Set(symbols)
  for (const rule of RULES) {
    for (const s of symbols) {
      if (!unknown.has(s) || unknown.size === 1 || !rule.applies(s, counts)) continue
      numbers[s] = rat(rule.value(s))
      unknown.delete(s)
      steps.push(`${s}: ${formatOxidation(numbers[s]!)} – ${rule.reason(s)}`)
    }
  }
  // More than one unknown left (e.g. CS2, SiC): the more electronegative element takes its usual
  // anion charge, the rest follows from the balance.
  while (unknown.size > 1) {
    const s = [...unknown].sort((a, b) => (requireElement(b).electronegativity ?? 0) - (requireElement(a).electronegativity ?? 0))[0]!
    const anion = requireElement(s).anionCharge ?? -requireElement(s).group + 18
    numbers[s] = rat(anion)
    unknown.delete(s)
    steps.push(`${s}: ${formatOxidation(numbers[s]!)} – bolj elektronegativen element dobi običajni naboj svojega aniona.`)
  }

  const last = [...unknown][0]!
  const known = symbols.filter((s) => s !== last)
  const sumKnown = known.reduce((sum, s) => sum + toNumber(numbers[s]!) * counts[s]!, 0)
  // Exact rational result: (charge − Σ known) / count of the last element.
  const numerator = Math.round(parsed.charge - sumKnown)
  numbers[last] = rat(numerator, counts[last]!)
  const terms = known.map((s) => `${counts[s]! > 1 ? `${counts[s]} · ` : ''}(${formatOxidation(numbers[s]!)})`)
  steps.push(
    `${last}: vsota oksidacijskih števil je enaka naboju delca (${parsed.charge}): ` +
      `${counts[last]! > 1 ? `${counts[last]} · ` : ''}x + ${terms.join(' + ')} = ${parsed.charge} → x = ${formatOxidation(numbers[last]!)}` +
      (numbers[last]!.d !== 1n ? ' (povprečno oksidacijsko število)' : ''),
  )
  return { numbers, steps, charge: parsed.charge }
}
