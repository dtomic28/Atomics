import { test } from 'node:test'
import assert from 'node:assert/strict'
import { balance, describeSystem, formatBalanced, isBalanced, isSmallest, parseEquation } from './balance.ts'
import { molarMass, parseFormula, prettyFormula, FormulaError } from './formula.ts'

const coefficientsOf = (equation: string): readonly number[] => {
  const result = balance(equation)
  assert.ok(result.ok, `${equation} bi morala biti rešljiva`)
  return result.coefficients
}

test('parseFormula: skupine, hidrati, naboji in agregatna stanja', () => {
  assert.deepEqual(parseFormula('Ca(OH)2').counts, { Ca: 1, O: 2, H: 2 })
  assert.deepEqual(parseFormula('Ba(OH)2·8H2O').counts, { Ba: 1, O: 10, H: 18 })
  assert.deepEqual(parseFormula('CuSO4*5H2O').counts, { Cu: 1, S: 1, O: 9, H: 10 })
  assert.deepEqual(parseFormula('(NH4)2SO4').counts, { N: 2, H: 8, S: 1, O: 4 })
  assert.deepEqual(parseFormula('CH3COOH').counts, { C: 2, H: 4, O: 2 })
  assert.equal(parseFormula('SO4^2-').charge, -2)
  assert.equal(parseFormula('NH4+').charge, 1)
  assert.equal(parseFormula('Fe³⁺').charge, 3)
  assert.equal(parseFormula('SO₄²⁻').charge, -2)
  assert.deepEqual(parseFormula('H₂O(l)').counts, { H: 2, O: 1 })
  assert.equal(parseFormula('NaCl(aq)').state, 'aq')
})

test('parseFormula zavrne napačne formule s slovenskim sporočilom', () => {
  assert.throws(() => parseFormula('Xx2'), FormulaError)
  assert.throws(() => parseFormula('Ca(OH2'), /zaklepaj/)
  assert.throws(() => parseFormula('h2o'), FormulaError)
  assert.throws(() => parseFormula('H0'), /0/)
})

test('molarMass: vrednosti iz RSC (na 0,01 g/mol)', () => {
  const close = (formula: string, expected: number) =>
    assert.ok(Math.abs(molarMass(formula) - expected) < 0.01, `${formula}: ${molarMass(formula)} ≠ ${expected}`)
  close('H2O', 18.015)
  close('CO2', 44.009)
  close('NaCl', 58.44)
  close('CaCO3', 100.086)
  close('KClO3', 122.548)
  close('H2O2', 34.014)
  close('C2H5OH', 46.069)
  close('Ba(OH)2·8H2O', 315.46)
  close('NH4Cl', 53.489)
  close('CuSO4', 159.6)
  close('Pb(NO3)2', 331.2)
  close('UF6', 352.019)
})

test('prettyFormula pretvori indekse in naboje, hidratni koeficient pusti', () => {
  assert.equal(prettyFormula('Ca(OH)2'), 'Ca(OH)₂')
  assert.equal(prettyFormula('SO4^2-'), 'SO₄²⁻')
  assert.equal(prettyFormula('NH4+'), 'NH₄⁺')
  assert.equal(prettyFormula('CuSO4·5H2O'), 'CuSO₄·5H₂O')
  assert.equal(prettyFormula('NaCl(aq)'), 'NaCl(aq)')
})

test('balance: enačbe iz učnega načrta (str. 62) dobijo najmanjše cele koeficiente', () => {
  assert.deepEqual(coefficientsOf('H2 + O2 -> H2O'), [2, 1, 2])
  assert.deepEqual(coefficientsOf('H2O2 -> H2O + O2'), [2, 2, 1])
  assert.deepEqual(coefficientsOf('KClO3 -> KCl + O2'), [2, 2, 3])
  assert.deepEqual(coefficientsOf('CaCO3 + HCl -> CaCl2 + CO2 + H2O'), [1, 2, 1, 1, 1])
  assert.deepEqual(coefficientsOf('Zn + HCl -> ZnCl2 + H2'), [1, 2, 1, 1])
  assert.deepEqual(coefficientsOf('NaHCO3 + CH3COOH -> CH3COONa + CO2 + H2O'), [1, 1, 1, 1, 1])
  assert.deepEqual(coefficientsOf('Mg + O2 -> MgO'), [2, 1, 2])
  assert.deepEqual(coefficientsOf('Mg + N2 -> Mg3N2'), [3, 1, 1])
  assert.deepEqual(coefficientsOf('S + O2 -> SO2'), [1, 1, 1])
  assert.deepEqual(coefficientsOf('C3H8 + O2 -> CO2 + H2O'), [1, 5, 3, 4])
  assert.deepEqual(coefficientsOf('C4H10 + O2 -> CO2 + H2O'), [2, 13, 8, 10])
  assert.deepEqual(coefficientsOf('C2H5OH + O2 -> CO2 + H2O'), [1, 3, 2, 3])
  assert.deepEqual(coefficientsOf('Zn + CuSO4 -> ZnSO4 + Cu'), [1, 1, 1, 1])
  assert.deepEqual(coefficientsOf('Ba(OH)2·8H2O + NH4Cl -> BaCl2 + NH3 + H2O'), [1, 2, 1, 2, 10])
  assert.deepEqual(coefficientsOf('Pb(NO3)2 + KI -> PbI2 + KNO3'), [1, 2, 1, 2])
})

test('balance: zahtevnejše enačbe (redoks, veliki koeficienti)', () => {
  assert.deepEqual(coefficientsOf('KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O'), [2, 16, 2, 2, 5, 8])
  assert.deepEqual(coefficientsOf('Cu + HNO3 -> Cu(NO3)2 + NO + H2O'), [3, 8, 3, 2, 4])
  assert.deepEqual(coefficientsOf('C8H18 + O2 -> CO2 + H2O'), [2, 25, 16, 18])
  assert.deepEqual(coefficientsOf('Fe2O3 + CO -> Fe + CO2'), [1, 3, 2, 3])
  assert.deepEqual(coefficientsOf('K4Fe(CN)6 + KMnO4 + H2SO4 -> KHSO4 + Fe2(SO4)3 + MnSO4 + HNO3 + CO2 + H2O'), [
    10, 122, 299, 162, 5, 122, 60, 60, 188,
  ])
})

test('balance: ionske enačbe ohranjajo tudi naboj', () => {
  assert.deepEqual(coefficientsOf('Ag+ + Cl- -> AgCl'), [1, 1, 1])
  assert.deepEqual(coefficientsOf('Ba^2+ + SO4^2- -> BaSO4'), [1, 1, 1])
  assert.deepEqual(coefficientsOf('Fe^3+ + OH- -> Fe(OH)3'), [1, 3, 1])
  assert.deepEqual(coefficientsOf('Cu^2+ + Zn -> Cu + Zn^2+'), [1, 1, 1, 1])
  // Brez vrstice za naboj bi bila rešitev 1, 1, 1, 1; naboj prisili 2 Fe³⁺.
  assert.deepEqual(coefficientsOf('Fe^3+ + Cu -> Fe^2+ + Cu^2+'), [2, 1, 2, 1])
  assert.deepEqual(coefficientsOf('MnO4- + Fe^2+ + H+ -> Mn^2+ + Fe^3+ + H2O'), [1, 5, 8, 1, 5, 4])
})

test('balance: nerešljive in dvoumne enačbe', () => {
  const impossible = balance('H2 + O2 -> NaCl')
  assert.equal(impossible.ok, false)
  assert.equal(!impossible.ok && impossible.reason, 'impossible')

  const ambiguous = balance('H2 + O2 -> H2O + H2O2')
  assert.equal(!ambiguous.ok && ambiguous.reason, 'ambiguous')

  const parseError = balance('H2 + O2')
  assert.equal(!parseError.ok && parseError.reason, 'parse')

  // Produkt na napačni strani: H2O kot reaktant pri gorenju vodika ne da pozitivnih koeficientov.
  const wrongSide = balance('H2 + O2 + H2O -> H2O2')
  assert.equal(wrongSide.ok, false)
})

test('balance sprejme zapis z indeksi, brez presledkov in obstoječe koeficiente', () => {
  assert.deepEqual(coefficientsOf('H₂ + O₂ → H₂O'), [2, 1, 2])
  assert.deepEqual(coefficientsOf('H2+O2->H2O'), [2, 1, 2])
  assert.deepEqual(coefficientsOf('3 H2 + 7 O2 = 5 H2O'), [2, 1, 2])
  assert.deepEqual(coefficientsOf('Na++Cl-->NaCl'), [1, 1, 1])
})

test('isBalanced in isSmallest preverita učenčeve koeficiente', () => {
  const equation = parseEquation('H2 + O2 -> H2O')
  assert.equal(isBalanced(equation, [2, 1, 2]), true)
  assert.equal(isBalanced(equation, [4, 2, 4]), true)
  assert.equal(isSmallest([4, 2, 4]), false)
  assert.equal(isSmallest([2, 1, 2]), true)
  assert.equal(isBalanced(equation, [1, 1, 1]), false)
  assert.equal(isBalanced(equation, [2, 1]), false)
  assert.equal(isBalanced(equation, [0, 0, 0]), false)
})

test('describeSystem izpiše sistem linearnih enačb, formatBalanced urejeno enačbo', () => {
  const result = balance('H2 + O2 -> H2O')
  assert.ok(result.ok)
  assert.deepEqual(describeSystem(result.equation, result.rows), ['H: 2a = 2c', 'O: 2b = c'])
  assert.equal(formatBalanced(result.equation, result.coefficients), '2 H2 + O2 → 2 H2O')
  assert.equal(formatBalanced(result.equation, result.coefficients, prettyFormula), '2 H₂ + O₂ → 2 H₂O')
})
