import { requireElement, valenceElectrons } from './elements.ts'

export type SubshellType = 's' | 'p' | 'd' | 'f'

export interface Subshell {
  /** Principal quantum number (shell, "lupina"). */
  readonly n: number
  readonly type: SubshellType
  readonly electrons: number
}

const CAPACITY: Record<SubshellType, number> = { s: 2, p: 6, d: 10, f: 14 }
const L_VALUE: Record<SubshellType, number> = { s: 0, p: 1, d: 2, f: 3 }

// Aufbau (Madelung) order: by n + l, then by n.
const AUFBAU: readonly { n: number; type: SubshellType }[] = (() => {
  const list: { n: number; type: SubshellType }[] = []
  for (let n = 1; n <= 7; n++) {
    for (const type of ['s', 'p', 'd', 'f'] as const) if (L_VALUE[type] < n) list.push({ n, type })
  }
  return list.sort((a, b) => a.n + L_VALUE[a.type] - (b.n + L_VALUE[b.type]) || a.n - b.n)
})()

// Ground-state configurations that differ from the Madelung rule, for elements this app covers.
// (Half-filled/filled d subshells for Cr, Cu, Ag, Au; Pt 5d⁹6s¹; U has 5f³6d¹7s².)
const EXCEPTIONS: Readonly<Record<string, readonly [number, SubshellType, number][]>> = {
  Cr: [[3, 'd', 5], [4, 's', 1]],
  Cu: [[3, 'd', 10], [4, 's', 1]],
  Ag: [[4, 'd', 10], [5, 's', 1]],
  Pt: [[5, 'd', 9], [6, 's', 1]],
  Au: [[5, 'd', 10], [6, 's', 1]],
  U: [[5, 'f', 3], [6, 'd', 1], [7, 's', 2]],
}

const NOBLE_GASES: readonly [string, number][] = [
  ['Rn', 86],
  ['Xe', 54],
  ['Kr', 36],
  ['Ar', 18],
  ['Ne', 10],
  ['He', 2],
]

function fill(electrons: number): Subshell[] {
  const result: Subshell[] = []
  let left = electrons
  for (const { n, type } of AUFBAU) {
    if (left <= 0) break
    const count = Math.min(CAPACITY[type], left)
    result.push({ n, type, electrons: count })
    left -= count
  }
  return result
}

/** Ground-state electron configuration of a neutral atom, ordered by shell (1s 2s 2p 3s …). */
export function electronConfiguration(symbol: string): Subshell[] {
  const { z } = requireElement(symbol)
  const subshells = fill(z)
  const exception = EXCEPTIONS[symbol]
  if (exception) {
    for (const [n, type, electrons] of exception) {
      const existing = subshells.find((s) => s.n === n && s.type === type)
      const index = existing ? subshells.indexOf(existing) : -1
      const updated = { n, type, electrons }
      if (index >= 0) subshells[index] = updated
      else subshells.push(updated)
    }
    // Remove subshells emptied by the exception (e.g. U has no 4f→5f shift issues, kept generic).
    const total = subshells.reduce((s, x) => s + x.electrons, 0)
    if (total !== z) throw new Error(`Izjema za ${symbol} ne da ${z} elektronov.`)
  }
  return subshells.filter((s) => s.electrons > 0).sort((a, b) => a.n - b.n || L_VALUE[a.type] - L_VALUE[b.type])
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const sup = (n: number) => [...String(n)].map((d) => SUPERSCRIPT[Number(d)]).join('')

const format = (subshells: readonly Subshell[]) => subshells.map((s) => `${s.n}${s.type}${sup(s.electrons)}`).join(' ')

/** "1s² 2s² 2p⁶ 3s¹" */
export const longConfiguration = (symbol: string): string => format(electronConfiguration(symbol))

/** "[Ne] 3s¹" – the core is the preceding noble gas. */
export function nobleGasConfiguration(symbol: string): string {
  const { z } = requireElement(symbol)
  const core = NOBLE_GASES.find(([, coreZ]) => coreZ < z)
  if (!core) return longConfiguration(symbol)
  const coreSubshells = electronConfiguration(core[0])
  const own = electronConfiguration(symbol).filter((s) => {
    const inCore = coreSubshells.find((c) => c.n === s.n && c.type === s.type)
    return !inCore || inCore.electrons !== s.electrons
  })
  return `[${core[0]}] ${format(own)}`
}

/** Electrons per shell (K, L, M …), the simple model learners know from primary school. */
export function shellOccupancy(symbol: string): number[] {
  const shells: number[] = []
  for (const s of electronConfiguration(symbol)) shells[s.n - 1] = (shells[s.n - 1] ?? 0) + s.electrons
  return Array.from(shells, (x) => x ?? 0)
}

/** One orbital box: 0, 1 (↑) or 2 (↑↓) electrons. */
export type OrbitalBox = 0 | 1 | 2

/**
 * Orbital diagram ("diagram/grafični zapis", UN 2025, p. 38) of a subshell: Hund's rule puts one
 * electron in every orbital before pairing, so 2p⁴ is [↑↓][↑][↑].
 */
export function orbitalBoxes(subshell: Subshell): OrbitalBox[] {
  const orbitals = CAPACITY[subshell.type] / 2
  const boxes = new Array<OrbitalBox>(orbitals).fill(0)
  for (let e = 0; e < subshell.electrons; e++) {
    const i = e % orbitals
    boxes[i] = (boxes[i]! + 1) as OrbitalBox
  }
  return boxes
}

/** Unpaired electrons ("samski elektroni") in the ground state. */
export const unpairedElectrons = (symbol: string): number =>
  electronConfiguration(symbol).reduce((sum, s) => sum + orbitalBoxes(s).filter((b) => b === 1).length, 0)

/** Valence electrons (main-group elements) with the subshells they occupy, e.g. O → 6 in 2s² 2p⁴. */
export function valenceShell(symbol: string): { count: number | null; subshells: Subshell[] } {
  const element = requireElement(symbol)
  const outer = Math.max(...electronConfiguration(symbol).map((s) => s.n))
  return {
    count: valenceElectrons(element),
    subshells: electronConfiguration(symbol).filter((s) => s.n === outer && (s.type === 's' || s.type === 'p')),
  }
}
