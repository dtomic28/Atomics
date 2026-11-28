import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isOrganic, molecularFormula, rationalFormula, skeleton } from './formulaTypes.ts'
import { parseSmiles } from './smiles.ts'

const rational = (smiles: string) => rationalFormula(parseSmiles(smiles))

test('racionalna formula iz grafa', () => {
  assert.equal(rational('C'), 'CH4')
  assert.equal(rational('CC'), 'CH3CH3')
  assert.equal(rational('CCO'), 'CH3CH2OH')
  assert.equal(rational('CO'), 'CH3OH')
  assert.equal(rational('C=C'), 'CH2=CH2')
  assert.equal(rational('C#C'), 'CH≡CH')
  assert.equal(rational('C=CCC'), 'CH2=CHCH2CH3')
  assert.equal(rational('CC(C)C'), 'CH3CH(CH3)CH3')
  assert.equal(rational('CC(C)(C)C'), 'CH3C(CH3)2CH3')
  assert.equal(rational('CCOCC'), 'CH3CH2OCH2CH3')
  assert.equal(rational('CCC(CC)CC'), 'CH3CH2CH(CH2CH3)CH2CH3')
  assert.equal(rational('CC(Br)C'), 'CH3CH(Br)CH3')
  assert.equal(rational('P12P3P1P23'), null)
})

test('molekulska formula po Hillu in skeletna zgradba', () => {
  assert.equal(molecularFormula(parseSmiles('CCO')), 'C2H6O')
  assert.equal(molecularFormula(parseSmiles('C(Cl)(Cl)(Cl)Cl')), 'CCl4')
  assert.equal(isOrganic(parseSmiles('CCO')), true)
  assert.equal(isOrganic(parseSmiles('O=C=O')), false)
  const sk = skeleton(parseSmiles('CCO'))
  assert.equal(sk.graph.atoms.length, 3)
  assert.deepEqual(sk.hydrogens, [3, 2, 1])
})
