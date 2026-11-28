import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  deserializeLearning,
  EMPTY_COUNTERS,
  initialLearningState,
  learningReducer,
  serializeLearning,
} from './learningState.ts'
import { isomerKey, missionProgress, MISSIONS, newlyCompleted, type MissionSnapshot } from './missions.ts'

const snapshot = (over: Partial<MissionSnapshot> = {}): MissionSnapshot => ({
  discoveries: [],
  counters: EMPTY_COUNTERS,
  isomersFound: {},
  ...over,
})

test('učno stanje: števci, izomeri, misije in točke', () => {
  let s = learningReducer(initialLearningState, { type: 'INCREMENT', counter: 'balanced' })
  s = learningReducer(s, { type: 'INCREMENT', counter: 'balanced', by: 2 })
  assert.equal(s.counters.balanced, 3)
  s = learningReducer(s, { type: 'ISOMER_FOUND', formula: 'alkan5', code: 'x' })
  assert.equal(learningReducer(s, { type: 'ISOMER_FOUND', formula: 'alkan5', code: 'x' }), s)
  s = learningReducer(s, { type: 'COMPLETE_MISSIONS', missions: [{ id: 'a', points: 10 }] })
  s = learningReducer(s, { type: 'COMPLETE_MISSIONS', missions: [{ id: 'a', points: 10 }, { id: 'b', points: 5 }] })
  assert.equal(s.points, 15)
  assert.deepEqual(s.completedMissions, ['a', 'b'])
  s = learningReducer(s, { type: 'SET_MODE', mode: 'free' })
  const reset = learningReducer(s, { type: 'RESET' })
  assert.equal(reset.points, 0)
  assert.equal(reset.mode, 'free')
})

test('učno stanje: shranjevanje in obnova z neveljavnimi podatki', () => {
  const s = learningReducer(initialLearningState, { type: 'INCREMENT', counter: 'stoich', by: 4 })
  assert.deepEqual(deserializeLearning(serializeLearning(s)), s)
  assert.deepEqual(deserializeLearning('{bad json'), initialLearningState)
  assert.deepEqual(deserializeLearning(null), initialLearningState)
  const tampered = deserializeLearning(JSON.stringify({ version: 1, mode: 'hack', counters: { balanced: -3, stoich: 2.5, named: 7 }, points: 'x' }))
  assert.equal(tampered.mode, 'challenge')
  assert.deepEqual(tampered.counters, { ...EMPTY_COUNTERS, named: 7 })
  assert.equal(tampered.points, 0)
})

test('misije: napredek in nova dokončanja', () => {
  const pentane = MISSIONS.find((m) => m.id === 'izomeri-pentan')!
  assert.deepEqual(missionProgress(pentane, snapshot()), { current: 0, target: 3, done: false })
  const found = snapshot({ isomersFound: { [isomerKey('alkan', 5)]: ['a', 'b', 'c'] } })
  assert.equal(missionProgress(pentane, found).done, true)
  assert.ok(newlyCompleted(found, []).some((m) => m.id === 'izomeri-pentan'))
  assert.ok(!newlyCompleted(found, ['izomeri-pentan']).some((m) => m.id === 'izomeri-pentan'))
  const balancing = MISSIONS.find((m) => m.id === 'enacbe-5')!
  assert.deepEqual(missionProgress(balancing, snapshot({ counters: { ...EMPTY_COUNTERS, balanced: 9 } })), { current: 5, target: 5, done: true })
  assert.equal(new Set(MISSIONS.map((m) => m.id)).size, MISSIONS.length)
})

test('misije v laboratoriju se nanašajo na obstoječe snovi', () => {
  const molecules = JSON.parse(readFileSync(new URL('../data/molecules.json', import.meta.url), 'utf8'))
  const ids = new Set(molecules.substances.map((s: { id: string }) => s.id))
  for (const mission of MISSIONS) {
    if (mission.goal.kind === 'discover') for (const id of mission.goal.ids) assert.ok(ids.has(id), `${mission.id}: ${id}`)
  }
})
