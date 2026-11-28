import { countsToFormula, hillOrder } from '../formula.ts'
import { elementCounts, neighbours, type BondOrder, type MolGraph } from './molGraph.ts'

export type FormulaType = 'molecular' | 'rational' | 'structural' | 'skeletal'

export const FORMULA_TYPE_LABELS: Readonly<Record<FormulaType, string>> = {
  molecular: 'molekulska',
  rational: 'racionalna',
  structural: 'strukturna',
  skeletal: 'skeletna',
}

/** True when the molecule contains carbon bonded to hydrogen (an organic molecule at this level). */
export function isOrganic(graph: MolGraph): boolean {
  return graph.bonds.some((b) => {
    const pair = [graph.atoms[b.a]!.symbol, graph.atoms[b.b]!.symbol]
    return pair.includes('C') && (pair.includes('H') || pair.every((s) => s === 'C'))
  })
}

/** Molecular formula; the Hill order (C, H, rest alphabetical) for organic molecules. */
export function molecularFormula(graph: MolGraph): string {
  const counts = elementCounts(graph)
  return countsToFormula(counts, hillOrder(counts))
}

/** Heavy-atom skeleton: all atoms except hydrogens, with the number of H on each heavy atom. */
export interface Skeleton {
  readonly graph: MolGraph
  /** skeleton index → index in the full graph */
  readonly original: readonly number[]
  readonly hydrogens: readonly number[]
}

export function skeleton(graph: MolGraph): Skeleton {
  const original = graph.atoms.map((_, i) => i).filter((i) => graph.atoms[i]!.symbol !== 'H')
  const position = new Map(original.map((full, i) => [full, i]))
  const hydrogens = original.map((i) => neighbours(graph, i).filter((n) => graph.atoms[n.index]!.symbol === 'H').length)
  const bonds = graph.bonds
    .filter((b) => position.has(b.a) && position.has(b.b))
    .map((b) => ({ a: position.get(b.a)!, b: position.get(b.b)!, order: b.order }))
  return { graph: { atoms: original.map((i) => graph.atoms[i]!), bonds }, original, hydrogens }
}

/** "CH3", "CH2", "OH", "C" – an atom with its hydrogens as written in condensed formulas. */
function group(symbol: string, hydrogens: number): string {
  if (hydrogens === 0) return symbol
  return `${symbol}H${hydrogens === 1 ? '' : hydrogens}`
}

const BOND_SIGN: Readonly<Record<BondOrder, string>> = { 1: '', 2: '=', 3: '≡' }

/**
 * Rational (condensed) formula of an acyclic molecule, e.g. CH3CH2OH, CH3CH(CH3)CH3,
 * CH2=CHCH2CH3, CH≡CH. The main chain is the longest path through heavy atoms, oriented so that a
 * carbon starts it; branches are written in parentheses after the atom they hang on, identical
 * branches are merged (C(CH3)2). Double and triple bonds in the chain are shown with = and ≡, as in
 * Slovenian textbooks. Returns null for rings (no unique condensed form at this level).
 */
export function rationalFormula(graph: MolGraph): string | null {
  const sk = skeleton(graph)
  const g = sk.graph
  if (g.atoms.length === 0) return molecularFormula(graph)
  if (g.bonds.length !== g.atoms.length - countComponents(g)) return null // has a ring

  const path = orientPath(longestPath(g), g)
  const onPath = new Set(path)

  // Depth of the subtree below `atom` (coming from `parent`): the deepest child continues the
  // branch's own chain without brackets, like the main chain does.
  const depth = (atom: number, parent: number): number =>
    1 + Math.max(0, ...neighbours(g, atom).filter((n) => n.index !== parent).map((n) => depth(n.index, atom)))

  const branchText = (atom: number, parent: number): string => {
    const children = neighbours(g, atom)
      .filter((n) => n.index !== parent)
      .sort((x, y) => depth(y.index, atom) - depth(x.index, atom))
    const [main, ...side] = children
    const head = group(g.atoms[atom]!.symbol, sk.hydrogens[atom]!)
    const sides = side.map((c) => wrap(branchText(c.index, atom))).join('')
    return `${head}${sides}${main ? `${BOND_SIGN[main.order]}${branchText(main.index, atom)}` : ''}`
  }

  let text = ''
  path.forEach((atom, k) => {
    if (k > 0) {
      const order = neighbours(g, atom).find((n) => n.index === path[k - 1])!.order
      text += BOND_SIGN[order]
    }
    text += group(g.atoms[atom]!.symbol, sk.hydrogens[atom]!)
    const branches = neighbours(g, atom)
      .filter((n) => !onPath.has(n.index))
      .map((n) => branchText(n.index, atom))
    // Merge identical branches: C(CH3)(CH3) → C(CH3)2.
    const counted = new Map<string, number>()
    for (const b of branches) counted.set(b, (counted.get(b) ?? 0) + 1)
    for (const [b, count] of counted) {
      // A single-atom heteroatom branch at the chain end reads naturally without brackets (CH3CH2OH).
      const isLast = k === path.length - 1
      text += count === 1 && isLast && /^[A-GI-Z][a-z]?H?\d*$/.test(b) && !b.startsWith('C') ? b : `${wrap(b)}${count > 1 ? count : ''}`
    }
  })
  return text
}

const wrap = (s: string) => `(${s})`

function countComponents(g: MolGraph): number {
  const seen = new Set<number>()
  let count = 0
  for (let i = 0; i < g.atoms.length; i++) {
    if (seen.has(i)) continue
    count++
    const stack = [i]
    seen.add(i)
    while (stack.length) {
      const x = stack.pop()!
      for (const n of neighbours(g, x)) {
        if (seen.has(n.index)) continue
        seen.add(n.index)
        stack.push(n.index)
      }
    }
  }
  return count
}

/** Longest simple path in a tree, found with two breadth-first searches. Prefers carbon ends. */
export function longestPath(g: MolGraph): number[] {
  const farthest = (start: number) => {
    const parent = new Map<number, number | null>([[start, null]])
    const queue = [start]
    let last = start
    while (queue.length) {
      const x = queue.shift()!
      last = x
      for (const n of neighbours(g, x)) {
        if (!parent.has(n.index)) {
          parent.set(n.index, x)
          queue.push(n.index)
        }
      }
    }
    // Among the farthest atoms prefer carbon (the chain should start with a carbon group).
    const depth = (x: number) => {
      let d = 0
      for (let p = parent.get(x); p !== null && p !== undefined; p = parent.get(p)) d++
      return d
    }
    const maxDepth = depth(last)
    const candidates = [...parent.keys()].filter((x) => depth(x) === maxDepth)
    const end = candidates.find((x) => g.atoms[x]!.symbol === 'C') ?? last
    const path: number[] = []
    for (let x: number | null | undefined = end; x !== null && x !== undefined; x = parent.get(x)) path.push(x)
    return path
  }
  const startCandidates = g.atoms.map((_, i) => i)
  const start = startCandidates.find((i) => g.atoms[i]!.symbol === 'C') ?? 0
  const first = farthest(start)
  return farthest(first[0]!)
}

/** Writes the chain from the end that starts with carbon and, on ties, with the multiple bond first. */
function orientPath(path: number[], g: MolGraph): number[] {
  const reversed = [...path].reverse()
  const score = (p: number[]) => {
    const startsWithCarbon = g.atoms[p[0]!]!.symbol === 'C' ? 0 : 1
    const firstMultiple = p.findIndex((atom, k) => k > 0 && neighbours(g, atom).find((n) => n.index === p[k - 1])!.order > 1)
    return [startsWithCarbon, firstMultiple < 0 ? Infinity : firstMultiple]
  }
  const [a0, a1] = score(path)
  const [b0, b1] = score(reversed)
  return a0! < b0! || (a0 === b0 && a1! <= b1!) ? path : reversed
}
