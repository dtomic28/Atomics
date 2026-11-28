import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCombiner } from '../logic/combine.js'
import { ActionTypes, createGameReducer, createInitialState, progressOf } from './gameReducer.js'

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const atoms = load('../data/atoms.json')
const molecules = load('../data/molecules.json')
const { combine, react, explainRejection, isFragment, isCatalyst, countsInProgress } = createCombiner({
  atoms,
  substances: molecules.substances,
  recipes: molecules.recipes,
  rejections: molecules.rejections,
  rejectionDefaults: molecules.rejectionDefaults,
})

function setup() {
  let n = 0
  const reducer = createGameReducer({
    combine,
    atoms,
    isFragment,
    explainRejection,
    createId: () => `id${++n}`,
  })
  return { reducer, state: createInitialState(atoms) }
}

// Reducer with the full lab mechanics (react + catalysts), as GameProvider wires it.
function labSetup() {
  let n = 0
  const reducer = createGameReducer({
    combine,
    react,
    atoms,
    unlockable: molecules.substances.filter((s) => s.reagent).map((s) => s.id),
    isFragment,
    isCatalyst,
    isIndicator: (id) => id === 'indikator',
    pHOf: (id) => ({ HCl: 1, 'NaOH(aq)': 13 })[id] ?? null,
    explainRejection,
    maxTemperature: 450,
    createId: () => `id${++n}`,
  })
  return { reducer, state: createInitialState(atoms) }
}

const add = (substanceId, x = 0, y = 0) => ({ type: ActionTypes.ADD_TO_CANVAS, substanceId, x, y })
const bond = (sourceId, targetId, at) => ({ type: ActionTypes.COMBINE, sourceId, targetId, at })
const run = (reducer, state, actions) => actions.reduce(reducer, state)

// Stanje z danimi elementi na platnu (in v inventarju), za teste kasnejših stopenj.
const withCanvas = (items, discoveries = []) => ({
  canvas: items.map(([id, substanceId, x = 0, y = 0]) => ({ id, substanceId, x, y })),
  inventory: items.map(([, substanceId]) => substanceId),
  discoveries: discoveries.map((id, i) => ({ id, discoveredAt: i })),
  lastResult: null,
})

test('začetni inventar vsebuje samo odklenjene atome', () => {
  const { state } = setup()
  // Na začetku so odklenjeni samo atomi stopnje 1 (H, O, N, Cl); ostali se odklenejo po stopnjah.
  assert.deepEqual(state.inventory, ['H', 'O', 'N', 'Cl'])
  assert.deepEqual(state.canvas, [])
  assert.deepEqual(state.discoveries, [])
})

test('dodajanje na platno, premikanje in odstranjevanje', () => {
  const { reducer, state: s0 } = setup()
  let s = run(reducer, s0, [add('H', 10, 20), add('O', 30, 40)])
  assert.deepEqual(s.canvas.map((i) => i.substanceId), ['H', 'O'])

  s = reducer(s, { type: ActionTypes.MOVE_ON_CANVAS, id: 'id1', x: 99, y: 98 })
  assert.deepEqual(s.canvas.at(-1), { id: 'id1', substanceId: 'H', x: 99, y: 98 })

  s = reducer(s, { type: ActionTypes.REMOVE_FROM_CANVAS, id: 'id2' })
  assert.deepEqual(s.canvas.map((i) => i.id), ['id1'])
})

test('zaklenjenega atoma ni mogoče dodati na platno', () => {
  const { reducer, state } = setup()
  assert.equal(reducer(state, add('Mg')), state)
})

test('pravilna kombinacija ustvari novo snov in jo doda med odkritja in v inventar', () => {
  const { reducer, state: s0 } = setup()
  const s = run(reducer, s0, [add('H', 0, 0), add('H', 100, 50), bond('id1', 'id2', 123)])

  assert.deepEqual(s.canvas, [{ id: 'id3', substanceId: 'H2', x: 100, y: 50 }])
  assert.deepEqual(s.discoveries, [{ id: 'H2', discoveredAt: 123 }])
  assert.ok(s.inventory.includes('H2'))
  assert.equal(s.lastResult.type, 'discovery')
  assert.equal(s.lastResult.equation, 'H + H → H₂')
})

test('lastResult vsebuje ID-je na platnu za animacijo', () => {
  const { reducer, state: s0 } = setup()
  const s = run(reducer, s0, [add('H'), add('H'), bond('id1', 'id2')])
  assert.equal(s.lastResult.sourceId, 'id1')
  assert.equal(s.lastResult.targetId, 'id2')
  assert.deepEqual(s.lastResult.createdIds, ['id3'])
  assert.equal(s.lastResult.recipeType, 'elementary')
})

test('fragment gre med odkritja, ne pa v inventar in ne v napredek', () => {
  const { reducer, state: s0 } = setup()
  const s = run(reducer, s0, [add('H'), add('O'), bond('id1', 'id2')])
  assert.deepEqual(s.canvas.map((i) => i.substanceId), ['OH'])
  assert.deepEqual(s.discoveries.map((d) => d.id), ['OH'])
  assert.ok(!s.inventory.includes('OH'))
  assert.equal(s.lastResult.type, 'discovery')
  assert.equal(progressOf(s.discoveries, countsInProgress), 0)
})

test('voda po korakih: H + O → OH, OH + H → H₂O', () => {
  const { reducer, state: s0 } = setup()
  const s = run(reducer, s0, [add('H'), add('O'), bond('id1', 'id2'), add('H'), bond('id4', 'id3')])
  assert.deepEqual(s.canvas.map((i) => i.substanceId), ['H2O'])
  assert.deepEqual(s.discoveries.map((d) => d.id), ['OH', 'H2O'])
  assert.ok(s.inventory.includes('H2O'))
  assert.equal(progressOf(s.discoveries, countsInProgress), 1)
})

test('ostanek se pojavi na platnu poleg glavnega produkta', () => {
  const { reducer } = setup()
  const s = reducer(withCanvas([['a', 'C', 0, 0], ['b', 'O2', 200, 100]]), bond('a', 'b'))
  assert.deepEqual(
    s.canvas.map(({ substanceId, x, y }) => [substanceId, x, y]),
    [['CO', 200, 100], ['O', 256, 100]],
  )
  assert.deepEqual(s.lastResult.createdIds.length, 2)
  assert.deepEqual(s.lastResult.newDiscoveries, ['CO'])
})

test('postavitev produktov dobi preostale elemente in meje platna', () => {
  let received
  const reducer = createGameReducer({
    combine,
    atoms,
    createId: () => 'new',
    placeProducts: (params) => {
      received = params
      return [{ x: 1, y: 2 }, { x: 3, y: 4 }]
    },
  })
  const state = withCanvas([['a', 'C', 0, 0], ['b', 'O2', 200, 100], ['c', 'N2', 50, 50]])
  const bounds = { width: 800, height: 600 }
  const s = reducer(state, { ...bond('a', 'b'), bounds })

  assert.deepEqual(received.productIds, ['CO', 'O'])
  assert.deepEqual(received.others.map((item) => item.id), ['c'])
  assert.deepEqual(received.bounds, bounds)
  assert.deepEqual(
    s.canvas.slice(1).map(({ substanceId, x, y }) => [substanceId, x, y]),
    [['CO', 1, 2], ['O', 3, 4]],
  )
})

test('ponovno odkritje ni novo odkritje', () => {
  const { reducer, state: s0 } = setup()
  const s = run(reducer, s0, [
    add('H'), add('H'), bond('id1', 'id2'),
    add('H'), add('H'), bond('id4', 'id5'),
  ])
  assert.equal(s.discoveries.length, 1)
  assert.equal(s.inventory.filter((id) => id === 'H2').length, 1)
  assert.equal(s.lastResult.type, 'known')
})

test('napačna kombinacija pusti platno in vrne razlago', () => {
  const { reducer } = setup()
  // Na je zdaj na začetku zaklenjen, zato elemente postavimo neposredno na platno (withCanvas).
  const s0 = withCanvas([['id1', 'H'], ['id2', 'Na']])
  const s = reducer(s0, bond('id1', 'id2'))
  assert.equal(s.canvas, s0.canvas)
  assert.deepEqual(s.lastResult, {
    type: 'no-recipe',
    sourceId: 'id1',
    targetId: 'id2',
    reactants: ['H', 'Na'],
    reason: 'Ti delci ne tvorijo stabilne snovi.',
  })
})

test('N₂ + H₂ brez katalizatorja in pri sobni temperaturi čaka na pogoje (Haber-Bosch)', () => {
  const { reducer } = labSetup()
  const s = reducer(withCanvas([['a', 'N2'], ['b', 'H2']]), bond('a', 'b'))
  assert.equal(s.lastResult.type, 'conditions-unmet')
  assert.match(s.lastResult.reason, /Haber-Bosch/)
  assert.deepEqual(s.pending, [{ sourceId: 'a', targetId: 'b' }])
})

test('nevtralizacija postavi obe snovi na platno', () => {
  const { reducer } = setup()
  const s = reducer(withCanvas([['a', 'NaOH'], ['b', 'HCl', 200, 100]], ['NaOH', 'HCl']), bond('a', 'b', 3))
  assert.deepEqual(s.canvas.map((i) => i.substanceId), ['NaCl', 'H2O'])
  assert.deepEqual(s.lastResult.newDiscoveries, ['NaCl', 'H2O'])
})

test('Na + H₂O da NaOH in ostanek H, ki ni odkritje', () => {
  const { reducer } = setup()
  const s = reducer(withCanvas([['a', 'Na'], ['b', 'H2O']], ['H2O']), bond('a', 'b', 3))
  assert.deepEqual(s.canvas.map((i) => i.substanceId), ['NaOH', 'H'])
  assert.deepEqual(s.lastResult.newDiscoveries, ['NaOH'])
  assert.deepEqual(s.discoveries.map((d) => d.id), ['H2O', 'NaOH'])
})

test('SO₃ gre v inventar, a ne šteje v napredek', () => {
  const { reducer } = setup()
  const s = reducer(withCanvas([['a', 'SO2'], ['b', 'O']], ['SO2']), bond('a', 'b'))
  assert.ok(s.inventory.includes('SO3'))
  assert.equal(progressOf(s.discoveries, countsInProgress), 1)
})

test('odklepanje atoma in ponastavitev', () => {
  const { reducer, state: s0 } = setup()
  const s = reducer(s0, { type: ActionTypes.UNLOCK_ATOM, symbol: 'Mg' })
  assert.ok(s.inventory.includes('Mg'))
  assert.equal(reducer(s, { type: ActionTypes.UNLOCK_ATOM, symbol: 'Mg' }), s)
  assert.deepEqual(reducer(s, { type: ActionTypes.RESET }), createInitialState(atoms))
})

const setTemperature = (temperature) => ({ type: ActionTypes.SET_TEMPERATURE, temperature, at: 9 })
const ids = (state) => state.canvas.map((i) => i.substanceId)

test('prikaz: etanol + H₂SO₄ – pri 140 °C dietil eter (2 koraka), pri 170 °C eten', () => {
  const { reducer } = labSetup()
  // Room temperature: nothing happens, the pair waits.
  let s = reducer(withCanvas([['e1', 'C2H5OH'], ['k', 'H2SO4'], ['e2', 'C2H5OH', 300, 0]]), bond('e1', 'k'))
  assert.equal(s.lastResult.type, 'conditions-unmet')
  // Heating to 140 °C fires the waiting pair: ethyl hydrogen sulfate.
  s = reducer(s, setTemperature(140))
  assert.equal(s.lastResult.type, 'lab-reaction')
  assert.deepEqual(ids(s).sort(), ['C2H5OH', 'C2H5OSO3H', 'H2O'].sort())
  // The second ethanol gives diethyl ether and gives H2SO4 back.
  const intermediate = s.canvas.find((i) => i.substanceId === 'C2H5OSO3H').id
  s = reducer(s, bond('e2', intermediate, 10))
  assert.ok(ids(s).includes('C2H5OC2H5') && ids(s).includes('H2SO4'))
  assert.ok(s.discoveries.some((d) => d.id === 'C2H5OC2H5'))
  // Same substances at 170 °C: ethene.
  const hot = reducer({ ...withCanvas([['e', 'C2H5OH'], ['k', 'H2SO4']]), lab: { temperature: 170, light: false } }, bond('e', 'k'))
  assert.deepEqual(ids(hot), ['C2H4', 'H2O', 'H2SO4'])
})

test('katalizator: Fe na platnu omogoči Haber-Boschev postopek in se ne porabi', () => {
  const { reducer } = labSetup()
  let s = { ...withCanvas([['n', 'N2'], ['h', 'H2']]), lab: { temperature: 420, light: false } }
  s.inventory.push('Fe')
  s = reducer(s, bond('n', 'h'))
  assert.equal(s.lastResult.type, 'conditions-unmet')
  // Placing the catalyst starts the waiting reaction; Fe stays on the canvas.
  s = reducer(s, { type: ActionTypes.ADD_TO_CANVAS, substanceId: 'Fe', x: 0, y: 0, at: 5 })
  assert.equal(s.lastResult.type, 'lab-reaction')
  assert.deepEqual(ids(s).sort(), ['Fe', 'NH3'])
  assert.deepEqual(s.pending, [])
})

test('svetloba: H₂ + Cl₂ poteče šele, ko prižgemo svetilko', () => {
  const { reducer } = labSetup()
  let s = reducer(withCanvas([['a', 'H2'], ['b', 'Cl2']]), bond('a', 'b'))
  assert.equal(s.lastResult.type, 'conditions-unmet')
  s = reducer(s, { type: ActionTypes.SET_LIGHT, light: true })
  assert.deepEqual(ids(s), ['HCl', 'HCl'])
})

test('eksotermna reakcija segreje laboratorij in sproži čakajočo reakcijo (nadaljnja reakcija)', () => {
  const { reducer } = labSetup()
  // Ca(OH)2 + NH4Cl needs ≥ 60 °C and waits at room temperature.
  let s = reducer(withCanvas([['c', 'Ca(OH)2'], ['n', 'NH4Cl'], ['o', 'CaO', 300, 0], ['w', 'H2O', 300, 50]]), bond('c', 'n'))
  assert.equal(s.lastResult.type, 'conditions-unmet')
  // Slaking lime: +45 °C → 65 °C, which starts the waiting reaction in the same step.
  s = reducer(s, bond('o', 'w', 7))
  assert.equal(s.lab.temperature, 65)
  assert.equal(s.lastResult.heat, 45)
  assert.equal(s.lastResult.followUps.length, 1)
  assert.deepEqual(s.lastResult.followUps[0].products, ['CaCl2', 'NH3', 'H2O'])
  assert.ok(s.lastResult.newDiscoveries.includes('CaCl2'))
})

test('endotermna reakcija ohladi laboratorij', () => {
  const { reducer } = labSetup()
  const s = reducer(withCanvas([['b', 'Ba(OH)2'], ['n', 'NH4Cl']]), bond('b', 'n'))
  assert.equal(s.lab.temperature, -5)
  assert.equal(s.lastResult.heat, -25)
})

test('odstranitev elementa počisti čakajoči par; ponovni poskus ne podvoji para', () => {
  const { reducer } = labSetup()
  let s = reducer(withCanvas([['a', 'H2'], ['b', 'Cl2']]), bond('a', 'b'))
  s = reducer(s, bond('b', 'a'))
  assert.equal(s.pending.length, 1)
  s = reducer(s, { type: ActionTypes.REMOVE_FROM_CANVAS, id: 'a' })
  assert.deepEqual(s.pending, [])
})

test('reagente s police je mogoče odkleniti, neznanih ID-jev pa ne', () => {
  const { reducer, state } = labSetup()
  assert.ok(reducer(state, { type: ActionTypes.UNLOCK_ATOM, symbol: 'C2H5OH' }).inventory.includes('C2H5OH'))
  assert.equal(reducer(state, { type: ActionTypes.UNLOCK_ATOM, symbol: 'H2O' }), state)
})

test('indikator: preskus pokaže pH, nič se ne porabi; nevtralizacija raztopin', () => {
  const { reducer } = labSetup()
  let s = reducer(withCanvas([['i', 'indikator'], ['k', 'HCl'], ['b', 'NaOH(aq)', 200, 0]]), bond('i', 'k'))
  assert.equal(s.lastResult.type, 'indicator')
  assert.equal(s.lastResult.pH, 1)
  assert.equal(s.canvas.length, 3)
  s = reducer(s, bond('b', 'k', 4))
  assert.deepEqual(ids(s).sort(), ['H2O', 'NaCl(aq)', 'indikator'])
})
