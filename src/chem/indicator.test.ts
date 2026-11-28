import { test } from 'node:test'
import assert from 'node:assert/strict'
import { approximatePH, readIndicator } from './indicator.ts'

test('univerzalni indikator: barva in vrsta raztopine po pH', () => {
  assert.deepEqual([1, 3, 5, 7, 9, 13].map((pH) => readIndicator(pH).colourName), ['rdeča', 'oranžna', 'rumena', 'zelena', 'modra', 'vijolična'])
  assert.equal(readIndicator(1).kind, 'kisla')
  assert.equal(readIndicator(7).kind, 'nevtralna')
  assert.equal(readIndicator(13).kind, 'bazična')
  assert.equal(approximatePH('HCl'), 1)
  assert.equal(approximatePH('NaOH(aq)'), 13)
  assert.equal(approximatePH('neznano', 'acid'), 2)
  assert.equal(approximatePH('H2'), null)
})
