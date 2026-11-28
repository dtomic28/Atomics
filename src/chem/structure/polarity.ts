import { requireElement } from '../elements.ts'
import type { LewisStructure } from './lewis.ts'
import { components, neighbours, type MolGraph } from './molGraph.ts'
import { centerGeometry, domainDirections, type Vec3 } from './vsepr.ts'

export type BondType = 'nepolarna kovalentna' | 'polarna kovalentna' | 'ionska'

// Thresholds of the electronegativity difference used in Slovenian secondary-school textbooks:
// ΔEN < 0,4 non-polar covalent, 0,4–1,7 polar covalent, > 1,7 ionic. The boundaries are a teaching
// convention, not sharp physical limits, and the UI says so. The ionic class additionally requires a
// metal (UN 2025, p. 46: predict ionic bonds between metals and non-metals): H–F has ΔEN = 1,78 but
// is a polar covalent bond between two non-metals.
export const NONPOLAR_LIMIT = 0.4
export const IONIC_LIMIT = 1.7

export interface BondPolarity {
  readonly deltaEN: number
  readonly type: BondType
  /** Index (0 or 1, relative to the pair passed in) of the atom with δ⁻, or null for non-polar. */
  readonly negativeEnd: 0 | 1 | null
}

export function bondPolarity(symbolA: string, symbolB: string): BondPolarity {
  const a = requireElement(symbolA).electronegativity
  const b = requireElement(symbolB).electronegativity
  if (a === null || b === null) throw new Error(`Elektronegativnost ni znana za ${a === null ? symbolA : symbolB}.`)
  const deltaEN = Math.round(Math.abs(a - b) * 100) / 100
  const hasMetal = requireElement(symbolA).metalClass === 'kovina' || requireElement(symbolB).metalClass === 'kovina'
  const type: BondType =
    deltaEN < NONPOLAR_LIMIT
      ? 'nepolarna kovalentna'
      : deltaEN > IONIC_LIMIT && hasMetal
        ? 'ionska'
        : 'polarna kovalentna'
  return { deltaEN, type, negativeEnd: deltaEN < NONPOLAR_LIMIT ? null : a > b ? 0 : 1 }
}

export interface MoleculePolarity {
  readonly kind: 'polarna' | 'nepolarna' | 'ionska'
  readonly reason: string
}

/**
 * Polarity of a molecule from bond polarity and shape:
 *  - ions (charged atoms) → ionic compound
 *  - no polar bond → non-polar
 *  - one centre: bond dipoles are added as vectors along the ideal VSEPR directions; if they cancel
 *    (CO₂, CH₄ with equal ligands, BF₃, SF₆) the molecule is non-polar
 *  - two atoms with a polar bond, or several centres with polar bonds → polar. Symmetric molecules
 *    with several centres and polar bonds (e.g. trans-1,2-dikloroeten) are outside this level and are
 *    not recognised; none of the game's molecules is one.
 */
export function moleculePolarity(graph: MolGraph, lewis: LewisStructure): MoleculePolarity {
  if (graph.atoms.some((a) => (a.charge ?? 0) !== 0) && components(graph).length > 1) {
    return { kind: 'ionska', reason: 'Snov je zgrajena iz ionov (kationov in anionov), med katerimi so ionske vezi.' }
  }
  const polarBonds = graph.bonds.filter(
    (b) => bondPolarity(graph.atoms[b.a]!.symbol, graph.atoms[b.b]!.symbol).type !== 'nepolarna kovalentna',
  )
  const centres = graph.atoms.map((_, i) => i).filter((i) => neighbours(graph, i).length >= 2)
  if (polarBonds.length === 0) {
    // Bonds below the 0,4 limit are only "practically" non-polar. A single centre with lone pairs and
    // such bonds (H2S, PH3) is bent/pyramidal, so the small dipoles add up: weakly polar.
    const centre = centres.length === 1 ? centerGeometry(graph, lewis, centres[0]!) : null
    const slightlyPolar = graph.bonds.some((b) => bondPolarity(graph.atoms[b.a]!.symbol, graph.atoms[b.b]!.symbol).deltaEN > 0)
    if (centre && centre.lonePairs > 0 && slightlyPolar) {
      return {
        kind: 'polarna',
        reason: `Vezi so le šibko polarne (ΔEN < 0,4), a je molekula ${centre.shape} zaradi neveznih parov, zato je šibko polarna.`,
      }
    }
    return {
      kind: 'nepolarna',
      reason: 'Vse vezi so nepolarne (razlika elektronegativnosti je manjša od 0,4), zato je tudi molekula nepolarna.',
    }
  }
  if (graph.atoms.length === 2) {
    return { kind: 'polarna', reason: 'Dvoatomna molekula s polarno vezjo ima pozitivni in negativni pol, zato je polarna.' }
  }

  if (centres.length === 1) {
    const centre = centres[0]!
    const geometry = centerGeometry(graph, lewis, centre)
    if (geometry) {
      const dipole = centreDipole(graph, centre, geometry.domains, geometry.lonePairs)
      const sameLigands = new Set(neighbours(graph, centre).map((n) => graph.atoms[n.index]!.symbol)).size === 1
      if (dipole < 0.05 && sameLigands) {
        return {
          kind: 'nepolarna',
          reason: `Vezi so polarne, a je molekula simetrična (${geometry.shape}), zato se dipoli vezi izničijo.`,
        }
      }
      return {
        kind: 'polarna',
        reason:
          geometry.lonePairs > 0
            ? `Vezi so polarne in molekula ni simetrična (${geometry.shape} zaradi neveznih parov), zato se dipoli ne izničijo.`
            : `Vezi so polarne in se zaradi različnih vezanih atomov ne izničijo.`,
      }
    }
  }
  return { kind: 'polarna', reason: 'Molekula ima polarne vezi, ki niso simetrično razporejene, zato je polarna.' }
}

/** Magnitude of the summed bond dipoles around a centre (ΔEN as dipole length, ideal directions). */
function centreDipole(graph: MolGraph, centre: number, domains: number, lonePairs: number): number {
  const { bonds: directions } = domainDirections(domains, lonePairs)
  const ligands = neighbours(graph, centre)
  const centreEN = requireElement(graph.atoms[centre]!.symbol).electronegativity ?? 0
  const sum: [number, number, number] = [0, 0, 0]
  ligands.forEach((ligand, i) => {
    const direction: Vec3 = directions[i] ?? [0, 0, 0]
    const delta = (requireElement(graph.atoms[ligand.index]!.symbol).electronegativity ?? 0) - centreEN
    for (let k = 0; k < 3; k++) sum[k] = sum[k]! + direction[k]! * delta
  })
  return Math.hypot(...sum)
}
