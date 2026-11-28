// Universal indicator: colour by pH (typical school scale) and approximate pH of the lab's
// substances as ~0.1 mol/L aqueous solutions (or the solution they form with water).

export interface IndicatorReading {
  readonly pH: number
  readonly colour: string
  readonly colourName: string
  readonly kind: 'kisla' | 'nevtralna' | 'bazična'
}

// pH → colour of a common universal indicator (red … violet).
const SCALE: readonly { readonly max: number; readonly colour: string; readonly name: string }[] = [
  { max: 2, colour: '#d7263d', name: 'rdeča' },
  { max: 4, colour: '#f46036', name: 'oranžna' },
  { max: 6, colour: '#f2c14e', name: 'rumena' },
  { max: 7.5, colour: '#3bb273', name: 'zelena' },
  { max: 10, colour: '#2e86ab', name: 'modra' },
  { max: 14, colour: '#6a4c93', name: 'vijolična' },
]

// Approximate pH values (0.1 mol/L where it applies). Oxides are listed with the solution they give
// in water (CaO → Ca(OH)2, SO2 → H2SO3, CO2 → H2CO3).
const PH: Readonly<Record<string, number>> = {
  H2O: 7,
  HCl: 1,
  H2SO4: 1,
  HF: 2,
  'C2H5OSO3H': 1,
  SO2: 2,
  SO3: 1,
  CO2: 5,
  NH4Cl: 5,
  'NH4Cl(aq)': 5,
  'MgCl2(aq)': 6,
  MgCl2: 6,
  NaCl: 7,
  'NaCl(aq)': 7,
  KCl: 7,
  'KCl(aq)': 7,
  KF: 8,
  CaCl2: 7,
  BaCl2: 7,
  C2H5OH: 7,
  C2H5OC2H5: 7,
  H2O2: 6,
  NH3: 11,
  MgO: 10,
  CaO: 12,
  'Ca(OH)2': 12,
  'Ba(OH)2': 13,
  NaOH: 13,
  'NaOH(aq)': 13,
}

/** Approximate pH of a substance, or null if indicator testing makes no sense (gases like H2, atoms). */
export function approximatePH(id: string, acidBase?: 'acid' | 'base' | null): number | null {
  if (id in PH) return PH[id]!
  if (acidBase === 'acid') return 2
  if (acidBase === 'base') return 12
  return null
}

export function readIndicator(pH: number): IndicatorReading {
  const step = SCALE.find((s) => pH <= s.max) ?? SCALE[SCALE.length - 1]!
  return {
    pH,
    colour: step.colour,
    colourName: step.name,
    kind: pH < 6.5 ? 'kisla' : pH > 7.5 ? 'bazična' : 'nevtralna',
  }
}

export const INDICATOR_SCALE = SCALE
