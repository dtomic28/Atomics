import { layout2d, type Point } from './layout2d.ts'
import { lewisStructure, type LewisStructure } from './lewis.ts'
import type { MolGraph } from './molGraph.ts'
import { bondPolarity, moleculePolarity, type BondPolarity, type MoleculePolarity } from './polarity.ts'
import { allCenters, centerGeometry, type CenterGeometry } from './vsepr.ts'

export interface BondInfo {
  readonly a: number
  readonly b: number
  readonly order: number
  readonly polarity: BondPolarity
}

export interface MoleculeAnalysis {
  readonly graph: MolGraph
  readonly lewis: LewisStructure
  readonly centres: readonly CenterGeometry[]
  readonly bonds: readonly BondInfo[]
  readonly polarity: MoleculePolarity
  readonly layout: readonly Point[]
}

/** Everything the electron view needs, computed once per molecule. */
export function analyzeMolecule(graph: MolGraph): MoleculeAnalysis {
  const lewis = lewisStructure(graph)
  const centres = allCenters(graph, lewis)
  const isLinear = (atom: number) => centerGeometry(graph, lewis, atom)?.shape === 'linearna'
  return {
    graph,
    lewis,
    centres,
    bonds: graph.bonds.map((b) => ({
      a: b.a,
      b: b.b,
      order: b.order,
      polarity: bondPolarity(graph.atoms[b.a]!.symbol, graph.atoms[b.b]!.symbol),
    })),
    polarity: moleculePolarity(graph, lewis),
    layout: layout2d(graph, isLinear),
  }
}
