import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCombiner, recipeKey } from './combine.js'
import { balance } from '../chem/balance.ts'
import { DEFAULT_LAB } from '../chem/conditions.ts'

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const atoms = load('../data/atoms.json')
const molecules = load('../data/molecules.json')
const data = {
  atoms,
  substances: molecules.substances,
  recipes: molecules.recipes,
  rejections: molecules.rejections,
  rejectionDefaults: molecules.rejectionDefaults,
}
const { combine, react, explainRejection, allSubstances, isFragment, isCatalyst, countsInProgress } =
  createCombiner(data)
const ids = (result) => result.products.map((p) => p.id)

// "Ca(OH)₂" → { Ca: 1, O: 2, H: 2 }
function countAtoms(formula) {
  const ascii = formula
    .replace(/[₀-₉]/g, (d) => d.charCodeAt(0) - 0x2080)
    .replace(/\(([^)]+)\)(\d+)/g, (_, group, n) => group.repeat(Number(n)))
  const counts = {}
  for (const [, symbol, n] of ascii.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
    counts[symbol] = (counts[symbol] ?? 0) + Number(n || 1)
  }
  return counts
}

const formulaOf = (id) =>
  atoms.find((a) => a.symbol === id)?.symbol ?? molecules.substances.find((s) => s.id === id).formula

function sumAtoms(substanceIds) {
  const total = {}
  for (const id of substanceIds) {
    for (const [symbol, n] of Object.entries(countAtoms(formulaOf(id)))) {
      total[symbol] = (total[symbol] ?? 0) + n
    }
  }
  return Object.fromEntries(Object.entries(total).sort())
}

// Vse, kar je dosegljivo iz danih atomov z recepti.
function reachableFrom(startIds) {
  const reachable = new Set(startIds)
  let changed = true
  while (changed) {
    changed = false
    for (const { reactants, products } of molecules.recipes) {
      if (!reactants.every((r) => reachable.has(r))) continue
      for (const p of products) {
        if (!reachable.has(p)) {
          reachable.add(p)
          changed = true
        }
      }
    }
  }
  return reachable
}

test('countAtoms pravilno prešteje atome, tudi z oklepaji', () => {
  assert.deepEqual(countAtoms('Ca(OH)₂'), { Ca: 1, O: 2, H: 2 })
  assert.deepEqual(countAtoms('H₂SO₄'), { H: 2, S: 1, O: 4 })
})

test('vsak recept ohranja atome (zakon o ohranitvi mase)', () => {
  // Laboratory recipes (type 'lab') with two items on the canvas cannot always show the full
  // stoichiometry (N2 + 3 H2 → 2 NH3); they carry a balanced equation instead, checked below.
  for (const { reactants, products, balanced: equation } of molecules.recipes) {
    if (equation && JSON.stringify(sumAtoms(products)) !== JSON.stringify(sumAtoms(reactants))) continue
    assert.deepEqual(
      sumAtoms(products),
      sumAtoms(reactants),
      `${reactants.join(' + ')} → ${products.join(' + ')}`,
    )
  }
})

test('recepti z urejeno enačbo (balanced) se dajo urediti in se ujemajo z reaktanti in produkti', () => {
  const ascii = (id) => id
  for (const recipe of molecules.recipes.filter((r) => r.balanced)) {
    const result = balance(recipe.balanced)
    assert.ok(result.ok, recipe.balanced)
    const species = new Set([...result.equation.reactants, ...result.equation.products].map((s) => s.formula))
    // Dissolution equations list the hydrated ions of the solution product (NaCl → Na+ + Cl-).
    const ions = recipe.products.flatMap((id) => molecules.substances.find((s) => s.id === id)?.ions ?? [])
    const onCanvas = new Set([...recipe.reactants, ...recipe.products, ...ions].map(ascii))
    for (const formula of species) assert.ok(onCanvas.has(formula), `${recipe.balanced}: ${formula}`)
  }
})

test('v igri je 65 receptov z veljavnim tipom', () => {
  // 46 original recipes + 13 for gimnazija (new atoms F, K, Fe and laboratory reactions with
  // conditions) + 5 dissolutions of ionic compounds in water + neutralisation of the NaOH solution.
  assert.equal(molecules.recipes.length, 65)
  for (const r of molecules.recipes) assert.ok(['elementary', 'net', 'lab'].includes(r.type), r.reactants.join('+'))
})

test('recipeKey ni odvisen od vrstnega reda', () => {
  assert.equal(recipeKey('H', 'Cl'), recipeKey('Cl', 'H'))
})

test('H + H → H₂', () => {
  const result = combine('H', 'H')
  assert.equal(result.product.id, 'H2')
  assert.equal(result.equation, 'H + H → H₂')
  assert.equal(result.type, 'elementary')
})

test('voda nastane po korakih prek OH', () => {
  assert.equal(combine('H', 'O').product.id, 'OH')
  assert.equal(combine('OH', 'H').product.id, 'H2O')
  assert.deepEqual(ids(combine('O', 'H2')), ['OH', 'H'])
  assert.deepEqual(ids(combine('H2', 'OH')), ['H2O', 'H'])
})

test('metan in amoniak se gradita z dodajanjem vodika', () => {
  let current = 'C'
  for (const next of ['CH', 'CH2', 'CH3', 'CH4']) {
    current = combine(current, 'H').product.id
    assert.equal(current, next)
  }
  current = 'N'
  for (const next of ['NH', 'NH2', 'NH3']) {
    current = combine(current, 'H').product.id
    assert.equal(current, next)
  }
})

test('ostanki: C + O₂ → CO + O, Mg + O₂ → MgO + O, H₂ + Cl₂ → HCl + HCl', () => {
  assert.deepEqual(ids(combine('C', 'O2')), ['CO', 'O'])
  assert.deepEqual(ids(combine('Mg', 'O2')), ['MgO', 'O'])
  // H2 + Cl2 now needs light (conditions.light); in the dark nothing happens.
  assert.equal(combine('H2', 'Cl2'), null)
  assert.deepEqual(ids(combine('H2', 'Cl2', { ...DEFAULT_LAB, light: true })), ['HCl', 'HCl'])
  assert.equal(combine('Mg', 'O2').type, 'net')
})

test('kisli dež: SO₂ + O → SO₃, SO₃ + H₂O → H₂SO₄', () => {
  assert.equal(combine('SO2', 'O').product.id, 'SO3')
  assert.equal(combine('SO3', 'H2O').product.id, 'H2SO4')
  assert.equal(combine('SO2', 'H2O2').product.id, 'H2SO4')
})

test('combine sprejme tudi objekte (atom, snov, element na platnu)', () => {
  assert.equal(combine({ symbol: 'H' }, { substanceId: 'Cl' }).product.id, 'HCl')
  assert.equal(combine({ id: 'OH' }, 'H').product.name, 'voda')
})

test('neobstoječa ali odstranjena kombinacija vrne null', () => {
  assert.equal(combine('H', 'Na'), null)
  assert.equal(combine('C', 'H2'), null)
  assert.equal(combine('N2', 'H2'), null)
  assert.equal(combine('H', 'neznano'), null)
  assert.equal(combine(null, 'H'), null)
})

test('nevtralizacija NaOH + HCl da dve snovi', () => {
  const result = combine('NaOH', 'HCl')
  assert.deepEqual(ids(result), ['NaCl', 'H2O'])
  assert.equal(result.equation, 'NaOH + HCl → NaCl + H₂O')
})

test('explainRejection: posebna razlaga, kovine, splošno besedilo', () => {
  assert.match(explainRejection('H2', 'N2'), /Haber-Bosch/)
  assert.match(explainRejection('C', 'H2'), /4 vodike/)
  assert.match(explainRejection('Na', 'Na'), /kovinsko mrežo/)
  assert.match(explainRejection('Mg', 'Ca'), /kovinsko mrežo/)
  assert.equal(explainRejection('OH', 'Na'), 'Ti delci ne tvorijo stabilne snovi.')
  assert.equal(explainRejection('H', 'H'), null)
})

test('zavrnjene kombinacije niso hkrati recepti', () => {
  for (const { reactants } of molecules.rejections) assert.equal(combine(...reactants), null)
})

test('19 snovi šteje v napredek, po stopnjah 4 / 6 / 4 / 5', () => {
  const counted = allSubstances.filter((s) => countsInProgress(s.id))
  assert.equal(counted.length, 19)
  const perLevel = [1, 2, 3, 4].map((l) => counted.filter((s) => s.level === l).length)
  assert.deepEqual(perLevel, [4, 6, 4, 5])
  assert.equal(countsInProgress('SO3'), false)
  assert.equal(countsInProgress('OH'), false)
})

test('6 fragmentov s številom prostih elektronov', () => {
  const fragments = allSubstances.filter((s) => isFragment(s.id))
  assert.deepEqual(
    fragments.map((f) => [f.id, f.freeElectrons]),
    [['OH', 1], ['CH', 3], ['CH2', 2], ['CH3', 1], ['NH', 2], ['NH2', 1]],
  )
})

test('vsaka snov ima vsa polja za infoboks (fragmenti za mini infoboks)', () => {
  const required = ['id', 'formula', 'name', 'level', 'bond', 'description', 'foundIn']
  for (const s of allSubstances) {
    const fields = isFragment(s.id) ? [...required, 'freeElectrons'] : [...required, 'uses', 'hint']
    for (const field of fields) assert.ok(s[field] != null && s[field] !== '', `${s.id}: ${field}`)
    assert.ok(['covalent', 'ionic'].includes(s.bond), `${s.id}: bond`)
  }
})

// Shelf reagents (ethanol, V2O5 …) are starting materials like atoms.
const reagents = molecules.substances.filter((s) => s.reagent).map((s) => s.id)

test('vsako snov in fragment je mogoče odkriti iz atomov in reagentov s police', () => {
  const reachable = reachableFrom([...atoms.map((a) => a.symbol), ...reagents])
  const missing = allSubstances.filter((s) => !reachable.has(s.id)).map((s) => s.id)
  assert.deepEqual(missing, [])
})

test('vsako snov stopnje N je mogoče odkriti z atomi, odklenjenimi do stopnje N', () => {
  for (const level of [1, 2, 3, 4]) {
    // Reagents are on the shelf from stage 4 on (together with F, K and Fe).
    const start = atoms.filter((a) => a.unlockLevel <= level).map((a) => a.symbol)
    const reachable = reachableFrom(level >= 4 ? [...start, ...reagents] : start)
    for (const s of allSubstances.filter((s) => s.level === level)) {
      assert.ok(reachable.has(s.id), `${s.id} ni dosegljiv na stopnji ${level}`)
    }
  }
})

test('neveljavni podatki vržejo napako', () => {
  assert.throws(() => createCombiner({ ...data, recipes: [{ reactants: ['H', 'X'], products: ['H2'] }] }))
  assert.throws(() =>
    createCombiner({ ...data, recipes: [molecules.recipes[0], { reactants: ['H', 'H'], products: ['O2'] }] }),
  )
  assert.throws(() =>
    createCombiner({ ...data, rejections: [{ reactants: ['H', 'H'], reason: 'x' }] }),
  )
})

test('pogoji: ista para, različna temperatura → dietil eter (prek vmesnega produkta) ali eten', () => {
  const at = (temperature) => ({ ...DEFAULT_LAB, temperature })
  assert.equal(combine('C2H5OH', 'H2SO4'), null)
  assert.match(explainRejection('C2H5OH', 'H2SO4'), /130 °C/)
  assert.deepEqual(ids(combine('C2H5OH', 'H2SO4', at(140))), ['C2H5OSO3H', 'H2O'])
  assert.deepEqual(ids(combine('C2H5OSO3H', 'C2H5OH', at(140))), ['C2H5OC2H5', 'H2SO4'])
  const ethene = combine('C2H5OH', 'H2SO4', at(170))
  assert.deepEqual(ids(ethene), ['C2H4', 'H2O', 'H2SO4'])
  // Ethene is an alkene (double bond), never an alkyne.
  assert.equal(ethene.product.organicClass, 'alken')
  assert.equal(ethene.product.bondOrder, 2)
  // Between the two windows nothing runs, and the hint lists both.
  assert.equal(combine('C2H5OH', 'H2SO4', at(160)), null)
  assert.match(explainRejection('C2H5OH', 'H2SO4', at(160)), /dietil eter|etil hidrogensulfat/)
})

test('pogoji: katalizator se ne porabi, svetloba, Haber-Bosch', () => {
  const lab = (extra) => ({ ...DEFAULT_LAB, ...extra })
  assert.equal(combine('N2', 'H2', lab({ temperature: 450 })), null)
  assert.match(explainRejection('N2', 'H2', lab({ temperature: 450 })), /katalizator \(Fe\)/)
  const ammonia = combine('N2', 'H2', lab({ temperature: 450, catalysts: ['Fe'] }))
  assert.deepEqual(ids(ammonia), ['NH3'])
  assert.equal(ammonia.balanced, 'N2 + H2 -> NH3')
  assert.deepEqual(ids(combine('SO2', 'O2', lab({ temperature: 420, catalysts: ['V2O5'] }))), ['SO3', 'O'])
  assert.equal(combine('SO2', 'O2', lab({ temperature: 420 })), null)
  // Dropping a reactant on the catalyst explains what a catalyst is.
  assert.match(explainRejection('V2O5', 'SO2'), /katalizator/)
  assert.equal(isCatalyst('Fe'), true)
  assert.equal(isCatalyst('H2'), false)
})

test('pogoji: toplotni učinek je del recepta (eksotermna / endotermna)', () => {
  assert.equal(combine('CaO', 'H2O').conditions.deltaT, 45)
  assert.equal(combine('Ba(OH)2', 'NH4Cl').conditions.deltaT, -25)
  // The follow-up reaction needs heat: at room temperature it waits.
  assert.equal(react('Ca(OH)2', 'NH4Cl').status, 'unmet')
  assert.equal(react('Ca(OH)2', 'NH4Cl', { ...DEFAULT_LAB, temperature: 65 }).status, 'ok')
})

test('nove snovi z novimi atomi F, K, Fe', () => {
  assert.equal(combine('H', 'F').product.id, 'HF')
  assert.equal(combine('K', 'Cl').product.id, 'KCl')
  assert.deepEqual(ids(combine('K', 'Cl2')), ['KCl', 'Cl'])
  assert.match(explainRejection('K', 'Fe'), /kovinsko mrežo/)
})

test('dvoumni recepti brez pogojev vržejo napako', () => {
  const twice = { reactants: ['H', 'H'], products: ['H2'], type: 'elementary' }
  assert.throws(() => createCombiner({ ...data, recipes: [...molecules.recipes, twice] }), /Podvojen recept/)
  const sameConditions = { ...twice, reactants: ['C2H5OH', 'H2SO4'], products: ['C2H4', 'H2O', 'H2SO4'], conditions: { minTemp: 165 } }
  assert.throws(() => createCombiner({ ...data, recipes: [...molecules.recipes, sameConditions] }), /Podvojen recept/)
})

test('raztapljanje ionskih spojin: ioni se hidratirajo, NaOH segreje, NH4Cl ohladi', () => {
  const salt = combine('NaCl', 'H2O')
  assert.deepEqual(ids(salt), ['NaCl(aq)'])
  assert.deepEqual(salt.product.ions, ['Na+', 'Cl-'])
  assert.equal(combine('NaOH', 'H2O').conditions.deltaT, 15)
  assert.equal(combine('NH4Cl', 'H2O').conditions.deltaT, -8)
  // The dissociation equation balances including charge: MgCl2 → Mg²⁺ + 2 Cl⁻.
  const mg = balance(molecules.recipes.find((r) => r.reactants[0] === 'MgCl2' && r.reactants[1] === 'H2O').balanced)
  assert.ok(mg.ok)
  assert.deepEqual(mg.coefficients, [1, 1, 2])
})
