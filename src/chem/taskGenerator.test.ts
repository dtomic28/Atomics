import { test } from 'node:test'
import assert from 'node:assert/strict'
import { balance } from './balance.ts'
import { molarMass } from './formula.ts'
import { formatNumber, parseNumber } from './numberFormat.ts'
import { STOICH_REACTIONS } from './reactions.ts'
import { balanced, gasAmount, massToMass, moleRatio, waterVapourPressure } from './stoichiometry.ts'
import { checkAnswer, generateTask, randomTask, type StoichTask } from './taskGenerator.ts'

const close = (actual: number, expected: number, relative = 0.002) =>
  assert.ok(Math.abs(actual - expected) <= relative * Math.abs(expected), `${actual} ≠ ${expected}`)

test('vse reakcije iz učnega načrta se uredijo s pričakovanimi koeficienti', () => {
  const expected: Record<string, number[]> = {
    'h2o2-razpad': [2, 2, 1],
    'kclo3-razpad': [2, 2, 3],
    'caco3-hcl': [1, 2, 1, 1, 1],
    'zn-hcl': [1, 2, 1, 1],
    'nahco3-ocetna': [1, 1, 1, 1, 1],
    'nahco3-hcl': [1, 1, 1, 1, 1],
    'mg-zrak': [2, 1, 2],
    's-zrak': [1, 1, 1],
    'ionska-agcl': [1, 1, 1, 1],
    'ionska-pbi2': [1, 2, 1, 2],
    'ionska-baso4': [1, 1, 1, 2],
    propan: [1, 5, 3, 4],
    butan: [2, 13, 8, 10],
    etanol: [1, 3, 2, 3],
    'zn-cuso4': [1, 1, 1, 1],
    'mg-hcl-toplota': [1, 2, 1, 1],
    'ca-hcl-toplota': [1, 2, 1, 1],
    'zn-hcl-toplota': [1, 2, 1, 1],
    'baoh2-nh4cl': [1, 2, 1, 2, 10],
    'vodik-nad-vodo': [1, 2, 1, 1],
    'vodik-nad-vodo-zn': [1, 2, 1, 1],
  }
  assert.deepEqual(new Set(STOICH_REACTIONS.map((r) => r.id)), new Set(Object.keys(expected)))
  for (const reaction of STOICH_REACTIONS) {
    const result = balance(reaction.equation)
    assert.ok(result.ok, reaction.id)
    assert.deepEqual(result.coefficients, expected[reaction.id], reaction.id)
    if (reaction.ionic) assert.ok(balance(reaction.ionic).ok, `${reaction.id} (ionska)`)
    // Every species has a name, and every task uses species from the equation.
    const formulas = [...result.equation.reactants, ...result.equation.products].map((s) => s.formula)
    for (const formula of formulas) assert.ok(reaction.names[formula], `${reaction.id}: ime za ${formula}`)
    for (const spec of reaction.tasks) {
      assert.ok(formulas.includes(spec.given) && formulas.includes(spec.asked), `${reaction.id}/${spec.kind}`)
    }
  }
})

test('stehiometrija: ročno izračunani primeri', () => {
  // 2 H2O2 → 2 H2O + O2: iz 3,40 g H2O2 (0,1 mol) nastane 0,05 mol O2 = 1,60 g.
  close(massToMass(balanced('H2O2 -> H2O + O2'), 'H2O2', 3.4014, 'O2'), 1.6)
  // 2 KClO3 → 2 KCl + 3 O2: 12,25 g KClO3 (0,1 mol) → 0,15 mol O2 = 4,80 g.
  close(massToMass(balanced('KClO3 -> KCl + O2'), 'KClO3', 12.2548, 'O2'), 4.7998)
  // CaCO3 + 2 HCl: 10,0 g CaCO3 → 0,09991 mol CO2 = 4,397 g.
  close(massToMass(balanced('CaCO3 + HCl -> CaCl2 + CO2 + H2O'), 'CaCO3', 10, 'CO2'), 4.3971)
  assert.equal(moleRatio(balanced('C4H10 + O2 -> CO2 + H2O'), 'C4H10', 'O2'), 6.5)
  assert.equal(moleRatio(balanced('Zn + HCl -> ZnCl2 + H2'), 'Zn', 'HCl'), 2)
})

test('plini: splošna plinska enačba in parni tlak vode', () => {
  // 1 mol idealnega plina pri 0 °C in 101,325 kPa zavzame 22,41 L.
  close(gasAmount(101.325, 22.414, 0), 1, 0.001)
  assert.equal(waterVapourPressure(20), 2.339)
  assert.equal(waterVapourPressure(25), 3.169)
  close(waterVapourPressure(22.5), (2.645 + 2.81) / 2, 1e-9)
  assert.throws(() => waterVapourPressure(50), RangeError)
  // Primer iz učbenika: 100 mL H2 nad vodo pri 22 °C in 101,3 kPa → p(H2) = 98,655 kPa
  // n = 98,655 · 0,100 / (8,314 · 295,15) = 4,020·10⁻³ mol → m(Mg) = 0,09772 g.
  const n = gasAmount(101.3 - waterVapourPressure(22), 0.1, 22)
  close(n, 0.0040203, 0.001)
  close(n * molarMass('Mg'), 0.097714, 0.001)
})

// Independent recomputation: read the given numbers from the task text and solve the task with a
// separate, straightforward implementation. This guards against a builder silently using a wrong
// quantity, unit or ratio.
const numbersIn = (text: string): number[] =>
  [...text.matchAll(/(\d+(?:,\d+)?)/g)].map((m) => parseNumber(m[1]!)!).filter((x) => x !== null)

function recompute(task: StoichTask): number {
  const reaction = STOICH_REACTIONS.find((r) => r.id === task.reactionId)!
  const spec = reaction.tasks.find((t) => t.kind === task.kind && t.given === task.given && t.asked === task.asked)!
  const result = balance(reaction.equation)
  assert.ok(result.ok)
  const species = [...result.equation.reactants, ...result.equation.products].map((s) => s.formula)
  const coef = (f: string) => result.coefficients[species.indexOf(f)]!
  const ratio = coef(spec.asked) / coef(spec.given)
  // Formulas (with their digits) and the fixed "normal conditions" note are not task data.
  const values = numbersIn(
    task.question.replace('(0 °C, 101,3 kPa)', '').replace(/[A-Z][a-z]?\d*|[₀-₉]+|\(\w+\)/g, ' '),
  )
  switch (task.kind) {
    case 'amount-ratio':
      return values[0]! * ratio
    case 'mass-to-mass':
      return (values[0]! / molarMass(spec.given)) * ratio * molarMass(spec.asked)
    case 'mass-to-gas':
      return (values[0]! / molarMass(spec.given)) * ratio * 22.4
    case 'gas-to-mass':
      return (values[0]! / 22.4) * ratio * molarMass(spec.asked)
    case 'heat':
      return ((values[0]! / molarMass(spec.given)) * Math.abs(reaction.enthalpy!)) / coef(spec.given)
    case 'temperature-change': {
      const [volume, mass] = values as [number, number]
      return ((mass / molarMass(spec.given)) * Math.abs(reaction.enthalpy!) * 1000) / (volume * 4.18)
    }
    case 'solution-temperature-change': {
      const [volume, c] = values as [number, number]
      return (c * volume * Math.abs(reaction.enthalpy!)) / (volume * 4.18)
    }
    case 'gas-over-water': {
      const [volume, t, p] = values as [number, number, number]
      const n = ((p - waterVapourPressure(t)) * (volume / 1000)) / (8.314 * (t + 273.15))
      return n * ratio * molarMass(spec.asked)
    }
  }
}

test('generator: odgovor vsake naloge se ujema z neodvisnim izračunom (vse predloge, 40 semen)', () => {
  for (const reaction of STOICH_REACTIONS) {
    for (const spec of reaction.tasks) {
      for (let seed = 1; seed <= 40; seed++) {
        const task = generateTask(reaction, spec, seed)
        assert.ok(Number.isFinite(task.answer) && task.answer > 0, task.id)
        close(task.answer, recompute(task), 0.005)
        assert.equal(checkAnswer(task, formatNumber(task.answer)).status, 'correct', task.id)
        assert.ok(task.steps.length >= 2, task.id)
      }
    }
  }
})

test('generator: realni razponi temperaturnih sprememb (5–35 °C)', () => {
  for (const reaction of STOICH_REACTIONS) {
    for (const spec of reaction.tasks.filter((t) => t.kind.includes('temperature'))) {
      for (let seed = 1; seed <= 200; seed++) {
        const { answer, id } = generateTask(reaction, spec, seed)
        assert.ok(answer > 0.5 && answer < 35, `${id}: ΔT = ${answer}`)
      }
    }
  }
})

test('generator je ponovljiv: isto seme da isto nalogo', () => {
  assert.deepEqual(randomTask(42), randomTask(42))
  assert.notEqual(randomTask(1).id, randomTask(2).id)
  assert.equal(randomTask(7, { kind: 'gas-over-water' }).kind, 'gas-over-water')
  assert.equal(randomTask(7, { reactionId: 'etanol' }).reactionId, 'etanol')
})

test('checkAnswer: vejica, pika, toleranca in namigi za tipične napake', () => {
  const reaction = STOICH_REACTIONS.find((r) => r.id === 'h2o2-razpad')!
  const task = generateTask(reaction, reaction.tasks.find((t) => t.kind === 'mass-to-mass')!, 3)
  assert.equal(checkAnswer(task, String(task.answer)).status, 'correct')
  assert.equal(checkAnswer(task, String(task.answer).replace('.', ',')).status, 'correct')
  assert.equal(checkAnswer(task, String(task.answer * 1.015)).status, 'correct')
  assert.equal(checkAnswer(task, String(task.answer * 1.1)).status, 'wrong')
  assert.equal(checkAnswer(task, 'abc').status, 'invalid')
  // Ratio forgotten: n(H2O2)·M(H2O) – with ratio 1:1 for H2O this equals the answer, so test O2.
  const gas = generateTask(reaction, reaction.tasks.find((t) => t.kind === 'mass-to-gas')!, 3)
  const noRatio = gas.pitfalls[0]!.value
  const result = checkAnswer(gas, String(noRatio))
  assert.equal(result.status, 'wrong')
  assert.match(result.status === 'wrong' ? (result.hint ?? '') : '', /množinsko razmerje/)
  const water = STOICH_REACTIONS.find((r) => r.id === 'vodik-nad-vodo')!
  const overWater = generateTask(water, water.tasks[0]!, 5)
  const vapourIgnored = checkAnswer(overWater, String(overWater.pitfalls[0]!.value))
  assert.match(vapourIgnored.status === 'wrong' ? (vapourIgnored.hint ?? '') : '', /parni tlak/)
})

test('formatNumber in parseNumber', () => {
  assert.equal(formatNumber(3.4), '3,40')
  assert.equal(formatNumber(0.09772), '0,0977')
  assert.equal(formatNumber(1234.5), '1230')
  assert.equal(formatNumber(0.00004021), '4,02 × 10⁻⁵')
  assert.equal(parseNumber('0,0977'), 0.0977)
  assert.equal(parseNumber(' 1 230 '), 1230)
  assert.equal(parseNumber('4,02e-5'), 4.02e-5)
  assert.equal(parseNumber('4,02×10^-5'), 4.02e-5)
  assert.equal(parseNumber('4,02·10⁻⁵'), 4.02e-5)
  assert.equal(parseNumber('12 g'), null)
})
