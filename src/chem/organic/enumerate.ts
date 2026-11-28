import type { MolGraph } from '../structure/molGraph.ts'
import { canonicalCode } from './canonical.ts'
import { addAtom, freeValence, setBondOrder } from './skeleton.ts'

export type HydrocarbonFamily = 'alkan' | 'alken' | 'alkin'

/** General formula of the acyclic family (UN 2025, p. 115: "splošna formula"). */
export function generalFormula(family: HydrocarbonFamily, n: number): { C: number; H: number } {
  const H = family === 'alkan' ? 2 * n + 2 : family === 'alken' ? 2 * n : 2 * n - 2
  return { C: n, H }
}

export const FAMILY_LABELS: Readonly<Record<HydrocarbonFamily, string>> = {
  alkan: 'alkani (CₙH₂ₙ₊₂)',
  alken: 'alkeni (CₙH₂ₙ)',
  alkin: 'alkini (CₙH₂ₙ₋₂)',
}

// Results are cached per (family, n): enumeration is deterministic and the UI asks repeatedly.
const cache = new Map<string, readonly MolGraph[]>()

/**
 * All carbon skeletons (acyclic, saturated) with n carbons, each constitutional isomer once.
 * Grows skeletons one carbon at a time and keeps one representative per canonical code.
 * Counts: 1, 1, 1, 2, 3, 5, 9, 18 for n = 1 … 8.
 */
function alkaneSkeletons(n: number): readonly MolGraph[] {
  const key = `alkan-${n}`
  const cached = cache.get(key)
  if (cached) return cached
  let level = new Map<string, MolGraph>([['C', { atoms: [{ symbol: 'C' }], bonds: [] }]])
  for (let size = 2; size <= n; size++) {
    const next = new Map<string, MolGraph>()
    for (const graph of level.values()) {
      for (let attach = 0; attach < graph.atoms.length; attach++) {
        if (freeValence(graph, attach) === 0) continue
        const grown = addAtom(graph, 'C', attach)
        const code = canonicalCode(grown)
        if (!next.has(code)) next.set(code, grown)
      }
    }
    level = next
  }
  const result = [...level.values()]
  cache.set(key, result)
  return result
}

/**
 * Structural isomers of the acyclic family with n carbons and (for alkenes/alkynes) exactly one
 * multiple bond. Cycloalkanes (also CₙH₂ₙ) and cis/trans stereoisomers are intentionally not part
 * of this set: the curriculum treats ring and stereoisomerism separately.
 * Counts for alkenes n = 2…7: 1, 1, 3, 5, 13, 27; alkynes: 1, 1, 2, 3, 7, 14.
 */
export function isomers(family: HydrocarbonFamily, n: number): readonly MolGraph[] {
  if (n < 1 || (family !== 'alkan' && n < 2)) return []
  const key = `${family}-${n}`
  const cached = cache.get(key)
  if (cached) return cached
  const alkanes = alkaneSkeletons(n)
  if (family === 'alkan') return alkanes

  const order = family === 'alken' ? 2 : 3
  const found = new Map<string, MolGraph>()
  for (const graph of alkanes) {
    for (const bond of graph.bonds) {
      // Both carbons need order − 1 more free valences to upgrade a single bond.
      if (freeValence(graph, bond.a) < order - 1 || freeValence(graph, bond.b) < order - 1) continue
      const upgraded = setBondOrder(graph, bond.a, bond.b, order)
      const code = canonicalCode(upgraded)
      if (!found.has(code)) found.set(code, upgraded)
    }
  }
  const result = [...found.values()]
  cache.set(key, result)
  return result
}
