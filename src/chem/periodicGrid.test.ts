import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ALL_SYMBOLS, ELEMENTS } from './elements.ts'
import { gridPosition } from './periodicGrid.ts'

test('položaj v periodnem sistemu ustreza skupini in periodi', () => {
  for (const e of ELEMENTS) {
    if (e.category === 'aktinoid') continue
    assert.deepEqual(gridPosition(e.z), { row: e.period, col: e.group }, e.symbol)
  }
  assert.deepEqual(gridPosition(57), { row: 9, col: 4 })
  assert.deepEqual(gridPosition(92), { row: 10, col: 7 })
  assert.deepEqual(gridPosition(72), { row: 6, col: 4 })
  assert.deepEqual(gridPosition(118), { row: 7, col: 18 })
  // No two elements share a cell.
  const cells = new Set(ALL_SYMBOLS.map((_, i) => JSON.stringify(gridPosition(i + 1))))
  assert.equal(cells.size, 118)
})
