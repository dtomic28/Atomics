import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analyzeMolecule } from '../chem/structure/analysis.ts'
import { fromSandboxStructure } from '../chem/structure/molGraph.ts'
import { quizFor } from './quiz.ts'

const load = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const structures = load('../data/structures.json')
const molecules = load('../data/molecules.json')

test('kviz: za vsako snov z zgradbo nastane veljavno vprašanje z enim pravilnim odgovorom', () => {
  let count = 0
  for (const substance of molecules.substances) {
    if (!structures[substance.id]) continue
    for (let seed = 0; seed < 6; seed++) {
      const q = quizFor(substance, analyzeMolecule(fromSandboxStructure(structures[substance.id])), seed)
      if (substance.kind === 'fragment' || substance.kind === 'solution') {
        assert.equal(q, null)
        continue
      }
      assert.ok(q, substance.id)
      assert.ok(q.options.length >= 2 && q.answer >= 0 && q.answer < q.options.length, substance.id)
      assert.equal(new Set(q.options).size, q.options.length, `${substance.id}: podvojene možnosti`)
      count++
    }
  }
  assert.ok(count > 100)
})

test('kviz: pravilni odgovori se ujemajo z izračunano zgradbo', () => {
  const water = analyzeMolecule(fromSandboxStructure(structures.H2O))
  const questions = [0, 1, 2, 3, 4].map((seed) => quizFor({ id: 'H2O', name: 'voda' }, water, seed)!)
  const answerTo = (fragment: string) => {
    const q = questions.find((x) => x.prompt.includes(fragment))
    return q ? q.options[q.answer] : undefined
  }
  assert.equal(answerTo('oblike'), 'kotna')
  assert.equal(answerTo('polarna'), 'da, polarna')
  assert.equal(answerTo('neveznih'), '2')
  assert.equal(answerTo('molska masa'), '18,02 g/mol')
})
