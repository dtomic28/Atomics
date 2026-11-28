import { getElement, requireElement } from './elements.ts'

/** Element symbol → number of atoms. Plain object so it serialises and compares easily. */
export type ElementCounts = Record<string, number>

export interface ParsedFormula {
  /** The formula as written (without state symbols), e.g. "Ba(OH)2·8H2O". */
  readonly text: string
  readonly counts: ElementCounts
  /** Ionic charge: +1 for "NH4+", -2 for "SO4^2-"; 0 for neutral species. */
  readonly charge: number
  /** State symbol from a "(s)", "(l)", "(g)" or "(aq)" suffix, if one was written. */
  readonly state: 's' | 'l' | 'g' | 'aq' | null
}

const SUBSCRIPT_DIGITS = '₀₁₂₃₄₅₆₇₈₉'
const SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹'

/**
 * Converts display notation (H₂O, SO₄²⁻) to the plain ASCII notation the parser reads (H2O, SO4^2-),
 * so learners can type either form.
 */
export function normalizeFormulaText(input: string): string {
  let out = ''
  let superscript = ''
  const flushSuperscript = () => {
    if (superscript) out += `^${superscript}`
    superscript = ''
  }
  for (const ch of input.trim()) {
    const sub = SUBSCRIPT_DIGITS.indexOf(ch)
    const sup = SUPERSCRIPT_DIGITS.indexOf(ch)
    if (sub >= 0) {
      flushSuperscript()
      out += String(sub)
    } else if (sup >= 0) superscript += String(sup)
    else if (ch === '⁺') superscript += '+'
    else if (ch === '⁻') superscript += '-'
    else {
      flushSuperscript()
      // Middle dot variants used for hydrates.
      out += ch === '*' || ch === '•' || ch === '∙' ? '·' : ch
    }
  }
  flushSuperscript()
  return out
}

const STATE_SUFFIX = /\((s|l|g|aq)\)$/

// Charge suffix forms: "^2-", "^+", "{2-}", or a bare trailing "+"/"-" ("Na+", "Cl-", "NH4+").
// A bare sign may be repeated ("Fe+++"), each sign counting once.
const CHARGE_SUFFIX = /(?:\^(\d*)([+-])|\{(\d*)([+-])\}|([+-]+))$/

function parseCharge(text: string): { body: string; charge: number } {
  const match = CHARGE_SUFFIX.exec(text)
  if (!match) return { body: text, charge: 0 }
  const body = text.slice(0, match.index)
  if (match[5]) {
    const signs = match[5]
    const sign = signs[0] === '+' ? 1 : -1
    return { body, charge: sign * signs.length }
  }
  const magnitude = Number(match[1] ?? match[3] ?? '') || 1
  const sign = (match[2] ?? match[4]) === '+' ? 1 : -1
  return { body, charge: sign * magnitude }
}

/** Recursive-descent parser over a formula body without charge and state. */
class FormulaReader {
  private pos = 0
  private readonly text: string

  constructor(text: string) {
    this.text = text
  }

  // formula := group ('·' coefficient? group)*
  readFormula(): ElementCounts {
    const total = this.readSequence()
    while (this.peek() === '·') {
      this.pos++
      const coefficient = this.readNumber() ?? 1
      addInto(total, this.readSequence(), coefficient)
    }
    if (this.pos !== this.text.length) this.fail('nepričakovan znak')
    return total
  }

  // sequence := (element number? | '(' sequence ')' number? | '[' sequence ']' number?)+
  private readSequence(): ElementCounts {
    const counts: ElementCounts = {}
    let any = false
    for (;;) {
      const ch = this.peek()
      if (ch === '(' || ch === '[') {
        const close = ch === '(' ? ')' : ']'
        this.pos++
        const inner = this.readSequence()
        if (this.peek() !== close) this.fail(`manjka zaklepaj ${close}`)
        this.pos++
        addInto(counts, inner, this.readNumber() ?? 1)
        any = true
      } else if (ch !== undefined && ch >= 'A' && ch <= 'Z') {
        const symbol = this.readSymbol()
        counts[symbol] = (counts[symbol] ?? 0) + (this.readNumber() ?? 1)
        any = true
      } else break
    }
    if (!any) this.fail('pričakovan simbol elementa')
    return counts
  }

  private readSymbol(): string {
    let symbol = this.text[this.pos++] ?? ''
    const next = this.peek()
    if (next !== undefined && next >= 'a' && next <= 'z') {
      symbol += next
      this.pos++
    }
    if (!getElement(symbol)) this.fail(`neznan element »${symbol}«`)
    return symbol
  }

  private readNumber(): number | null {
    const start = this.pos
    while (this.pos < this.text.length && /\d/.test(this.text[this.pos] ?? '')) this.pos++
    if (start === this.pos) return null
    const value = Number(this.text.slice(start, this.pos))
    if (value === 0) this.fail('indeks ne sme biti 0')
    return value
  }

  private peek(): string | undefined {
    return this.text[this.pos]
  }

  private fail(reason: string): never {
    throw new FormulaError(`Napačna formula »${this.text}«: ${reason} (mesto ${this.pos + 1}).`)
  }
}

export class FormulaError extends Error {
  override name = 'FormulaError'
}

function addInto(target: ElementCounts, source: ElementCounts, factor: number): void {
  for (const [symbol, n] of Object.entries(source)) target[symbol] = (target[symbol] ?? 0) + n * factor
}

/**
 * Parses a chemical formula with groups, hydrates, charges and state symbols:
 * "Ca(OH)2", "CuSO4·5H2O", "SO4^2-", "NH4+", "H₂O(l)", "Fe³⁺".
 * Throws FormulaError with a Slovenian message on invalid input.
 */
export function parseFormula(input: string): ParsedFormula {
  let text = normalizeFormulaText(input).replace(/\s+/g, '')
  let state: ParsedFormula['state'] = null
  const stateMatch = STATE_SUFFIX.exec(text)
  if (stateMatch) {
    state = stateMatch[1] as ParsedFormula['state']
    text = text.slice(0, stateMatch.index)
  }
  // "e-" alone is the electron, used in half-reactions.
  if (text === 'e-' || text === 'e^-') return { text, counts: {}, charge: -1, state }
  const { body, charge } = parseCharge(text)
  if (!body) throw new FormulaError('Formula je prazna.')
  return { text, counts: new FormulaReader(body).readFormula(), charge, state }
}

/** Molar mass in g/mol, using the relative atomic masses from elements.ts. */
export function molarMass(formula: string | ParsedFormula): number {
  const { counts } = typeof formula === 'string' ? parseFormula(formula) : formula
  let total = 0
  for (const [symbol, n] of Object.entries(counts)) total += requireElement(symbol).atomicMass * n
  return total
}

/**
 * Element order of the Hill system (C, then H, then the rest alphabetically; without carbon,
 * purely alphabetical). Used for molecular formulas of organic compounds.
 */
export function hillOrder(counts: ElementCounts): string[] {
  const symbols = Object.keys(counts).filter((s) => (counts[s] ?? 0) > 0)
  if (!symbols.includes('C')) return symbols.sort()
  const rest = symbols.filter((s) => s !== 'C' && s !== 'H').sort()
  return ['C', ...(symbols.includes('H') ? ['H'] : []), ...rest]
}

/** "C2H6O" for {C: 2, H: 6, O: 1}; elements are written in the given order (Hill by default). */
export function countsToFormula(counts: ElementCounts, order: string[] = hillOrder(counts)): string {
  return order.map((s) => `${s}${(counts[s] ?? 0) === 1 ? '' : (counts[s] ?? 0)}`).join('')
}

/** "Ca(OH)2" → "Ca(OH)₂", "SO4^2-" → "SO₄²⁻". Display only; never parse the result. */
export function prettyFormula(ascii: string): string {
  const { body, charge } = parseCharge(ascii.replace(STATE_SUFFIX, ''))
  const state = STATE_SUFFIX.exec(ascii)?.[0] ?? ''
  // A digit is a subscript unless it starts a hydrate coefficient (right after "·").
  const sub = body.replace(/(·)?(\d+)/g, (_, dot: string | undefined, digits: string) =>
    dot ? `${dot}${digits}` : [...digits].map((d) => SUBSCRIPT_DIGITS[Number(d)]).join(''),
  )
  if (charge === 0) return sub + state
  const magnitude = Math.abs(charge) === 1 ? '' : [...String(Math.abs(charge))].map((d) => SUPERSCRIPT_DIGITS[Number(d)]).join('')
  return `${sub}${magnitude}${charge > 0 ? '⁺' : '⁻'}${state}`
}
