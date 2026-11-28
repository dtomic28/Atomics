import { STOICH_REACTIONS } from './reactions.ts'

export type EquationLevel = 'osnovna' | 'napredna'

export interface EquationExercise {
  readonly id: string
  /** Unbalanced equation in ASCII notation. */
  readonly equation: string
  readonly level: EquationLevel
  /** Short Slovenian description shown above the equation. */
  readonly label: string
}

// Basic level: every reaction from the curriculum list (UN 2025, p. 62), de-duplicated by equation.
const basic: EquationExercise[] = [...new Map(STOICH_REACTIONS.map((r) => [r.equation, r])).values()].map((r) => ({
  id: r.id,
  equation: r.equation,
  level: 'osnovna',
  label: r.title.replace(/ \(temperaturna sprememba\)$/, ''),
}))

// Advanced level: redox, ionic and combustion equations with large coefficients, where trial and
// error is slow and the system of linear equations pays off. All are verified in equationSets.test.ts.
const advanced: EquationExercise[] = [
  { id: 'kmno4-hcl', equation: 'KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O', label: 'Priprava klora iz kalijevega permanganata' },
  { id: 'cu-hno3', equation: 'Cu + HNO3 -> Cu(NO3)2 + NO + H2O', label: 'Baker in razredčena dušikova(V) kislina' },
  { id: 'cu-hno3-konc', equation: 'Cu + HNO3 -> Cu(NO3)2 + NO2 + H2O', label: 'Baker in koncentrirana dušikova(V) kislina' },
  { id: 'oktan', equation: 'C8H18 + O2 -> CO2 + H2O', label: 'Gorenje oktana (bencin)' },
  { id: 'glukoza', equation: 'C6H12O6 + O2 -> CO2 + H2O', label: 'Celično dihanje (oksidacija glukoze)' },
  { id: 'fotosinteza', equation: 'CO2 + H2O -> C6H12O6 + O2', label: 'Fotosinteza' },
  { id: 'plavz', equation: 'Fe2O3 + CO -> Fe + CO2', label: 'Redukcija železove rude v plavžu' },
  { id: 'termit', equation: 'Al + Fe2O3 -> Al2O3 + Fe', label: 'Termitna reakcija (varjenje tirnic)' },
  { id: 'amoniak-oksidacija', equation: 'NH3 + O2 -> NO + H2O', label: 'Katalitska oksidacija amoniaka (Ostwaldov postopek)' },
  { id: 'pirit', equation: 'FeS2 + O2 -> Fe2O3 + SO2', label: 'Praženje pirita' },
  { id: 'al-hcl', equation: 'Al + HCl -> AlCl3 + H2', label: 'Aluminij in klorovodikova kislina' },
  { id: 'ionska-fe-cu', equation: 'Fe^3+ + Cu -> Fe^2+ + Cu^2+', label: 'Ionska enačba: jedkanje tiskanih vezij' },
  { id: 'ionska-permanganat', equation: 'MnO4- + Fe^2+ + H+ -> Mn^2+ + Fe^3+ + H2O', label: 'Ionska enačba: permanganometrija' },
  { id: 'ionska-dikromat', equation: 'Cr2O7^2- + I- + H+ -> Cr^3+ + I2 + H2O', label: 'Ionska enačba: dikromat in jodid' },
  { id: 'heksacianoferat', equation: 'K4Fe(CN)6 + KMnO4 + H2SO4 -> KHSO4 + Fe2(SO4)3 + MnSO4 + HNO3 + CO2 + H2O', label: 'Izziv: največja enačba' },
].map((e) => ({ ...e, level: 'napredna' as const }))

export const EQUATION_EXERCISES: readonly EquationExercise[] = [...basic, ...advanced]
