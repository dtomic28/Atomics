// State of matter of a substance at the lab temperature (101,3 kPa), from melting and boiling
// points in molecules.json. Solutions are always (aq); without data the state is unknown.

export type MatterState = 's' | 'l' | 'g' | 'aq'

export interface PhaseData {
  readonly kind?: string
  readonly meltingPoint?: number
  readonly boilingPoint?: number
}

export const STATE_NAMES: Readonly<Record<MatterState, string>> = {
  s: 'trdno',
  l: 'tekoče',
  g: 'plinasto',
  aq: 'raztopina v vodi',
}

export function stateAt(substance: PhaseData | null | undefined, temperature: number): MatterState | null {
  if (!substance) return null
  if (substance.kind === 'solution') return 'aq'
  const { meltingPoint, boilingPoint } = substance
  if (meltingPoint === undefined) return null
  if (temperature < meltingPoint) return 's'
  // Equal melting and boiling point: sublimation (CO2) – solid below, gas above.
  if (boilingPoint === undefined) return 's'
  if (temperature < boilingPoint) return meltingPoint === boilingPoint ? 's' : 'l'
  return 'g'
}
