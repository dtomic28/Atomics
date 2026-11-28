import type { MolGraph } from './molGraph.ts'
import { parseSmiles } from './smiles.ts'

export interface LibraryMolecule {
  readonly id: string
  readonly name: string
  /** Molecular formula for display (ASCII, prettified by the UI). */
  readonly formula: string
  /** Rational (condensed) formula; omitted when it equals the molecular formula. */
  readonly rational?: string
  readonly smiles: string
  /** Group shown in the picker. */
  readonly group: 'oblike molekul' | 'molekule elementov' | 'organske molekule' | 'ioni'
  readonly organic?: boolean
}

// Molecules named by the curriculum for shapes and Lewis structures (UN 2025, p. 46 and p. 48):
// H2O, CO2, NH3, BeCl2, BF3, CH4, P4, PF5, SF6, ethane, ethene, ethyne, methanol, ethanol, and the
// molecules of polyatomic elements (H2, halogens, O2, N2, white phosphorus). A few analogues
// (H2S, PCl3, SO2, SO3, XeF2, XeF4, SF4, ClF3, CCl4) show the remaining shapes and polarity cases.
export const MOLECULE_LIBRARY: readonly LibraryMolecule[] = [
  { id: 'H2O', name: 'voda', formula: 'H2O', smiles: 'O', group: 'oblike molekul' },
  { id: 'CO2', name: 'ogljikov dioksid', formula: 'CO2', smiles: 'O=C=O', group: 'oblike molekul' },
  { id: 'NH3', name: 'amoniak', formula: 'NH3', smiles: 'N', group: 'oblike molekul' },
  { id: 'BeCl2', name: 'berilijev diklorid', formula: 'BeCl2', smiles: 'Cl[Be]Cl', group: 'oblike molekul' },
  { id: 'BF3', name: 'borov trifluorid', formula: 'BF3', smiles: 'FB(F)F', group: 'oblike molekul' },
  { id: 'CH4', name: 'metan', formula: 'CH4', smiles: 'C', group: 'oblike molekul' },
  { id: 'PF5', name: 'fosforjev pentafluorid', formula: 'PF5', smiles: 'FP(F)(F)(F)F', group: 'oblike molekul' },
  { id: 'SF6', name: 'žveplov heksafluorid', formula: 'SF6', smiles: 'FS(F)(F)(F)(F)F', group: 'oblike molekul' },
  { id: 'H2S', name: 'vodikov sulfid', formula: 'H2S', smiles: 'S', group: 'oblike molekul' },
  { id: 'PCl3', name: 'fosforjev triklorid', formula: 'PCl3', smiles: 'ClP(Cl)Cl', group: 'oblike molekul' },
  { id: 'SO2', name: 'žveplov dioksid', formula: 'SO2', smiles: 'O=S=O', group: 'oblike molekul' },
  { id: 'SO3', name: 'žveplov trioksid', formula: 'SO3', smiles: 'O=S(=O)=O', group: 'oblike molekul' },
  { id: 'CCl4', name: 'ogljikov tetraklorid', formula: 'CCl4', smiles: 'ClC(Cl)(Cl)Cl', group: 'oblike molekul' },
  { id: 'CH3Cl', name: 'klorometan', formula: 'CH3Cl', smiles: 'CCl', group: 'oblike molekul', organic: true },
  { id: 'SF4', name: 'žveplov tetrafluorid', formula: 'SF4', smiles: 'FS(F)(F)F', group: 'oblike molekul' },
  { id: 'ClF3', name: 'klorov trifluorid', formula: 'ClF3', smiles: 'F[Cl](F)F', group: 'oblike molekul' },
  { id: 'XeF2', name: 'ksenonov difluorid', formula: 'XeF2', smiles: 'F[Xe]F', group: 'oblike molekul' },
  { id: 'XeF4', name: 'ksenonov tetrafluorid', formula: 'XeF4', smiles: 'F[Xe](F)(F)F', group: 'oblike molekul' },
  { id: 'HF', name: 'vodikov fluorid', formula: 'HF', smiles: 'F', group: 'oblike molekul' },
  { id: 'H2', name: 'vodik', formula: 'H2', smiles: '[H][H]', group: 'molekule elementov' },
  { id: 'F2', name: 'fluor', formula: 'F2', smiles: 'FF', group: 'molekule elementov' },
  { id: 'Cl2', name: 'klor', formula: 'Cl2', smiles: 'ClCl', group: 'molekule elementov' },
  { id: 'Br2', name: 'brom', formula: 'Br2', smiles: 'BrBr', group: 'molekule elementov' },
  { id: 'I2', name: 'jod', formula: 'I2', smiles: 'II', group: 'molekule elementov' },
  { id: 'O2', name: 'kisik', formula: 'O2', smiles: 'O=O', group: 'molekule elementov' },
  { id: 'N2', name: 'dušik', formula: 'N2', smiles: 'N#N', group: 'molekule elementov' },
  { id: 'P4', name: 'beli fosfor', formula: 'P4', smiles: 'P12P3P1P23', group: 'molekule elementov' },
  { id: 'C2H6', name: 'etan', formula: 'C2H6', rational: 'CH3CH3', smiles: 'CC', group: 'organske molekule', organic: true },
  { id: 'C2H4', name: 'eten', formula: 'C2H4', rational: 'CH2CH2', smiles: 'C=C', group: 'organske molekule', organic: true },
  { id: 'C2H2', name: 'etin', formula: 'C2H2', rational: 'CHCH', smiles: 'C#C', group: 'organske molekule', organic: true },
  { id: 'CH3OH', name: 'metanol', formula: 'CH4O', rational: 'CH3OH', smiles: 'CO', group: 'organske molekule', organic: true },
  { id: 'C2H5OH', name: 'etanol', formula: 'C2H6O', rational: 'CH3CH2OH', smiles: 'CCO', group: 'organske molekule', organic: true },
  { id: 'NH4+', name: 'amonijev ion', formula: 'NH4+', smiles: '[NH4+]', group: 'ioni' },
  { id: 'H3O+', name: 'oksonijev ion', formula: 'H3O+', smiles: '[OH3+]', group: 'ioni' },
  { id: 'OH-', name: 'hidroksidni ion', formula: 'OH-', smiles: '[OH-]', group: 'ioni' },
]

const graphs = new Map<string, MolGraph>()

/** Parsed graph of a library molecule (cached: the library is static). */
export function libraryGraph(id: string): MolGraph {
  const cached = graphs.get(id)
  if (cached) return cached
  const entry = MOLECULE_LIBRARY.find((m) => m.id === id)
  if (!entry) throw new Error(`Molekule ${id} ni v knjižnici.`)
  const graph = parseSmiles(entry.smiles)
  graphs.set(id, graph)
  return graph
}
