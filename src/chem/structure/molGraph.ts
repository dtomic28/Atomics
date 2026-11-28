// Molecule as a graph: atoms are vertices, covalent bonds are edges with an order (1, 2, 3).
// Ionic species carry a charge per atom and no bond between the ions. This one representation is
// shared by Lewis structures, VSEPR shapes, polarity, formula types and the organic module.

export type BondOrder = 1 | 2 | 3

export interface MolAtom {
  readonly symbol: string
  /** Ionic or formal charge written on the atom (Na⁺ → 1, O²⁻ → -2). */
  readonly charge?: number
  /** Optional 2D drawing position (any unit; renderers rescale). */
  readonly x?: number
  readonly y?: number
}

export interface MolBond {
  readonly a: number
  readonly b: number
  readonly order: BondOrder
}

export interface MolGraph {
  readonly atoms: readonly MolAtom[]
  readonly bonds: readonly MolBond[]
}

/** Indices of the atoms bonded to atom `i`, with the bond order to each. */
export function neighbours(graph: MolGraph, i: number): { index: number; order: BondOrder }[] {
  const result: { index: number; order: BondOrder }[] = []
  for (const bond of graph.bonds) {
    if (bond.a === i) result.push({ index: bond.b, order: bond.order })
    else if (bond.b === i) result.push({ index: bond.a, order: bond.order })
  }
  return result
}

/** Sum of bond orders around atom `i` (number of shared electron pairs it takes part in). */
export const bondOrderSum = (graph: MolGraph, i: number): number =>
  neighbours(graph, i).reduce((sum, n) => sum + n.order, 0)

export const totalCharge = (graph: MolGraph): number => graph.atoms.reduce((sum, a) => sum + (a.charge ?? 0), 0)

/** Element counts of the whole graph, e.g. {C: 2, H: 6, O: 1}. */
export function elementCounts(graph: MolGraph): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const atom of graph.atoms) counts[atom.symbol] = (counts[atom.symbol] ?? 0) + 1
  return counts
}

/** Connected components (ions of an ionic compound are separate components). */
export function components(graph: MolGraph): number[][] {
  const seen = new Set<number>()
  const result: number[][] = []
  for (let start = 0; start < graph.atoms.length; start++) {
    if (seen.has(start)) continue
    const stack = [start]
    const component: number[] = []
    seen.add(start)
    while (stack.length) {
      const i = stack.pop()!
      component.push(i)
      for (const n of neighbours(graph, i)) {
        if (!seen.has(n.index)) {
          seen.add(n.index)
          stack.push(n.index)
        }
      }
    }
    result.push(component.sort((x, y) => x - y))
  }
  return result
}

/** Converts the sandbox's structures.json entry ({atoms, bonds:{from,to,order}}) to a MolGraph. */
export function fromSandboxStructure(structure: {
  atoms: readonly { symbol: string; charge?: string | number; x?: number; y?: number }[]
  bonds: readonly { from: number; to: number; order: number }[]
}): MolGraph {
  return {
    atoms: structure.atoms.map((atom) => ({
      symbol: atom.symbol,
      ...(atom.charge !== undefined ? { charge: parseChargeLabel(atom.charge) } : {}),
      ...(atom.x !== undefined ? { x: atom.x } : {}),
      ...(atom.y !== undefined ? { y: atom.y } : {}),
    })),
    bonds: structure.bonds.map((bond) => ({ a: bond.from, b: bond.to, order: bond.order as BondOrder })),
  }
}

/** "2+" → 2, "-" → -1, 3 → 3. */
export function parseChargeLabel(label: string | number): number {
  if (typeof label === 'number') return label
  const match = /^(\d*)([+-])$/.exec(label.trim())
  if (!match) return 0
  return (match[2] === '+' ? 1 : -1) * (Number(match[1]) || 1)
}
