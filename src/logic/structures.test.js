import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { atomDiameter, CHARGE_VALUES } from './atomSize.js'

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const structures = load('../data/structures.json')
const molecules = load('../data/molecules.json')
const atomTypes = new Map(load('../data/atoms.json').map((atom) => [atom.symbol, atom]))

const MIN_GAP = 1

const countSymbols = (symbols) =>
  symbols.reduce((counts, symbol) => ({ ...counts, [symbol]: (counts[symbol] ?? 0) + 1 }), {})

// "Ca(OH)₂" → { Ca: 1, O: 2, H: 2 }; solutions are written as ions: "Mg²⁺(aq) + 2 Cl⁻(aq)".
function parseFormula(formula) {
  const terms = formula.split(' + ')
  if (terms.length > 1) {
    const total = {}
    for (const term of terms) {
      const [, coefficient = '1', rest] = /^(\d+)?\s*(.*)$/.exec(term)
      for (const [symbol, n] of Object.entries(parseFormula(rest))) {
        total[symbol] = (total[symbol] ?? 0) + n * Number(coefficient)
      }
    }
    return total
  }
  const ascii = formula
    .replace(/[₀-₉]/g, (digit) => digit.charCodeAt(0) - 0x2080)
    .replace(/\(([^)]+)\)(\d+)/g, (_, group, count) => group.repeat(Number(count)))
  const counts = {}
  for (const [, symbol, count] of ascii.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
    counts[symbol] = (counts[symbol] ?? 0) + Number(count || 1)
  }
  return counts
}

const radiusOf = (atom) => atomDiameter(atomTypes.get(atom.symbol), atom.charge) / 2

for (const [id, { atoms, bonds }] of Object.entries(structures)) {
  test(`zgradba ${id} ustreza formuli in ima veljavne vezi`, () => {
    const substance = molecules.substances.find((s) => s.id === id)
    assert.ok(substance, `snov ${id} ne obstaja`)
    assert.ok(atoms.every((atom) => atomTypes.has(atom.symbol)))
    assert.deepEqual(countSymbols(atoms.map((atom) => atom.symbol)), parseFormula(substance.formula))

    for (const { from, to, order } of bonds) {
      assert.ok(atoms[from] && atoms[to] && from !== to)
      assert.ok([1, 2, 3].includes(order))
    }

    const freeElectrons = atoms.reduce((sum, atom) => sum + (atom.freeElectrons ?? 0), 0)
    assert.equal(freeElectrons, substance.freeElectrons ?? 0)
  })

  test(`atomi v ${id} se ne prekrivajo`, () => {
    atoms.forEach((a, i) =>
      atoms.slice(i + 1).forEach((b) => {
        const distance = Math.hypot(a.x - b.x, a.y - b.y)
        assert.ok(distance >= radiusOf(a) + radiusOf(b) + MIN_GAP, `${a.symbol} in ${b.symbol}`)
      }),
    )
  })
}

// Substances containing elements that are not sandbox atoms (Ba, V) are drawn as a labelled circle.
// The universal indicator is a mixture of dyes, drawn as a labelled circle.
const drawable = (substance) =>
  substance.kind !== 'indicator' && Object.keys(parseFormula(substance.formula)).every((symbol) => atomTypes.has(symbol))

test('vsaka snov in vmesni delec iz atomov igre ima zgradbo', () => {
  const missing = molecules.substances.filter(drawable).map((s) => s.id).filter((id) => !structures[id])
  assert.deepEqual(missing, [])
  assert.deepEqual(
    molecules.substances.filter((s) => !drawable(s)).map((s) => s.id),
    ['V2O5', 'Ba(OH)2', 'BaCl2', 'indikator'],
  )
})

test('ionske spojine so nevtralne, kovalentne pa brez nabojev', () => {
  for (const substance of molecules.substances.filter(drawable)) {
    const charges = structures[substance.id].atoms.map((atom) => CHARGE_VALUES[atom.charge] ?? 0)
    if (substance.bond === 'ionic') {
      assert.equal(charges.reduce((sum, charge) => sum + charge, 0), 0, substance.id)
    } else {
      assert.ok(charges.every((charge) => charge === 0), substance.id)
    }
  }
})
