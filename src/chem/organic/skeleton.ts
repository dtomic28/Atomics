import type { BondOrder, MolAtom, MolBond, MolGraph } from '../structure/molGraph.ts'
import { neighbours } from '../structure/molGraph.ts'

// Organic molecules are stored as their heavy-atom skeleton (C, halogens, O of –OH) with implicit
// hydrogens: a carbon has 4 − (sum of bond orders) hydrogens, an oxygen 2 − sum. This keeps isomer
// enumeration and naming small and fast; `withHydrogens` expands to the full graph when Lewis
// structures, VSEPR shapes or condensed formulas are needed.

export type HeavySymbol = 'C' | 'O' | 'F' | 'Cl' | 'Br' | 'I'

const VALENCE: Readonly<Record<string, number>> = { C: 4, O: 2, F: 1, Cl: 1, Br: 1, I: 1, N: 3 }

export function hydrogenCount(graph: MolGraph, atom: number): number {
  const used = neighbours(graph, atom).reduce((sum, n) => sum + n.order, 0)
  return Math.max(0, (VALENCE[graph.atoms[atom]!.symbol] ?? 0) - used)
}

/** Free valence left on an atom (how many more bonds it can make). */
export const freeValence = hydrogenCount

/** Full graph with explicit hydrogens appended after the heavy atoms (heavy indices unchanged). */
export function withHydrogens(skeleton: MolGraph): MolGraph {
  const atoms: MolAtom[] = skeleton.atoms.map(({ symbol }) => ({ symbol }))
  const bonds: MolBond[] = [...skeleton.bonds]
  skeleton.atoms.forEach((_, i) => {
    for (let h = 0; h < hydrogenCount(skeleton, i); h++) {
      bonds.push({ a: i, b: atoms.length, order: 1 })
      atoms.push({ symbol: 'H' })
    }
  })
  return { atoms, bonds }
}

/** Molecular formula counts including the implicit hydrogens. */
export function skeletonCounts(skeleton: MolGraph): Record<string, number> {
  const counts: Record<string, number> = {}
  skeleton.atoms.forEach((atom, i) => {
    counts[atom.symbol] = (counts[atom.symbol] ?? 0) + 1
    const h = hydrogenCount(skeleton, i)
    if (h) counts.H = (counts.H ?? 0) + h
  })
  return counts
}

export const carbonIndices = (graph: MolGraph): number[] =>
  graph.atoms.map((a, i) => (a.symbol === 'C' ? i : -1)).filter((i) => i >= 0)

/** Immutable helpers for building skeletons step by step. */
export function addAtom(graph: MolGraph, symbol: HeavySymbol, attachTo: number | null, order: BondOrder = 1): MolGraph {
  const index = graph.atoms.length
  return {
    atoms: [...graph.atoms, { symbol }],
    bonds: attachTo === null ? [...graph.bonds] : [...graph.bonds, { a: attachTo, b: index, order }],
  }
}

export function setBondOrder(graph: MolGraph, a: number, b: number, order: BondOrder): MolGraph {
  return {
    atoms: graph.atoms,
    bonds: graph.bonds.map((bond) => ((bond.a === a && bond.b === b) || (bond.a === b && bond.b === a) ? { ...bond, order } : bond)),
  }
}

export function removeAtom(graph: MolGraph, index: number): MolGraph {
  const remap = (i: number) => (i > index ? i - 1 : i)
  return {
    atoms: graph.atoms.filter((_, i) => i !== index),
    bonds: graph.bonds.filter((b) => b.a !== index && b.b !== index).map((b) => ({ ...b, a: remap(b.a), b: remap(b.b) })),
  }
}

/** A straight chain of n carbons with optional multiple bond between `at` and `at + 1` (0-based). */
export function chain(n: number, multiple?: { at: number; order: BondOrder }): MolGraph {
  let graph: MolGraph = { atoms: [], bonds: [] }
  for (let i = 0; i < n; i++) graph = addAtom(graph, 'C', i === 0 ? null : i - 1)
  if (multiple) graph = setBondOrder(graph, multiple.at, multiple.at + 1, multiple.order)
  return graph
}

export type CarbonType = 'primarni' | 'sekundarni' | 'terciarni' | 'kvartarni'

/**
 * Classification of carbon atoms by the number of carbon neighbours (UN 2025, p. 115):
 * 1 → primary, 2 → secondary, 3 → tertiary, 4 → quaternary. Methane's carbon has no carbon
 * neighbour and is reported as primary by convention of the textbooks (or null here).
 */
export function carbonType(graph: MolGraph, atom: number): CarbonType | null {
  if (graph.atoms[atom]?.symbol !== 'C') return null
  const carbons = neighbours(graph, atom).filter((n) => graph.atoms[n.index]!.symbol === 'C').length
  return (['primarni', 'primarni', 'sekundarni', 'terciarni', 'kvartarni'] as const)[carbons] ?? null
}

/** 'alkan' | 'alken' | 'alkin' for hydrocarbons; null if it contains other elements. */
export function hydrocarbonClass(graph: MolGraph): 'alkan' | 'alken' | 'alkin' | null {
  if (graph.atoms.some((a) => a.symbol !== 'C')) return null
  if (graph.bonds.some((b) => b.order === 3)) return 'alkin'
  if (graph.bonds.some((b) => b.order === 2)) return 'alken'
  return 'alkan'
}

/** Heavy-atom skeleton of a full graph (drops hydrogens), e.g. from parseSmiles. */
export function skeletonOf(graph: MolGraph): MolGraph {
  const keep = graph.atoms.map((a, i) => (a.symbol === 'H' ? -1 : i)).filter((i) => i >= 0)
  const position = new Map(keep.map((full, i) => [full, i]))
  return {
    atoms: keep.map((i) => ({ symbol: graph.atoms[i]!.symbol })),
    bonds: graph.bonds
      .filter((b) => position.has(b.a) && position.has(b.b))
      .map((b) => ({ a: position.get(b.a)!, b: position.get(b.b)!, order: b.order })),
  }
}
