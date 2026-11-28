// Real binary compounds for naming exercises, all with elements from the curriculum list
// (UN 2025, p. 47: H–Sr, Cs, Ba, Ag, Pt, Au, Hg, Pb, I, Xe, Rn, U). Only compounds that exist are
// listed, so exercises never ask for e.g. a lead(IV) iodide.

export type CompoundGroup = 'ionska (stalno ox. število)' | 'ionska (spremenljivo ox. število)' | 'molekulska'

export interface BinaryCompound {
  readonly formula: string
  readonly group: CompoundGroup
}

const ionicFixed = ['NaCl', 'KBr', 'CaO', 'MgCl2', 'Na2O', 'Al2O3', 'AlI3', 'CaF2', 'BaS', 'Li3N', 'Mg3N2', 'K2S', 'ZnO', 'Ag2O', 'AgCl', 'SrCl2', 'CsI', 'RbF', 'Ca3P2', 'NaH', 'CaH2', 'LiF', 'BaO', 'Na2S', 'ZnS', 'AgI']
const ionicVariable = ['FeO', 'Fe2O3', 'FeCl2', 'FeCl3', 'FeS', 'Cu2O', 'CuO', 'CuCl', 'CuCl2', 'CuS', 'PbO', 'PbO2', 'PbI2', 'PbCl2', 'MnO2', 'Cr2O3', 'CoCl2', 'NiO', 'HgO', 'HgCl2', 'TiO2', 'V2O5', 'AuCl3', 'PtCl4', 'UO2', 'Mn2O7', 'CrO3']
const molecular = ['CO', 'CO2', 'NO', 'NO2', 'N2O', 'N2O3', 'N2O4', 'N2O5', 'SO2', 'SO3', 'P2O5', 'PCl3', 'PCl5', 'SF6', 'CCl4', 'CS2', 'SiO2', 'SiCl4', 'Cl2O7', 'OF2', 'XeF2', 'XeF4', 'NF3', 'HCl', 'HBr', 'HI', 'HF', 'H2S', 'UF6', 'ICl', 'BF3', 'SiC']

export const BINARY_COMPOUNDS: readonly BinaryCompound[] = [
  ...ionicFixed.map((formula) => ({ formula, group: 'ionska (stalno ox. število)' as const })),
  ...ionicVariable.map((formula) => ({ formula, group: 'ionska (spremenljivo ox. število)' as const })),
  ...molecular.map((formula) => ({ formula, group: 'molekulska' as const })),
]

// Species for oxidation-number exercises: binary compounds plus common ions and molecules with
// three elements, where the "last element from the charge balance" rule is the point.
export const OXIDATION_EXERCISES: readonly string[] = [
  'H2O', 'H2O2', 'NH3', 'CH4', 'CO2', 'Fe2O3', 'Fe3O4', 'NaH', 'OF2', 'KO2', 'Na2O2', 'H2SO4', 'HNO3', 'KMnO4', 'K2Cr2O7',
  'NH4+', 'SO4^2-', 'NO3-', 'MnO4-', 'Cr2O7^2-', 'PO4^3-', 'ClO-', 'ClO3-', 'CO3^2-', 'NaClO', 'KClO3', 'CaCO3', 'Cl2', 'O3', 'S8',
]
