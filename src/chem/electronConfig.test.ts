import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ELEMENTS } from './elements.ts'
import {
  electronConfiguration,
  longConfiguration,
  nobleGasConfiguration,
  orbitalBoxes,
  shellOccupancy,
  unpairedElectrons,
  valenceShell,
} from './electronConfig.ts'

test('elektronska konfiguracija: daljši zapis in zapis z žlahtnim plinom', () => {
  assert.equal(longConfiguration('H'), '1s¹')
  assert.equal(longConfiguration('O'), '1s² 2s² 2p⁴')
  assert.equal(longConfiguration('Na'), '1s² 2s² 2p⁶ 3s¹')
  assert.equal(longConfiguration('K'), '1s² 2s² 2p⁶ 3s² 3p⁶ 4s¹')
  assert.equal(nobleGasConfiguration('Na'), '[Ne] 3s¹')
  assert.equal(nobleGasConfiguration('Cl'), '[Ne] 3s² 3p⁵')
  assert.equal(nobleGasConfiguration('Fe'), '[Ar] 3d⁶ 4s²')
  assert.equal(nobleGasConfiguration('Br'), '[Ar] 3d¹⁰ 4s² 4p⁵')
  assert.equal(nobleGasConfiguration('Sr'), '[Kr] 5s²')
  assert.equal(nobleGasConfiguration('Pb'), '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p²')
})

test('izjeme od pravila izgradnje: Cr, Cu, Ag, Pt, Au, U', () => {
  assert.equal(nobleGasConfiguration('Cr'), '[Ar] 3d⁵ 4s¹')
  assert.equal(nobleGasConfiguration('Cu'), '[Ar] 3d¹⁰ 4s¹')
  assert.equal(nobleGasConfiguration('Ag'), '[Kr] 4d¹⁰ 5s¹')
  assert.equal(nobleGasConfiguration('Pt'), '[Xe] 4f¹⁴ 5d⁹ 6s¹')
  assert.equal(nobleGasConfiguration('Au'), '[Xe] 4f¹⁴ 5d¹⁰ 6s¹')
  assert.equal(nobleGasConfiguration('U'), '[Rn] 5f³ 6d¹ 7s²')
})

test('vsota elektronov je enaka vrstnemu številu za vse elemente', () => {
  for (const element of ELEMENTS) {
    const total = electronConfiguration(element.symbol).reduce((s, x) => s + x.electrons, 0)
    assert.equal(total, element.z, element.symbol)
  }
})

test('lupine, orbitalni diagram (Hundovo pravilo) in samski elektroni', () => {
  assert.deepEqual(shellOccupancy('Cl'), [2, 8, 7])
  assert.deepEqual(shellOccupancy('Ca'), [2, 8, 8, 2])
  assert.deepEqual(orbitalBoxes({ n: 2, type: 'p', electrons: 4 }), [2, 1, 1])
  assert.deepEqual(orbitalBoxes({ n: 2, type: 'p', electrons: 3 }), [1, 1, 1])
  assert.equal(unpairedElectrons('O'), 2)
  assert.equal(unpairedElectrons('N'), 3)
  assert.equal(unpairedElectrons('Ne'), 0)
  assert.equal(unpairedElectrons('Cr'), 6)
  assert.equal(valenceShell('O').count, 6)
  assert.deepEqual(valenceShell('O').subshells.map((s) => `${s.n}${s.type}${s.electrons}`), ['2s2', '2p4'])
  assert.equal(valenceShell('Fe').count, null)
})
