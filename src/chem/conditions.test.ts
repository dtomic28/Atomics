import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  applyHeat,
  DEFAULT_LAB,
  deriveLabMechanics,
  explainUnmet,
  MIN_LAB_TEMPERATURE,
  selectVariant,
  unmetConditions,
} from './conditions.ts'

const lab = (temperature: number, extra: Partial<typeof DEFAULT_LAB> = {}) => ({ ...DEFAULT_LAB, temperature, ...extra })

test('unmetConditions: temperatura, katalizator, svetloba', () => {
  assert.deepEqual(unmetConditions(undefined, DEFAULT_LAB), [])
  assert.deepEqual(unmetConditions({ minTemp: 130 }, lab(20)), [{ kind: 'too-cold', minTemp: 130 }])
  assert.deepEqual(unmetConditions({ minTemp: 130 }, lab(130)), [])
  assert.deepEqual(unmetConditions({ maxTemp: 155 }, lab(170)), [{ kind: 'too-hot', maxTemp: 155 }])
  assert.deepEqual(unmetConditions({ catalyst: ['Fe'] }, lab(20)), [{ kind: 'catalyst', options: ['Fe'] }])
  assert.deepEqual(unmetConditions({ catalyst: ['Fe', 'Pt'] }, lab(20, { catalysts: ['Pt'] })), [])
  assert.deepEqual(unmetConditions({ light: true }, lab(20)), [{ kind: 'light' }])
  assert.deepEqual(unmetConditions({ light: true }, lab(20, { light: true })), [])
  // deltaT alone never blocks a reaction.
  assert.deepEqual(unmetConditions({ deltaT: -25 }, lab(-30)), [])
})

test('selectVariant: ista snov, različna temperatura → različen produkt (eter / eten)', () => {
  const variants = [
    { recipe: 'eter', conditions: { minTemp: 130, maxTemp: 155 } },
    { recipe: 'eten', conditions: { minTemp: 165 } },
  ]
  assert.deepEqual(selectVariant(variants, lab(140)), { status: 'ok', recipe: 'eter' })
  assert.deepEqual(selectVariant(variants, lab(170)), { status: 'ok', recipe: 'eten' })
  // 20 °C: both too cold, the closer one (eter) is suggested.
  assert.deepEqual(selectVariant(variants, lab(20)), { status: 'unmet', recipe: 'eter', unmet: [{ kind: 'too-cold', minTemp: 130 }] })
  // 160 °C: between the windows, the nearer boundary wins (165 is 5 °C away, 155 is 5 °C away → first by order).
  const between = selectVariant(variants, lab(162))
  assert.equal(between?.status, 'unmet')
  assert.equal(between?.recipe, 'eten')
  assert.equal(selectVariant([], lab(20)), null)
})

test('explainUnmet da razumljivo slovensko razlago', () => {
  assert.match(explainUnmet([{ kind: 'too-cold', minTemp: 400 }]), /400 °C.*gorilnikom/)
  assert.match(explainUnmet([{ kind: 'too-hot', maxTemp: 155 }]), /ledena kopel/)
  assert.match(explainUnmet([{ kind: 'catalyst', options: ['V2O5'] }], () => 'V₂O₅'), /katalizator \(V₂O₅\).*ne porabi/)
  assert.match(explainUnmet([{ kind: 'light' }]), /svetilko/)
})

test('applyHeat: eksotermna segreje, endotermna ohladi, z mejami', () => {
  assert.equal(applyHeat(20, 45, 500), 65)
  assert.equal(applyHeat(20, -25, 500), -5)
  assert.equal(applyHeat(-20, -25, 500), MIN_LAB_TEMPERATURE)
  assert.equal(applyHeat(490, 45, 500), 500)
  assert.equal(applyHeat(20, undefined, 500), 20)
})

test('deriveLabMechanics izpelje katalizatorje, svetilko in razpon temperature samo iz receptov', () => {
  const mechanics = deriveLabMechanics([
    { reactants: ['N2', 'H2'], conditions: { minTemp: 400, catalyst: ['Fe'] } },
    { reactants: ['SO2', 'O2'], conditions: { minTemp: 400, catalyst: ['V2O5'] } },
    { reactants: ['H2', 'Cl2'], conditions: { light: true } },
    { reactants: ['Ba(OH)2', 'NH4Cl'], conditions: { deltaT: -25 } },
    { reactants: ['H', 'H'] },
  ])
  assert.deepEqual(mechanics.catalysts, ['Fe', 'V2O5'])
  assert.equal(mechanics.needsLight, true)
  assert.deepEqual(mechanics.temperatureRange, [MIN_LAB_TEMPERATURE, 440])
  assert.deepEqual(mechanics.heatEffects, [{ reactants: ['Ba(OH)2', 'NH4Cl'], deltaT: -25 }])
  assert.equal(deriveLabMechanics([{ reactants: ['H', 'H'] }]).needsLight, false)
})
