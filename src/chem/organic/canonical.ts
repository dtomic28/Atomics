import type { MolGraph } from '../structure/molGraph.ts'
import { neighbours } from '../structure/molGraph.ts'

// Canonical code of an acyclic molecule (a labelled tree with bond orders): two skeletons get the
// same code exactly when they are the same constitutional isomer. The code of a subtree rooted at
// `atom` is its symbol followed by the sorted codes of its children, each prefixed with the bond
// order (AHU tree canonisation). The molecule's code is the smallest code over all roots; with
// at most ~12 heavy atoms the O(n²) cost is negligible and the result is easy to reason about.

const BOND_MARK = ['', '-', '=', '#'] as const

function rootedCode(graph: MolGraph, atom: number, parent: number): string {
  const children = neighbours(graph, atom)
    .filter((n) => n.index !== parent)
    .map((n) => `${BOND_MARK[n.order]}${rootedCode(graph, n.index, atom)}`)
    .sort()
  return `${graph.atoms[atom]!.symbol}${children.length ? `(${children.join(',')})` : ''}`
}

export function canonicalCode(graph: MolGraph): string {
  if (graph.atoms.length === 0) return ''
  if (graph.bonds.length !== graph.atoms.length - 1) throw new Error('Kanonična koda je definirana samo za aciklične molekule.')
  let best: string | null = null
  for (let root = 0; root < graph.atoms.length; root++) {
    const code = rootedCode(graph, root, -1)
    if (best === null || code < best) best = code
  }
  return best!
}

/** True when both skeletons are the same constitutional isomer. */
export const sameMolecule = (a: MolGraph, b: MolGraph): boolean => canonicalCode(a) === canonicalCode(b)
