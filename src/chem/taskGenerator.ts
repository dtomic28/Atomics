import { formatBalanced } from './balance.ts'
import { molarMass, prettyFormula } from './formula.ts'
import { formatNumber, parseNumber } from './numberFormat.ts'
import { createRandom, pick, roundedBetween, type Random } from './random.ts'
import { STOICH_REACTIONS, type StoichReaction, type TaskKind, type TaskSpec } from './reactions.ts'
import {
  balanced,
  gasAmount,
  moleRatio,
  moleRatioParts,
  MOLAR_VOLUME_NORMAL,
  waterVapourPressure,
  WATER_HEAT_CAPACITY,
  type BalancedReaction,
} from './stoichiometry.ts'

export interface StoichTask {
  /** Reproducible id: "<reactionId>/<kind>/<seed>". */
  readonly id: string
  readonly reactionId: string
  readonly kind: TaskKind
  /** Formula of the species whose quantity is given / asked for. */
  readonly given: string
  readonly asked: string
  readonly title: string
  /** Balanced equation for display (pretty formulas). */
  readonly equation: string
  /** Catalyst or conditions written over the arrow (e.g. "MnO₂, segrevanje"). */
  readonly over?: string
  readonly ionicEquation?: string
  readonly context: string
  /** Task statement in Slovenian. */
  readonly question: string
  /** Data the learner may use (molar masses, constants). */
  readonly data: readonly string[]
  readonly answer: number
  readonly unit: string
  /** Relative tolerance accepted when checking (learners round molar masses). */
  readonly tolerance: number
  /** Worked solution, step by step. */
  readonly steps: readonly string[]
  /** Values of typical mistakes, used to give targeted feedback on a wrong answer. */
  readonly pitfalls: readonly Pitfall[]
}

export interface Pitfall {
  readonly value: number
  readonly hint: string
}

export type CheckResult =
  | { readonly status: 'invalid'; readonly message: string }
  | { readonly status: 'correct'; readonly message: string }
  | { readonly status: 'wrong'; readonly message: string; readonly hint?: string }

const DEFAULT_TOLERANCE = 0.02

const pf = prettyFormula
const g = (x: number) => `${formatNumber(x)} g`
const mol = (x: number) => `${formatNumber(x)} mol`
const molarMassLine = (formula: string) => `M(${pf(formula)}) = ${formatNumber(molarMass(formula), 4)} g/mol`

const balancedCache = new Map<string, BalancedReaction>()
function balancedOf(reaction: StoichReaction): BalancedReaction {
  let result = balancedCache.get(reaction.equation)
  if (!result) {
    result = balanced(reaction.equation)
    balancedCache.set(reaction.equation, result)
  }
  return result
}

function ratioStep(reaction: BalancedReaction, given: string, asked: string): string {
  const [toPart, fromPart] = moleRatioParts(reaction, given, asked)
  return `Množinsko razmerje iz urejene enačbe: n(${pf(asked)}) : n(${pf(given)}) = ${toPart} : ${fromPart}`
}

function coefficient(reaction: BalancedReaction, formula: string): number {
  const species = [...reaction.equation.reactants, ...reaction.equation.products]
  return reaction.coefficients[species.findIndex((s) => s.formula === formula)]!
}

interface Built {
  readonly question: string
  readonly data: string[]
  readonly answer: number
  readonly unit: string
  readonly steps: string[]
  readonly pitfalls: Pitfall[]
  readonly tolerance?: number
}

type Builder = (reaction: StoichReaction, spec: TaskSpec, eq: BalancedReaction, random: Random) => Built

const NO_RATIO_HINT = 'Si upošteval množinsko razmerje iz urejene enačbe (koeficiente)?'
const UNIT_HINT = 'Vrednost je za faktor 1000 napačna: preveri pretvorbo enot (mL ↔ L, g ↔ kg, J ↔ kJ).'

const builders: Record<TaskKind, Builder> = {
  'amount-ratio': (reaction, spec, eq, random) => {
    const nGiven = roundedBetween(random, spec.range[0], spec.range[1], 2)
    const ratio = moleRatio(eq, spec.given, spec.asked)
    const answer = nGiven * ratio
    return {
      question: eq.equation.reactants.some((s) => s.formula === spec.asked)
        ? `Kolikšna množina ${pf(spec.asked)} je potrebna za reakcijo ${mol(nGiven)} ${pf(spec.given)}?`
        : `Kolikšna množina ${pf(spec.asked)} nastane iz ${mol(nGiven)} ${pf(spec.given)}?`,
      data: [],
      answer,
      unit: 'mol',
      steps: [ratioStep(eq, spec.given, spec.asked), `n(${pf(spec.asked)}) = ${mol(nGiven)} · ${formatNumber(ratio, 3)} = ${mol(answer)}`],
      pitfalls: [{ value: nGiven, hint: NO_RATIO_HINT }, { value: nGiven / ratio, hint: 'Razmerje si obrnil: deli in množi v pravi smeri.' }],
    }
  },

  'mass-to-mass': (reaction, spec, eq, random) => {
    const mGiven = roundedBetween(random, spec.range[0], spec.range[1])
    const nGiven = mGiven / molarMass(spec.given)
    const ratio = moleRatio(eq, spec.given, spec.asked)
    const nAsked = nGiven * ratio
    const answer = nAsked * molarMass(spec.asked)
    const isReactant = eq.equation.reactants.some((s) => s.formula === spec.asked)
    return {
      question: isReactant
        ? `Koliko gramov ${pf(spec.asked)} potrebujemo, da popolnoma zreagira ${g(mGiven)} ${pf(spec.given)}?`
        : `Koliko gramov ${pf(spec.asked)} nastane iz ${g(mGiven)} ${pf(spec.given)}?`,
      data: [molarMassLine(spec.given), molarMassLine(spec.asked)],
      answer,
      unit: 'g',
      steps: [
        `n(${pf(spec.given)}) = m / M = ${g(mGiven)} / ${formatNumber(molarMass(spec.given), 4)} g/mol = ${mol(nGiven)}`,
        ratioStep(eq, spec.given, spec.asked),
        `n(${pf(spec.asked)}) = ${mol(nGiven)} · ${formatNumber(ratio, 3)} = ${mol(nAsked)}`,
        `m(${pf(spec.asked)}) = n · M = ${mol(nAsked)} · ${formatNumber(molarMass(spec.asked), 4)} g/mol = ${g(answer)}`,
      ],
      pitfalls: [
        { value: nGiven * molarMass(spec.asked), hint: NO_RATIO_HINT },
        { value: mGiven * ratio, hint: 'Množinsko razmerje velja za množine (mol), ne za mase: najprej izračunaj n = m / M.' },
      ],
    }
  },

  'mass-to-gas': (reaction, spec, eq, random) => {
    const mGiven = roundedBetween(random, spec.range[0], spec.range[1])
    const nGiven = mGiven / molarMass(spec.given)
    const ratio = moleRatio(eq, spec.given, spec.asked)
    const nAsked = nGiven * ratio
    const answer = nAsked * MOLAR_VOLUME_NORMAL
    const isReactant = eq.equation.reactants.some((s) => s.formula === spec.asked)
    return {
      question: isReactant
        ? `Kolikšna prostornina ${pf(spec.asked)} pri normalnih pogojih (0 °C, 101,3 kPa) se porabi pri reakciji ${g(mGiven)} ${pf(spec.given)}?`
        : `Kolikšna prostornina ${pf(spec.asked)} pri normalnih pogojih (0 °C, 101,3 kPa) nastane iz ${g(mGiven)} ${pf(spec.given)}?`,
      data: [molarMassLine(spec.given), `V_m = ${formatNumber(MOLAR_VOLUME_NORMAL)} L/mol (normalni pogoji)`],
      answer,
      unit: 'L',
      steps: [
        `n(${pf(spec.given)}) = ${g(mGiven)} / ${formatNumber(molarMass(spec.given), 4)} g/mol = ${mol(nGiven)}`,
        ratioStep(eq, spec.given, spec.asked),
        `n(${pf(spec.asked)}) = ${mol(nAsked)}`,
        `V(${pf(spec.asked)}) = n · V_m = ${mol(nAsked)} · 22,4 L/mol = ${formatNumber(answer)} L`,
      ],
      pitfalls: [
        { value: nGiven * MOLAR_VOLUME_NORMAL, hint: NO_RATIO_HINT },
        { value: nAsked * 24.0, hint: 'Pri normalnih pogojih (0 °C) je V_m = 22,4 L/mol; 24 L/mol velja pri sobni temperaturi.' },
      ],
    }
  },

  'gas-to-mass': (reaction, spec, eq, random) => {
    const vGiven = roundedBetween(random, spec.range[0], spec.range[1])
    const nGiven = vGiven / MOLAR_VOLUME_NORMAL
    const ratio = moleRatio(eq, spec.given, spec.asked)
    const nAsked = nGiven * ratio
    const answer = nAsked * molarMass(spec.asked)
    return {
      question: `Pri reakciji nastane ${formatNumber(vGiven)} L ${pf(spec.given)} (normalni pogoji). Kolikšna masa ${pf(spec.asked)} je zreagirala?`,
      data: [molarMassLine(spec.asked), `V_m = 22,4 L/mol (normalni pogoji)`],
      answer,
      unit: 'g',
      steps: [
        `n(${pf(spec.given)}) = V / V_m = ${formatNumber(vGiven)} L / 22,4 L/mol = ${mol(nGiven)}`,
        ratioStep(eq, spec.given, spec.asked),
        `n(${pf(spec.asked)}) = ${mol(nAsked)}`,
        `m(${pf(spec.asked)}) = ${mol(nAsked)} · ${formatNumber(molarMass(spec.asked), 4)} g/mol = ${g(answer)}`,
      ],
      pitfalls: [{ value: nGiven * molarMass(spec.asked), hint: NO_RATIO_HINT }],
    }
  },

  heat: (reaction, spec, eq, random) => {
    const enthalpy = requireEnthalpy(reaction)
    const mGiven = roundedBetween(random, spec.range[0], spec.range[1])
    const nGiven = mGiven / molarMass(spec.given)
    const perMole = enthalpy / coefficient(eq, spec.given)
    const answer = Math.abs(nGiven * perMole)
    const released = enthalpy < 0
    return {
      question: `Koliko toplote se ${released ? 'sprosti' : 'porabi'} pri reakciji ${g(mGiven)} ${pf(spec.given)}?`,
      data: [molarMassLine(spec.given), `ΔrH = ${formatNumber(enthalpy, 4)} kJ (za enačbo, kot je zapisana)`],
      answer,
      unit: 'kJ',
      steps: [
        `n(${pf(spec.given)}) = ${g(mGiven)} / ${formatNumber(molarMass(spec.given), 4)} g/mol = ${mol(nGiven)}`,
        `Na 1 mol ${pf(spec.given)}: ΔrH / ${coefficient(eq, spec.given)} = ${formatNumber(perMole, 4)} kJ/mol`,
        `Q = n · |ΔrH| = ${mol(nGiven)} · ${formatNumber(Math.abs(perMole), 4)} kJ/mol = ${formatNumber(answer)} kJ`,
      ],
      pitfalls: [
        { value: Math.abs(nGiven * enthalpy), hint: `ΔrH velja za ${coefficient(eq, spec.given)} mol ${pf(spec.given)}: deli s koeficientom.` },
        { value: answer * 1000, hint: UNIT_HINT },
      ],
    }
  },

  'temperature-change': (reaction, spec, eq, random) => {
    const enthalpy = requireEnthalpy(reaction)
    const mMetal = roundedBetween(random, spec.range[0], spec.range[1], 2)
    // 50–100 mL keeps ΔT in the 5–30 °C range of a real school experiment for the given masses.
    const volume = 5 * Math.round(roundedBetween(random, 50, 100, 2) / 5)
    const nMetal = mMetal / molarMass(spec.given)
    const q = Math.abs((nMetal * enthalpy) / coefficient(eq, spec.given)) * 1000
    const answer = q / (volume * WATER_HEAT_CAPACITY)
    return {
      question:
        `V ${volume} mL klorovodikove kisline (v prebitku) raztopimo ${g(mMetal)} ${pf(spec.given)}. ` +
        `Za koliko se segreje raztopina, če vsa sproščena toplota ostane v njej?`,
      data: [
        molarMassLine(spec.given),
        `ΔrH = ${formatNumber(enthalpy, 3)} kJ/mol`,
        `c(raztopine) = ${formatNumber(WATER_HEAT_CAPACITY, 3)} J/(g·K), ρ = 1,00 g/mL`,
      ],
      answer,
      unit: '°C',
      tolerance: 0.03,
      steps: [
        `n(${pf(spec.given)}) = ${g(mMetal)} / ${formatNumber(molarMass(spec.given), 4)} g/mol = ${mol(nMetal)}`,
        `Q = n · |ΔrH| = ${mol(nMetal)} · ${formatNumber(Math.abs(enthalpy), 3)} kJ/mol = ${formatNumber(q / 1000)} kJ = ${formatNumber(q)} J`,
        `m(raztopine) = V · ρ = ${volume} g`,
        `ΔT = Q / (m · c) = ${formatNumber(q)} J / (${volume} g · 4,18 J/(g·K)) = ${formatNumber(answer)} °C`,
      ],
      pitfalls: [
        { value: answer / 1000, hint: 'Toploto iz kJ pretvori v J, preden deliš z m · c.' },
        { value: answer * 1000, hint: UNIT_HINT },
      ],
    }
  },

  'solution-temperature-change': (reaction, spec, eq, random) => {
    const enthalpy = requireEnthalpy(reaction)
    const volume = 5 * Math.round(roundedBetween(random, spec.range[0], spec.range[1], 2) / 5)
    // ΔT depends only on c here (≈ 52 °C per mol/L), so c ≤ 0,5 mol/L keeps it realistic.
    const concentration = Math.round(roundedBetween(random, 0.1, 0.5, 2) * 20) / 20
    const n = (concentration * volume) / 1000
    const q = Math.abs((n * enthalpy) / coefficient(eq, spec.given)) * 1000
    const answer = q / (volume * WATER_HEAT_CAPACITY)
    return {
      question:
        `K ${volume} mL raztopine ${pf(spec.given)} s koncentracijo ${formatNumber(concentration, 2)} mol/L dodamo cinkov prah v prebitku. ` +
        `Za koliko se segreje raztopina?`,
      data: [`ΔrH = ${formatNumber(enthalpy, 3)} kJ/mol`, `c(raztopine) = 4,18 J/(g·K), ρ = 1,00 g/mL`],
      answer,
      unit: '°C',
      tolerance: 0.03,
      steps: [
        `n(${pf(spec.given)}) = c · V = ${formatNumber(concentration, 2)} mol/L · ${formatNumber(volume / 1000, 3)} L = ${mol(n)}`,
        `Q = n · |ΔrH| = ${formatNumber(q)} J`,
        `ΔT = Q / (m · c) = ${formatNumber(q)} J / (${volume} g · 4,18 J/(g·K)) = ${formatNumber(answer)} °C`,
      ],
      pitfalls: [{ value: answer * 1000, hint: UNIT_HINT }, { value: answer / 1000, hint: 'Toploto iz kJ pretvori v J.' }],
    }
  },

  'gas-over-water': (reaction, spec, eq, random) => {
    const volumeMl = Math.round(roundedBetween(random, spec.range[0], spec.range[1], 2))
    const temperature = Math.round(roundedBetween(random, 15, 28, 2))
    const pressure = Math.round(roundedBetween(random, 97, 103, 3) * 10) / 10
    const vapour = waterVapourPressure(temperature)
    const pGas = pressure - vapour
    const n = gasAmount(pGas, volumeMl / 1000, temperature)
    const ratio = moleRatio(eq, spec.given, spec.asked)
    const answer = n * ratio * molarMass(spec.asked)
    const ignoringVapour = gasAmount(pressure, volumeMl / 1000, temperature) * ratio * molarMass(spec.asked)
    return {
      question:
        `Vodik, ki nastane pri reakciji ${pf(spec.asked)} s klorovodikovo kislino, lovimo nad vodo. ` +
        `Zberemo ${volumeMl} mL plina pri ${temperature} °C in zračnem tlaku ${formatNumber(pressure, 4)} kPa. ` +
        `Kolikšna je bila masa ${pf(spec.asked)}? Upoštevaj parni tlak vode.`,
      data: [
        molarMassLine(spec.asked),
        `p(H₂O) pri ${temperature} °C = ${formatNumber(vapour, 3)} kPa`,
        'R = 8,314 J/(mol·K)',
      ],
      answer,
      unit: 'g',
      // Over-water tasks have more rounding steps; 3 % keeps correct student work accepted.
      tolerance: 0.03,
      steps: [
        `p(H₂) = p(zrak) − p(H₂O) = ${formatNumber(pressure, 4)} kPa − ${formatNumber(vapour, 3)} kPa = ${formatNumber(pGas, 4)} kPa`,
        `T = ${temperature} °C + 273,15 = ${formatNumber(temperature + 273.15, 5)} K, V = ${formatNumber(volumeMl / 1000, 3)} L`,
        `n(H₂) = pV / RT = ${formatNumber(pGas, 4)} kPa · ${formatNumber(volumeMl / 1000, 3)} L / (8,314 · ${formatNumber(temperature + 273.15, 5)} K) = ${mol(n)}`,
        ratioStep(eq, spec.given, spec.asked),
        `m(${pf(spec.asked)}) = ${mol(n * ratio)} · ${formatNumber(molarMass(spec.asked), 4)} g/mol = ${g(answer)}`,
      ],
      pitfalls: [
        { value: ignoringVapour, hint: 'Zbrani plin vsebuje tudi vodno paro: od zračnega tlaka odštej parni tlak vode.' },
        { value: (pGas * (volumeMl / 1000)) / (8.314 * temperature) * ratio * molarMass(spec.asked), hint: 'Temperaturo pretvori v kelvine (T = t + 273,15).' },
        { value: answer * 1000, hint: UNIT_HINT },
      ],
    }
  },
}

function requireEnthalpy(reaction: StoichReaction): number {
  if (reaction.enthalpy === undefined) throw new Error(`Reakcija ${reaction.id} nima ΔrH.`)
  return reaction.enthalpy
}

/** Builds one task. Same reaction, spec and seed always give the same task. */
export function generateTask(reaction: StoichReaction, spec: TaskSpec, seed: number): StoichTask {
  const random = createRandom(seed)
  const eq = balancedOf(reaction)
  const built = builders[spec.kind](reaction, spec, eq, random)
  const equation = formatBalanced(eq.equation, eq.coefficients, pf)
  return {
    id: `${reaction.id}/${spec.kind}/${seed}`,
    reactionId: reaction.id,
    kind: spec.kind,
    given: spec.given,
    asked: spec.asked,
    title: reaction.title,
    equation,
    ...(reaction.over ? { over: reaction.over } : {}),
    ...(reaction.ionic ? { ionicEquation: ionicDisplay(reaction.ionic) } : {}),
    context: reaction.context,
    question: built.question,
    data: built.data,
    answer: built.answer,
    unit: built.unit,
    tolerance: built.tolerance ?? DEFAULT_TOLERANCE,
    steps: built.steps,
    pitfalls: built.pitfalls,
  }
}

function ionicDisplay(ionic: string): string {
  const eq = balanced(ionic)
  return formatBalanced(eq.equation, eq.coefficients, pf)
}

/** Random task, optionally restricted to one reaction and/or kind. */
export function randomTask(seed: number, filter: { reactionId?: string; kind?: TaskKind } = {}): StoichTask {
  const random = createRandom(seed)
  const options = STOICH_REACTIONS.filter((r) => !filter.reactionId || r.id === filter.reactionId).flatMap((reaction) =>
    reaction.tasks.filter((t) => !filter.kind || t.kind === filter.kind).map((spec) => ({ reaction, spec })),
  )
  const { reaction, spec } = pick(random, options)
  return generateTask(reaction, spec, Math.floor(random() * 2 ** 31))
}

const near = (a: number, b: number, tolerance: number) => Math.abs(a - b) <= tolerance * Math.abs(b)

/** Checks a learner's answer and, when wrong, recognises typical mistakes. */
export function checkAnswer(task: StoichTask, input: string): CheckResult {
  const value = parseNumber(input)
  if (value === null) return { status: 'invalid', message: 'Vpiši število (decimalna vejica ali pika).' }
  if (near(value, task.answer, task.tolerance)) {
    return { status: 'correct', message: `Pravilno! ${formatNumber(task.answer)} ${task.unit}` }
  }
  const pitfall = task.pitfalls.find((p) => near(value, p.value, task.tolerance) && !near(p.value, task.answer, task.tolerance))
  return {
    status: 'wrong',
    message: 'Rezultat ni pravilen.',
    ...(pitfall ? { hint: pitfall.hint } : {}),
  }
}
