import { getElement, requireElement } from '../elements.ts'
import { parseFormula } from '../formula.ts'
import { oxidationNumbers, roman } from './oxidation.ts'
import { toNumber } from '../rational.ts'

// IUPAC names of binary compounds in Slovenian (UN 2025, p. 47–48):
//   - multiplicative prefixes (stoichiometric names): "didušikov tetraoksid", "dinatrijev oksid";
//     "mono" is not written (prah.si, Kemija, p. 21: »Števila ena oz. števnika mono … ne uporabljamo«)
//   - oxidation number (Stock system): "železov(III) oksid"; metals with a single possible oxidation
//     number are named without the numeral ("natrijev klorid").
// The Ewens–Bassett (charge number) system is informative only in the curriculum and not generated.

export const PREFIXES = ['', 'mono', 'di', 'tri', 'tetra', 'penta', 'heksa', 'hepta', 'okta', 'nona', 'deka'] as const

// IUPAC element sequence (Red Book 2005, Table VI): in a binary compound of non-metals the element
// that comes first in this list is written first and named as the "cation" part.
const SEQUENCE = ['Rn', 'Xe', 'Kr', 'B', 'Si', 'C', 'Sb', 'As', 'P', 'N', 'H', 'Te', 'Se', 'S', 'At', 'I', 'Br', 'Cl', 'O', 'F']

export interface BinaryName {
  /** Formula written in the conventional order (cation part first). */
  readonly formula: string
  /** The name shown as the answer. */
  readonly name: string
  readonly stock: string | null
  readonly multiplicative: string
  /** All spellings accepted by the checker. */
  readonly accepted: readonly string[]
  /** Trivial names (voda, amoniak …), accepted with a note. */
  readonly trivial: readonly string[]
  readonly system: 'stock' | 'multiplicative'
}

const TRIVIAL: Readonly<Record<string, readonly string[]>> = {
  H2O: ['voda'],
  NH3: ['amoniak'],
  CH4: ['metan'],
  H2O2: ['vodikov peroksid'],
}

/** Splits a binary formula into the electropositive (first) and electronegative (second) element. */
export function binaryParts(formula: string): { first: string; second: string; counts: Record<string, number> } | null {
  const { counts, charge } = parseFormula(formula)
  const symbols = Object.keys(counts)
  if (symbols.length !== 2 || charge !== 0) return null
  const [a, b] = symbols as [string, string]
  const metalA = requireElement(a).metalClass === 'kovina'
  const metalB = requireElement(b).metalClass === 'kovina'
  let first: string
  if (metalA !== metalB) first = metalA ? a : b
  else {
    const ia = SEQUENCE.indexOf(a)
    const ib = SEQUENCE.indexOf(b)
    first = ia >= 0 && ib >= 0 ? (ia < ib ? a : b) : (requireElement(a).electronegativity ?? 0) <= (requireElement(b).electronegativity ?? 0) ? a : b
  }
  return { first, second: first === a ? b : a, counts }
}

const sub = (n: number) => (n === 1 ? '' : String(n))

/** Name of a binary compound in both systems; null if not a supported binary compound. */
export function nameBinary(input: string): BinaryName | null {
  const parts = binaryParts(input)
  if (!parts) return null
  const { first, second, counts } = parts
  const firstEl = requireElement(first)
  const secondEl = requireElement(second)
  if (!secondEl.anionName) return null
  const formula = `${first}${sub(counts[first]!)}${second}${sub(counts[second]!)}`
  const n1 = counts[first]!
  const n2 = counts[second]!

  const prefix = (n: number) => (n === 1 ? '' : PREFIXES[n] ?? '')
  const multiplicative = `${prefix(n1)}${firstEl.adjective} ${prefix(n2)}${secondEl.anionName}`
  // "mono" is usually left out; when written, the o-o is elided: ogljikov monoksid.
  const mono = (anion: string) => (anion.startsWith('o') ? `mon${anion}` : `mono${anion}`)

  const ox = toNumber(oxidationNumbers(formula).numbers[first]!)
  const integer = Number.isInteger(ox) && ox > 0
  const fixed = firstEl.metalClass === 'kovina' && firstEl.cationCharges?.length === 1
  const stock = integer ? (fixed ? `${firstEl.adjective} ${secondEl.anionName}` : `${firstEl.adjective}(${roman(ox)}) ${secondEl.anionName}`) : null

  const isMetalCompound = firstEl.metalClass === 'kovina'
  const system: BinaryName['system'] = isMetalCompound ? 'stock' : 'multiplicative'
  const name = system === 'stock' && stock ? stock : multiplicative

  const accepted = new Set<string>([multiplicative, ...(stock ? [stock] : [])])
  if (n2 === 1) accepted.add(`${prefix(n1)}${firstEl.adjective} ${mono(secondEl.anionName)}`)
  if (fixed && integer) accepted.add(`${firstEl.adjective}(${roman(ox)}) ${secondEl.anionName}`)
  if (integer && !isMetalCompound) accepted.add(`${firstEl.adjective}(${roman(ox)}) ${secondEl.anionName}`)
  return { formula, name, stock, multiplicative, accepted: [...accepted], trivial: TRIVIAL[formula] ?? [], system }
}

export const normalizeCompoundName = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .replace(/\s*\(\s*/g, '(')
    .replace(/\s*\)\s*/g, ') ')
    .trim()

export type CompoundNameCheck = { readonly ok: boolean; readonly message: string }

/** Checks a learner's name for a formula and explains common mistakes. */
export function checkBinaryName(formula: string, input: string): CompoundNameCheck {
  const expected = nameBinary(formula)
  if (!expected) return { ok: false, message: 'Ta spojina ni binarna spojina, ki jo znamo poimenovati.' }
  const typed = normalizeCompoundName(input)
  if (expected.accepted.some((a) => normalizeCompoundName(a) === typed)) {
    const other = typed === normalizeCompoundName(expected.multiplicative) ? expected.stock : expected.multiplicative
    return { ok: true, message: `Pravilno!${other && normalizeCompoundName(other) !== typed ? ` Drugo pravilno ime: ${other}.` : ''}` }
  }
  if (expected.trivial.some((t) => normalizeCompoundName(t) === typed)) {
    return { ok: true, message: `To je trivialno ime. Sistematično ime: ${expected.name}.` }
  }
  const { first } = binaryParts(formula)!
  const firstEl = requireElement(first)
  if (!typed.includes(firstEl.adjective)) {
    return { ok: false, message: `Ime se začne s pridevnikom manj elektronegativnega elementa (${firstEl.adjective}).` }
  }
  if (/\((?:i|ii|iii|iv|v|vi|vii|viii)\)/.test(typed) && expected.stock) {
    return { ok: false, message: `Preveri oksidacijsko število ${first}: vsota oksidacijskih števil v spojini je 0. Pravilno: ${expected.stock}.` }
  }
  if (firstEl.metalClass === 'kovina' && (firstEl.cationCharges?.length ?? 0) > 1 && !typed.includes('(')) {
    return { ok: false, message: `${firstEl.name[0]!.toUpperCase()}${firstEl.name.slice(1)} ima več možnih oksidacijskih števil: zapiši ga z rimsko številko v oklepaju ali uporabi množilne predpone.` }
  }
  return { ok: false, message: `Preveri množilne predpone (di-, tri-, tetra-, penta- …). Pravilno: ${expected.name}.` }
}

// ------------------------------------------------------------------ name → formula

const ROMAN: Readonly<Record<string, number>> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8 }
const PREFIX_VALUE = new Map(PREFIXES.map((p, i) => [p, i] as const).filter(([p]) => p))

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

/**
 * Formula from a name in either system: "železov(III) oksid" → Fe2O3, "didušikov tetraoksid" →
 * N2O4, "natrijev klorid" → NaCl (charges from the elements' usual oxidation numbers).
 */
export function formulaFromName(input: string): string | null {
  const text = normalizeCompoundName(input)
  const match = /^([a-zčšž]+?)(?:\((i|ii|iii|iv|v|vi|vii|viii)\))? ([a-zčšž]+)$/.exec(text)
  if (!match) return null
  const [, firstWord = '', numeral, secondWord = ''] = match
  const split = (word: string, find: (rest: string) => boolean): { count: number | null; rest: string } | null => {
    for (const [p, value] of [...PREFIX_VALUE].sort((a, b) => b[0].length - a[0].length)) {
      if (word.startsWith(p) && find(word.slice(p.length))) return { count: value, rest: word.slice(p.length) }
    }
    return find(word) ? { count: null, rest: word } : null
  }
  const byAdjective = (rest: string) => ELEMENT_BY_ADJECTIVE.has(rest)
  const byAnion = (rest: string) => ELEMENT_BY_ANION.has(rest)
  const a = split(firstWord, byAdjective)
  // "monoksid" is the elided form of mono-oksid.
  const b = split(secondWord.replace(/^monoksid$/, 'monooksid'), byAnion)
  if (!a || !b) return null
  const first = ELEMENT_BY_ADJECTIVE.get(a.rest)!
  const second = ELEMENT_BY_ANION.get(b.rest)!

  let n1: number
  let n2: number
  if (a.count !== null || b.count !== null) {
    if (numeral) return null
    n1 = a.count ?? 1
    n2 = b.count ?? 1
  } else {
    const firstEl = requireElement(first)
    const charge = numeral ? ROMAN[numeral]! : firstEl.cationCharges?.length === 1 ? firstEl.cationCharges[0]! : null
    // No numeral and no prefixes for a variable metal or a non-metal: read it as the
    // multiplicative name with "mono" omitted on both parts (železov oksid = FeO, ogljikov oksid = CO).
    if (charge === null) return `${first}${second}`
    const anion = -(requireElement(second).anionCharge ?? 0)
    const g = gcd(charge, anion)
    n1 = anion / g
    n2 = charge / g
  }
  return `${first}${sub(n1)}${second}${sub(n2)}`
}

const ELEMENT_BY_ADJECTIVE = new Map(
  ['H', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'K', 'Ca', 'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn', 'Ga', 'As', 'Se', 'Br', 'Rb', 'Sr', 'Ag', 'I', 'Xe', 'Cs', 'Ba', 'Pt', 'Au', 'Hg', 'Pb', 'U']
    .map((s) => getElement(s))
    .filter((e) => e !== undefined)
    .map((e) => [e.adjective, e.symbol] as const),
)
const ELEMENT_BY_ANION = new Map(
  ['H', 'B', 'C', 'N', 'O', 'F', 'Si', 'P', 'S', 'Cl', 'As', 'Se', 'Br', 'I']
    .map((s) => requireElement(s))
    .filter((e) => e.anionName)
    .map((e) => [e.anionName!, e.symbol] as const),
)

