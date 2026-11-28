import { test } from 'node:test'
import assert from 'node:assert/strict'
import { balance } from './balance.ts'
import { EQUATION_EXERCISES } from './equationSets.ts'

test('vse vaje urejanja imajo enolično rešitev s pozitivnimi koeficienti', () => {
  const ids = new Set<string>()
  for (const exercise of EQUATION_EXERCISES) {
    assert.ok(!ids.has(exercise.id), `podvojen id ${exercise.id}`)
    ids.add(exercise.id)
    const result = balance(exercise.equation)
    assert.ok(result.ok, `${exercise.id}: ${result.ok ? '' : result.message}`)
  }
  assert.ok(EQUATION_EXERCISES.filter((e) => e.level === 'napredna').length >= 10)
})

test('napredne vaje: preverjeni koeficienti', () => {
  const expected: Record<string, number[]> = {
    'cu-hno3-konc': [1, 4, 1, 2, 2],
    glukoza: [1, 6, 6, 6],
    termit: [2, 1, 1, 2],
    'amoniak-oksidacija': [4, 5, 4, 6],
    pirit: [4, 11, 2, 8],
    'al-hcl': [2, 6, 2, 3],
    'ionska-dikromat': [1, 6, 14, 2, 3, 7],
  }
  for (const [id, coefficients] of Object.entries(expected)) {
    const result = balance(EQUATION_EXERCISES.find((e) => e.id === id)!.equation)
    assert.ok(result.ok)
    assert.deepEqual(result.coefficients, coefficients, id)
  }
})
