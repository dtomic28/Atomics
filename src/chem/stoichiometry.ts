import { balance, type ParsedEquation } from './balance.ts'
import { molarMass } from './formula.ts'

/** Universal gas constant in J/(mol·K), which equals kPa·L/(mol·K). */
export const GAS_CONSTANT = 8.314
/**
 * Molar volume of an ideal gas at "normalni pogoji" (0 °C, 101,3 kPa), the value Slovenian
 * textbooks use: V_m = 22,4 L/mol.
 */
export const MOLAR_VOLUME_NORMAL = 22.4
/** Specific heat capacity of water (and of dilute aqueous solutions) in J/(g·K). */
export const WATER_HEAT_CAPACITY = 4.18
export const ZERO_CELSIUS_IN_KELVIN = 273.15

export interface BalancedReaction {
  readonly equation: ParsedEquation
  readonly coefficients: readonly number[]
}

/** Balances once and throws if the reaction data is wrong; reaction data must always balance. */
export function balanced(equation: string): BalancedReaction {
  const result = balance(equation)
  if (!result.ok) throw new Error(`Reakcije ni mogoče urediti: ${equation} (${result.message})`)
  return { equation: result.equation, coefficients: result.coefficients }
}

function coefficientOf(reaction: BalancedReaction, formula: string): number {
  const species = [...reaction.equation.reactants, ...reaction.equation.products]
  const index = species.findIndex((s) => s.formula === formula)
  if (index < 0) throw new Error(`Snovi ${formula} ni v enačbi.`)
  return reaction.coefficients[index]!
}

/**
 * Amount-of-substance ratio n(to) : n(from) read from the balanced equation, e.g. for
 * 2 H2O2 → 2 H2O + O2 the ratio O2 : H2O2 is 1 : 2 = 0.5.
 */
export function moleRatio(reaction: BalancedReaction, from: string, to: string): number {
  return coefficientOf(reaction, to) / coefficientOf(reaction, from)
}

/** The same ratio as two integers, for display ("n(O₂) : n(H₂O₂) = 1 : 2"). */
export function moleRatioParts(reaction: BalancedReaction, from: string, to: string): [number, number] {
  return [coefficientOf(reaction, to), coefficientOf(reaction, from)]
}

/** n = pV / RT with p in kPa, V in L and T in °C. */
export function gasAmount(pressureKPa: number, volumeL: number, temperatureC: number): number {
  return (pressureKPa * volumeL) / (GAS_CONSTANT * (temperatureC + ZERO_CELSIUS_IN_KELVIN))
}

// Saturated vapour pressure of water in kPa (CRC Handbook), for collecting gas over water.
const WATER_VAPOUR_PRESSURE: readonly (readonly [number, number])[] = [
  [10, 1.228], [11, 1.313], [12, 1.403], [13, 1.498], [14, 1.599], [15, 1.706], [16, 1.819],
  [17, 1.938], [18, 2.064], [19, 2.198], [20, 2.339], [21, 2.488], [22, 2.645], [23, 2.81],
  [24, 2.985], [25, 3.169], [26, 3.363], [27, 3.567], [28, 3.782], [29, 4.008], [30, 4.246],
]

/** Vapour pressure of water in kPa between 10 and 30 °C (linear interpolation between whole degrees). */
export function waterVapourPressure(temperatureC: number): number {
  const first = WATER_VAPOUR_PRESSURE[0]!
  const last = WATER_VAPOUR_PRESSURE[WATER_VAPOUR_PRESSURE.length - 1]!
  if (temperatureC < first[0] || temperatureC > last[0]) {
    throw new RangeError(`Parni tlak vode je v tabeli le med ${first[0]} in ${last[0]} °C.`)
  }
  const lower = Math.floor(temperatureC)
  const i = lower - first[0]
  const [t0, p0] = WATER_VAPOUR_PRESSURE[i]!
  const upper = WATER_VAPOUR_PRESSURE[Math.min(i + 1, WATER_VAPOUR_PRESSURE.length - 1)]!
  if (upper[0] === t0) return p0
  return p0 + ((upper[1] - p0) * (temperatureC - t0)) / (upper[0] - t0)
}

/** Mass of `to` (g) formed from / needed for `massFrom` grams of `from`. */
export function massToMass(reaction: BalancedReaction, from: string, massFrom: number, to: string): number {
  return (massFrom / molarMass(from)) * moleRatio(reaction, from, to) * molarMass(to)
}

export { molarMass }
