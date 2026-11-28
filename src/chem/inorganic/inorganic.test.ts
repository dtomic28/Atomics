import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toNumber } from '../rational.ts'
import { parseFormula } from '../formula.ts'
import { BINARY_COMPOUNDS, OXIDATION_EXERCISES } from './compounds.ts'
import { checkBinaryName, formulaFromName, nameBinary } from './naming.ts'
import { formatOxidation, oxidationNumbers, roman } from './oxidation.ts'

const ox = (formula: string) =>
  Object.fromEntries(Object.entries(oxidationNumbers(formula).numbers).map(([s, n]) => [s, formatOxidation(n)]))

test('oksidacijska števila: pravila in vsota = naboj', () => {
  assert.deepEqual(ox('H2O'), { H: '+1', O: '−2' })
  assert.deepEqual(ox('H2O2'), { H: '+1', O: '−1' })
  assert.deepEqual(ox('OF2'), { F: '−1', O: '+2' })
  assert.deepEqual(ox('NaH'), { Na: '+1', H: '−1' })
  assert.deepEqual(ox('KO2'), { K: '+1', O: '−1/2' })
  assert.deepEqual(ox('Fe2O3'), { O: '−2', Fe: '+3' })
  assert.deepEqual(ox('Fe3O4'), { O: '−2', Fe: '+8/3' })
  assert.deepEqual(ox('H2SO4'), { H: '+1', O: '−2', S: '+6' })
  assert.deepEqual(ox('KMnO4'), { K: '+1', O: '−2', Mn: '+7' })
  assert.deepEqual(ox('K2Cr2O7'), { K: '+1', O: '−2', Cr: '+6' })
  assert.deepEqual(ox('NH4+'), { H: '+1', N: '−3' })
  assert.deepEqual(ox('SO4^2-'), { O: '−2', S: '+6' })
  assert.deepEqual(ox('NaClO'), { Na: '+1', O: '−2', Cl: '+1' })
  assert.deepEqual(ox('CS2'), { S: '−2', C: '+4' })
  assert.deepEqual(ox('SiC'), { C: '−4', Si: '+4' })
  assert.deepEqual(ox('S8'), { S: '0' })
  for (const formula of OXIDATION_EXERCISES) {
    const { numbers, charge } = oxidationNumbers(formula)
    const { counts } = parseFormula(formula)
    const sum = Object.entries(numbers).reduce((s, [el, n]) => s + toNumber(n) * counts[el]!, 0)
    assert.ok(Math.abs(sum - charge) < 1e-9, formula)
  }
})

test('rimske številke', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(roman), ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'])
})

test('imena binarnih spojin: Stockov sistem in množilne predpone', () => {
  const n = (f: string) => nameBinary(f)!
  assert.equal(n('Fe2O3').name, 'železov(III) oksid')
  assert.equal(n('Fe2O3').multiplicative, 'diželezov trioksid')
  assert.equal(n('FeCl2').name, 'železov(II) klorid')
  assert.equal(n('Cu2O').name, 'bakrov(I) oksid')
  assert.equal(n('PbO2').name, 'svinčev(IV) oksid')
  assert.equal(n('NaCl').name, 'natrijev klorid')
  assert.equal(n('Na2O').multiplicative, 'dinatrijev oksid')
  assert.equal(n('MgBr2').multiplicative, 'magnezijev dibromid')
  assert.equal(n('AlI3').multiplicative, 'aluminijev trijodid')
  assert.equal(n('Al2O3').name, 'aluminijev oksid')
  assert.equal(n('NO2').name, 'dušikov dioksid')
  assert.equal(n('N2O4').name, 'didušikov tetraoksid')
  assert.equal(n('N2O5').name, 'didušikov pentaoksid')
  assert.equal(n('P2O5').name, 'difosforjev pentaoksid')
  assert.equal(n('SiO2').name, 'silicijev dioksid')
  assert.equal(n('CO').name, 'ogljikov oksid')
  assert.ok(n('CO').accepted.includes('ogljikov monoksid'))
  assert.equal(n('SF6').name, 'žveplov heksafluorid')
  assert.equal(n('OF2').name, 'kisikov difluorid')
  assert.equal(n('HCl').name, 'vodikov klorid')
  assert.equal(n('Cl2O7').name, 'diklorov heptaoksid')
  assert.equal(n('XeF4').name, 'ksenonov tetrafluorid')
  assert.equal(n('UF6').name, 'uranov(VI) fluorid')
  assert.ok(n('NO2').accepted.includes('dušikov(IV) oksid'))
  assert.equal(n('AgCl').name, 'srebrov klorid')
  assert.equal(n('HgO').name, 'živosrebrov(II) oksid')
  // Formula order follows the IUPAC element sequence regardless of how it was typed.
  assert.equal(n('Cl2Mg').formula, 'MgCl2')
  assert.equal(n('F2O').formula, 'OF2')
  for (const c of BINARY_COMPOUNDS) assert.ok(nameBinary(c.formula), c.formula)
})

test('preverjanje imena: sprejme oba sistema in pojasni napake', () => {
  assert.equal(checkBinaryName('Fe2O3', 'železov(III) oksid').ok, true)
  assert.equal(checkBinaryName('Fe2O3', 'Železov (III) oksid').ok, true)
  assert.equal(checkBinaryName('Fe2O3', 'diželezov trioksid').ok, true)
  assert.match(checkBinaryName('Fe2O3', 'železov(II) oksid').message, /oksidacijsko število/)
  assert.match(checkBinaryName('Fe2O3', 'železov oksid').message, /rimsko številko/)
  assert.match(checkBinaryName('N2O4', 'dušikov tetraoksid').message, /predpone/)
  assert.equal(checkBinaryName('H2O', 'voda').ok, true)
  assert.match(checkBinaryName('NaCl', 'kloridov natrij').message, /natrijev/)
})

test('formula iz imena', () => {
  assert.equal(formulaFromName('železov(III) oksid'), 'Fe2O3')
  assert.equal(formulaFromName('bakrov(I) oksid'), 'Cu2O')
  assert.equal(formulaFromName('svinčev(IV) oksid'), 'PbO2')
  assert.equal(formulaFromName('natrijev klorid'), 'NaCl')
  assert.equal(formulaFromName('aluminijev oksid'), 'Al2O3')
  assert.equal(formulaFromName('magnezijev nitrid'), 'Mg3N2')
  assert.equal(formulaFromName('didušikov tetraoksid'), 'N2O4')
  assert.equal(formulaFromName('ogljikov monoksid'), 'CO')
  assert.equal(formulaFromName('difosforjev pentaoksid'), 'P2O5')
  assert.equal(formulaFromName('železov oksid'), 'FeO')
  assert.equal(formulaFromName('ogljikov oksid'), 'CO')
  assert.equal(formulaFromName('nekaj'), null)
  // Round trip for every exercise compound.
  for (const c of BINARY_COMPOUNDS) {
    const name = nameBinary(c.formula)!
    assert.equal(formulaFromName(name.name), name.formula, name.name)
    assert.equal(formulaFromName(name.multiplicative), name.formula, name.multiplicative)
  }
})
