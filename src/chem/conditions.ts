// Reaction conditions for sandbox recipes. A recipe in molecules.json may carry one optional field:
//
//   "conditions": { "minTemp": 130, "maxTemp": 155, "catalyst": ["H2SO4"], "light": true, "deltaT": -25 }
//
// Every lab mechanic is derived from this single field:
//   minTemp / maxTemp → the burner and the ice bath (temperature control and its range)
//   catalyst          → items that must be on the canvas and are not consumed
//   light             → the lamp
//   deltaT            → exothermic (> 0) / endothermic (< 0) reactions change the lab temperature
//                       themselves, which can start a waiting (follow-up) reaction

export interface RecipeConditions {
  /** Lowest lab temperature in °C at which the reaction runs. */
  readonly minTemp?: number
  /** Highest lab temperature in °C (e.g. ether forms only up to ~155 °C, above that ethene). */
  readonly maxTemp?: number
  /** Substance ids of which at least one must be present on the canvas; never consumed. */
  readonly catalyst?: readonly string[]
  /** The reaction needs (UV) light. */
  readonly light?: boolean
  /** Temperature change of the lab in °C caused by the reaction (+ exothermic, − endothermic). */
  readonly deltaT?: number
}

export interface LabEnvironment {
  /** Lab temperature in °C. */
  readonly temperature: number
  readonly light: boolean
  /** Substance ids present on the canvas that can act as catalysts. */
  readonly catalysts: readonly string[]
}

export type Unmet =
  | { readonly kind: 'too-cold'; readonly minTemp: number }
  | { readonly kind: 'too-hot'; readonly maxTemp: number }
  | { readonly kind: 'catalyst'; readonly options: readonly string[] }
  | { readonly kind: 'light' }

export const ROOM_TEMPERATURE = 20
export const ICE_BATH_TEMPERATURE = 0
/** Endothermic reactions can cool below 0 °C (Ba(OH)2 + NH4Cl freezes water), but not without limit. */
export const MIN_LAB_TEMPERATURE = -30

export const DEFAULT_LAB: LabEnvironment = { temperature: ROOM_TEMPERATURE, light: false, catalysts: [] }

/** Every condition that is not satisfied in the given lab (empty = the reaction can run). */
export function unmetConditions(conditions: RecipeConditions | undefined, lab: LabEnvironment): Unmet[] {
  if (!conditions) return []
  const unmet: Unmet[] = []
  if (conditions.minTemp !== undefined && lab.temperature < conditions.minTemp) {
    unmet.push({ kind: 'too-cold', minTemp: conditions.minTemp })
  }
  if (conditions.maxTemp !== undefined && lab.temperature > conditions.maxTemp) {
    unmet.push({ kind: 'too-hot', maxTemp: conditions.maxTemp })
  }
  if (conditions.catalyst?.length && !conditions.catalyst.some((c) => lab.catalysts.includes(c))) {
    unmet.push({ kind: 'catalyst', options: conditions.catalyst })
  }
  if (conditions.light && !lab.light) unmet.push({ kind: 'light' })
  return unmet
}

export interface Variant<R> {
  readonly recipe: R
  readonly conditions?: RecipeConditions
}

export type Selection<R> =
  | { readonly status: 'ok'; readonly recipe: R }
  | { readonly status: 'unmet'; readonly recipe: R; readonly unmet: readonly Unmet[] }

/**
 * Picks the recipe variant that runs in this lab. One pair of reactants may have several variants
 * with different conditions (ethanol + H2SO4: ~140 °C → intermediate for diethyl ether, ≥ 165 °C →
 * ethene). If none runs, the variant with the fewest unmet conditions (then the smallest temperature
 * gap) is returned so the learner gets the most useful hint.
 */
export function selectVariant<R>(variants: readonly Variant<R>[], lab: LabEnvironment): Selection<R> | null {
  if (variants.length === 0) return null
  const scored = variants.map((v) => ({ v, unmet: unmetConditions(v.conditions, lab) }))
  const running = scored.find((s) => s.unmet.length === 0)
  if (running) return { status: 'ok', recipe: running.v.recipe }
  const gap = (unmet: readonly Unmet[]) =>
    unmet.reduce((sum, u) => sum + (u.kind === 'too-cold' ? u.minTemp - lab.temperature : u.kind === 'too-hot' ? lab.temperature - u.maxTemp : 0), 0)
  scored.sort((a, b) => a.unmet.length - b.unmet.length || gap(a.unmet) - gap(b.unmet))
  const best = scored[0]!
  return { status: 'unmet', recipe: best.v.recipe, unmet: best.unmet }
}

/**
 * Slovenian explanation of what is missing, e.g. "Reakcija poteče šele nad 130 °C: segrej z
 * gorilnikom." `nameOf` turns catalyst ids into readable names.
 */
export function explainUnmet(unmet: readonly Unmet[], nameOf: (id: string) => string = (id) => id): string {
  const parts = unmet.map((u) => {
    switch (u.kind) {
      case 'too-cold':
        return `Reakcija poteče šele pri ${u.minTemp} °C ali več: segrej z gorilnikom.`
      case 'too-hot':
        return `Pri tej temperaturi nastane drug produkt ali pa reakcija ne poteče: ohladi pod ${u.maxTemp} °C (ledena kopel).`
      case 'catalyst':
        return `Potreben je katalizator (${u.options.map(nameOf).join(' ali ')}). Postavi ga na platno; pri reakciji se ne porabi.`
      case 'light':
        return 'Reakcija potrebuje svetlobo: prižgi svetilko (UV).'
    }
  })
  return parts.join(' ')
}

/** New lab temperature after a reaction with this heat effect. */
export function applyHeat(temperature: number, deltaT: number | undefined, maxTemperature: number): number {
  if (!deltaT) return temperature
  return Math.min(maxTemperature, Math.max(MIN_LAB_TEMPERATURE, temperature + deltaT))
}

export interface LabMechanics {
  /** Substance ids that act as catalysts somewhere in the data. */
  readonly catalysts: readonly string[]
  /** True when some recipe needs light, so the lamp is shown. */
  readonly needsLight: boolean
  /** Temperature range the burner/ice bath must cover, with room to overshoot. */
  readonly temperatureRange: readonly [number, number]
  /** Recipes that heat or cool the lab, with their effect. */
  readonly heatEffects: readonly { readonly reactants: readonly string[]; readonly deltaT: number }[]
}

/**
 * Derives the lab controls from the recipe data alone: no list of catalysts, no temperature scale and
 * no lamp is configured anywhere else, so adding a recipe with conditions is all it takes.
 */
export function deriveLabMechanics(
  recipes: readonly { readonly reactants: readonly string[]; readonly conditions?: RecipeConditions }[],
): LabMechanics {
  const catalysts = new Set<string>()
  let needsLight = false
  let low = ICE_BATH_TEMPERATURE
  let high = ROOM_TEMPERATURE
  const heatEffects: { reactants: readonly string[]; deltaT: number }[] = []
  for (const { reactants, conditions } of recipes) {
    if (!conditions) continue
    conditions.catalyst?.forEach((c) => catalysts.add(c))
    if (conditions.light) needsLight = true
    if (conditions.minTemp !== undefined) high = Math.max(high, conditions.minTemp)
    if (conditions.maxTemp !== undefined) high = Math.max(high, conditions.maxTemp)
    if (conditions.maxTemp !== undefined) low = Math.min(low, conditions.maxTemp)
    if (conditions.deltaT) heatEffects.push({ reactants, deltaT: conditions.deltaT })
  }
  // 10 % headroom above the hottest condition (rounded to 10 °C) so the learner can also overshoot.
  const top = Math.ceil(Math.round(high * 1.1) / 10) * 10
  return { catalysts: [...catalysts].sort(), needsLight, temperatureRange: [Math.min(low, MIN_LAB_TEMPERATURE), top], heatEffects }
}

/** "eksotermna" / "endotermna" label for a heat effect. */
export const heatLabel = (deltaT: number): string => (deltaT > 0 ? 'eksotermna' : 'endotermna')
