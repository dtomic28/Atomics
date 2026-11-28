import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stateAt } from './stateOfMatter.ts'

const molecules = JSON.parse(readFileSync(new URL('../data/molecules.json', import.meta.url), 'utf8'))
const get = (id: string) => molecules.substances.find((s: { id: string }) => s.id === id)

test('agregatno stanje po temperaturi (tališče, vrelišče, sublimacija)', () => {
  assert.equal(stateAt(get('H2O'), -5), 's')
  assert.equal(stateAt(get('H2O'), 20), 'l')
  assert.equal(stateAt(get('H2O'), 120), 'g')
  assert.equal(stateAt(get('CO2'), -100), 's')
  assert.equal(stateAt(get('CO2'), 20), 'g')
  assert.equal(stateAt(get('C2H5OC2H5'), 20), 'l')
  assert.equal(stateAt(get('C2H5OC2H5'), 40), 'g')
  assert.equal(stateAt(get('NaCl'), 400), 's')
  assert.equal(stateAt(get('NaCl(aq)'), 20), 'aq')
  assert.equal(stateAt(get('Ca(OH)2'), 1000), 's')
  assert.equal(stateAt(get('OH'), 20), null)
})

test('podatki o tališčih in vreliščih so smiselni', () => {
  for (const s of molecules.substances) {
    if (s.meltingPoint === undefined) continue
    assert.ok(s.boilingPoint === undefined || s.boilingPoint >= s.meltingPoint, s.id)
    assert.ok(s.meltingPoint > -273.15, s.id)
  }
  // Every stable non-solution substance of the original game has data.
  for (const s of molecules.substances.filter((x: { kind: string; level: number }) => x.kind !== 'fragment' && x.level <= 3)) {
    assert.ok(s.meltingPoint !== undefined, s.id)
  }
})
