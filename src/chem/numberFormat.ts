import { roundSignificant } from './random.ts'

/**
 * Slovenian number display: decimal comma, `significant` significant figures, trailing zeros kept
 * (3,40 g tells the learner the precision). Very small/large values switch to "×10^n".
 */
export function formatNumber(value: number, significant = 3): string {
  if (!Number.isFinite(value)) return '—'
  if (value === 0) return '0'
  const rounded = roundSignificant(value, significant)
  const magnitude = Math.floor(Math.log10(Math.abs(rounded)))
  if (magnitude >= 6 || magnitude <= -4) {
    const mantissa = rounded / 10 ** magnitude
    return `${mantissa.toFixed(Math.max(0, significant - 1)).replace('.', ',')} × 10${superscript(magnitude)}`
  }
  const decimals = Math.max(0, significant - 1 - magnitude)
  return rounded.toFixed(decimals).replace('.', ',')
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹'
function superscript(n: number): string {
  return (n < 0 ? '⁻' : '') + [...String(Math.abs(n))].map((d) => SUPERSCRIPTS[Number(d)]).join('')
}

/**
 * Parses a learner's numeric answer: accepts decimal comma or point, spaces as thousands
 * separators, "e" notation and "×10^n" / "x10^n". Returns null when it is not a number.
 */
export function parseNumber(input: string): number | null {
  let text = input.trim().replace(/\s+/g, '').replace(/,/g, '.')
  // "1.5×10^-3", "1.5x10^-3", "1.5*10^-3", "1.5·10⁻³" → "1.5e-3"
  text = text
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (s) => '^' + [...s].map((c) => (c === '⁻' ? '-' : String(SUPERSCRIPTS.indexOf(c)))).join(''))
    .replace(/[×x*·]10\^?(-?\d+)/i, 'e$1')
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(text)) return null
  const value = Number(text)
  return Number.isFinite(value) ? value : null
}
