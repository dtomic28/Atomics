import { requireElement, valenceElectrons } from '../elements.ts'
import { bondOrderSum, neighbours, type MolGraph } from './molGraph.ts'

export interface AtomElectrons {
  /** Valence (outer) electrons of the neutral atom. */
  readonly valence: number
  /** Electron pairs shared in bonds (sum of bond orders). */
  readonly bondingPairs: number
  /** Non-bonding (lone) electron pairs on the atom. */
  readonly lonePairs: number
  /** Unpaired electrons (radicals such as ·OH or ·CH₃ from the sandbox). */
  readonly unpaired: number
  /** Formal charge = valence − non-bonding electrons − bonding pairs. */
  readonly formalCharge: number
  /** Electrons around the atom in the Lewis structure (2 per bond + non-bonding). */
  readonly shellElectrons: number
}

export interface LewisStructure {
  readonly atoms: readonly AtomElectrons[]
  readonly totalValenceElectrons: number
  readonly bondingPairs: number
  readonly lonePairs: number
}

/**
 * How many electrons an atom "wants" around it: the duet for H/He, the octet for most main-group
 * atoms, fewer for Be (4) and B/Al (6), which are classic incomplete-octet examples (BeCl₂, BF₃).
 * A metal cation keeps an empty valence shell.
 */
function targetShell(symbol: string, charge: number): number {
  if (symbol === 'H' || symbol === 'He') return 2
  if (symbol === 'Be') return 4
  if (symbol === 'B' || symbol === 'Al') return 6
  const element = requireElement(symbol)
  if (element.metalClass === 'kovina' && charge > 0) return 0
  return 8
}

/**
 * Distributes the non-bonding electrons of a molecule (or ion) the way the textbook procedure does:
 *  1. total valence electrons = Σ valence − total charge
 *  2. subtract 2 electrons per shared pair (bonds are given by the graph)
 *  3. complete the octets of the most electronegative atoms first (terminal atoms before the centre)
 *  4. electrons that remain go to the central atom (expanded octet: XeF₂, SF₄, I₃⁻ …)
 * Odd electron counts leave one unpaired electron (radicals).
 *
 * The bond orders come from the graph, so formal charges follow from the electron count: for C≡O
 * this yields one lone pair on each atom and formal charges −1 (C) and +1 (O), as in textbooks.
 */
export function lewisStructure(graph: MolGraph): LewisStructure {
  const n = graph.atoms.length
  const valence = graph.atoms.map((atom) => {
    const v = valenceElectrons(requireElement(atom.symbol))
    if (v === null) throw new Error(`Lewisova struktura ni definirana za prehodni element ${atom.symbol}.`)
    return v
  })
  const bonding = graph.atoms.map((_, i) => bondOrderSum(graph, i))
  const charge = graph.atoms.reduce((sum, a) => sum + (a.charge ?? 0), 0)
  const total = valence.reduce((s, v) => s + v, 0) - charge
  const bondingPairs = graph.bonds.reduce((s, b) => s + b.order, 0)
  let remaining = total - 2 * bondingPairs
  if (remaining < 0) throw new Error('Preveč vezi za število valenčnih elektronov.')

  const nonBonding = new Array<number>(n).fill(0)

  // Terminal atoms (≤ 1 neighbour) first, then by electronegativity, highest first.
  const order = [...Array(n).keys()].sort((x, y) => {
    const tx = neighbours(graph, x).length <= 1 ? 0 : 1
    const ty = neighbours(graph, y).length <= 1 ? 0 : 1
    if (tx !== ty) return tx - ty
    const ex = requireElement(graph.atoms[x]!.symbol).electronegativity ?? 0
    const ey = requireElement(graph.atoms[y]!.symbol).electronegativity ?? 0
    return ey - ex
  })
  for (const i of order) {
    const need = Math.max(0, targetShell(graph.atoms[i]!.symbol, graph.atoms[i]!.charge ?? 0) - 2 * bonding[i]!)
    const give = Math.min(need, remaining)
    nonBonding[i] = give
    remaining -= give
  }

  // Leftover electrons: expanded octet on the atom with most neighbours (lowest EN on ties).
  if (remaining > 0) {
    const central = [...Array(n).keys()].sort((x, y) => {
      const dx = neighbours(graph, y).length - neighbours(graph, x).length
      if (dx !== 0) return dx
      return (requireElement(graph.atoms[x]!.symbol).electronegativity ?? 0) - (requireElement(graph.atoms[y]!.symbol).electronegativity ?? 0)
    })[0]!
    // Only period ≥ 3 atoms can exceed the octet; otherwise the electrons stay unpaired on the centre
    // (e.g. radicals), which the same assignment handles.
    nonBonding[central] = nonBonding[central]! + remaining
    remaining = 0
  }

  const atoms = graph.atoms.map((_, i) => {
    const nb = nonBonding[i]!
    return {
      valence: valence[i]!,
      bondingPairs: bonding[i]!,
      lonePairs: Math.floor(nb / 2),
      unpaired: nb % 2,
      formalCharge: valence[i]! - nb - bonding[i]!,
      shellElectrons: nb + 2 * bonding[i]!,
    }
  })
  return {
    atoms,
    totalValenceElectrons: total,
    bondingPairs,
    lonePairs: atoms.reduce((s, a) => s + a.lonePairs, 0),
  }
}
