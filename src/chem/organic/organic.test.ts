import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseSmiles } from '../structure/smiles.ts'
import { canonicalCode } from './canonical.ts'
import { isomers } from './enumerate.ts'
import { nameOrganic } from './iupac.ts'
import { carbonType, skeletonCounts, skeletonOf, withHydrogens as withH } from './skeleton.ts'

const sk = (smiles: string) => skeletonOf(parseSmiles(smiles))
const name = (smiles: string) => nameOrganic(sk(smiles))?.name
const names = (family: 'alkan' | 'alken' | 'alkin', n: number) =>
  isomers(family, n).map((g) => nameOrganic(g)?.name).sort()

test('kanonična koda: isti izomer ne glede na zapis, različni izomeri različno', () => {
  assert.equal(canonicalCode(sk('CCCC')), canonicalCode(sk('C(C)CC')))
  assert.equal(canonicalCode(sk('CC(C)C')), canonicalCode(sk('C(C)(C)C')))
  assert.notEqual(canonicalCode(sk('CCCC')), canonicalCode(sk('CC(C)C')))
  assert.notEqual(canonicalCode(sk('C=CCC')), canonicalCode(sk('CC=CC')))
  assert.equal(canonicalCode(sk('C=CCC')), canonicalCode(sk('CCC=C')))
})

test('število strukturnih izomerov (OEIS A000602, alkeni in alkini brez stereoizomerov)', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => isomers('alkan', n).length), [1, 1, 1, 2, 3, 5, 9, 18])
  assert.deepEqual([2, 3, 4, 5, 6].map((n) => isomers('alken', n).length), [1, 1, 3, 5, 13])
  assert.deepEqual([2, 3, 4, 5, 6].map((n) => isomers('alkin', n).length), [1, 1, 2, 3, 7])
  for (const g of isomers('alken', 6)) assert.deepEqual(skeletonCounts(g), { C: 6, H: 12 })
  for (const g of isomers('alkin', 5)) assert.deepEqual(skeletonCounts(g), { C: 5, H: 8 })
})

test('IUPAC: vsi izomeri alkanov C4–C7', () => {
  assert.deepEqual(names('alkan', 4), ['2-metilpropan', 'butan'])
  assert.deepEqual(names('alkan', 5), ['2,2-dimetilpropan', '2-metilbutan', 'pentan'])
  assert.deepEqual(names('alkan', 6), ['2,2-dimetilbutan', '2,3-dimetilbutan', '2-metilpentan', '3-metilpentan', 'heksan'])
  assert.deepEqual(names('alkan', 7), [
    '2,2,3-trimetilbutan',
    '2,2-dimetilpentan',
    '2,3-dimetilpentan',
    '2,4-dimetilpentan',
    '2-metilheksan',
    '3,3-dimetilpentan',
    '3-etilpentan',
    '3-metilheksan',
    'heptan',
  ])
  // All 18 octanes get distinct names.
  assert.equal(new Set(names('alkan', 8)).size, 18)
})

test('IUPAC: alkeni in alkini (glavna veriga vsebuje večkratno vez, najnižji lokant vezi)', () => {
  assert.deepEqual(names('alken', 2), ['eten'])
  assert.deepEqual(names('alken', 3), ['propen'])
  assert.deepEqual(names('alken', 4), ['2-metilprop-1-en', 'but-1-en', 'but-2-en'])
  assert.deepEqual(names('alken', 5), ['2-metilbut-1-en', '2-metilbut-2-en', '3-metilbut-1-en', 'pent-1-en', 'pent-2-en'])
  assert.deepEqual(names('alken', 6), [
    '2,3-dimetilbut-1-en',
    '2,3-dimetilbut-2-en',
    '2-etilbut-1-en',
    '2-metilpent-1-en',
    '2-metilpent-2-en',
    '3,3-dimetilbut-1-en',
    '3-metilpent-1-en',
    '3-metilpent-2-en',
    '4-metilpent-1-en',
    '4-metilpent-2-en',
    'heks-1-en',
    'heks-2-en',
    'heks-3-en',
  ])
  assert.deepEqual(names('alkin', 2), ['etin'])
  assert.deepEqual(names('alkin', 5), ['3-metilbut-1-in', 'pent-1-in', 'pent-2-in'])
  assert.deepEqual(names('alkin', 6), [
    '3,3-dimetilbut-1-in',
    '3-metilpent-1-in',
    '4-metilpent-1-in',
    '4-metilpent-2-in',
    'heks-1-in',
    'heks-2-in',
    'heks-3-in',
  ])
})

test('IUPAC: halogenoalkani, alkoholi, eter, abecedni vrstni red, izopropil', () => {
  assert.equal(name('CCl'), 'klorometan')
  assert.equal(name('ClC(Cl)Cl'), 'triklorometan')
  assert.equal(name('CCCl'), 'kloroetan')
  assert.equal(name('BrCCBr'), '1,2-dibromoetan')
  assert.equal(name('CC(C)(C)Br'), '2-bromo-2-metilpropan')
  assert.equal(name('CC(Cl)C(C)C'), '2-kloro-3-metilbutan')
  assert.equal(name('CO'), 'metanol')
  assert.equal(name('CCO'), 'etanol')
  assert.equal(name('CCCO'), 'propan-1-ol')
  assert.equal(name('CC(O)C'), 'propan-2-ol')
  assert.equal(name('CC(C)(C)O'), '2-metilpropan-2-ol')
  assert.equal(name('OCCO'), 'etan-1,2-diol')
  assert.equal(name('OCC(O)CO'), 'propan-1,2,3-triol')
  assert.equal(name('C=CCO'), 'prop-2-en-1-ol')
  assert.equal(name('CCOCC'), 'etoksietan')
  assert.equal(name('CCC(CC)C(C)C'), '3-etil-2-metilpentan')
  assert.equal(name('CCCC(C(C)C)CCC'), '4-izopropilheptan')
  assert.equal(name('CCCC(C(C)(C)C)CCC'), '4-terc-butilheptan')
  assert.equal(name('C=CC=C'), 'buta-1,3-dien')
})

test('IUPAC: sprejete različice in trivialna imena', () => {
  const butene = nameOrganic(sk('CC=CC'))!
  assert.ok(butene.alternatives.includes('2-buten'))
  const isobutene = nameOrganic(sk('C=C(C)C'))!
  assert.ok(isobutene.alternatives.includes('2-metilpropen'))
  const propanol = nameOrganic(sk('CC(O)C'))!
  assert.ok(propanol.alternatives.includes('2-propanol'))
  assert.deepEqual(propanol.trivial, ['izopropanol', 'izopropilni alkohol'])
  const isopropyl = nameOrganic(sk('CCCC(C(C)C)CCC'))!
  assert.ok(isopropyl.alternatives.includes('4-propan-2-ilheptan') || isopropyl.alternatives.some((a) => a.includes('propan-2-il')))
  assert.deepEqual(nameOrganic(sk('C=C'))!.trivial, ['etilen'])
})

test('vrste ogljikovih atomov: primarni, sekundarni, terciarni, kvartarni', () => {
  const g = sk('CC(C)(C)CC(C)C')
  assert.deepEqual(
    g.atoms.map((_, i) => carbonType(g, i)),
    ['primarni', 'kvartarni', 'primarni', 'primarni', 'sekundarni', 'terciarni', 'primarni', 'primarni'],
  )
})

import { checkOrganicName, parseOrganicName } from './nameParser.ts'
import { addition, elimination, substitution } from './reactions.ts'

test('razčlenjevalnik imen zgradi pravo molekulo (tudi starejši zapisi in imena brez lokantov)', () => {
  const same = (nameText: string, smiles: string) =>
    assert.equal(canonicalCode(parseOrganicName(nameText)!.skeleton), canonicalCode(sk(smiles)), nameText)
  same('2-metilpropan', 'CC(C)C')
  same('metilpropan', 'CC(C)C')
  same('3-etil-2-metilpentan', 'CCC(CC)C(C)C')
  same('but-2-en', 'CC=CC')
  same('2-buten', 'CC=CC')
  same('2-metil-2-buten', 'CC=C(C)C')
  same('propen', 'C=CC')
  same('etin', 'C#C')
  same('propan-2-ol', 'CC(O)C')
  same('2-propanol', 'CC(O)C')
  same('etanol', 'CCO')
  same('etan-1,2-diol', 'OCCO')
  same('1,2-dibromoetan', 'BrCCBr')
  same('4-izopropilheptan', 'CCCC(C(C)C)CCC')
  same('4-(1-metiletil)heptan', 'CCCC(C(C)C)CCC')
  same('etoksietan', 'CCOCC')
  same('buta-1,3-dien', 'C=CC=C')
  assert.equal(parseOrganicName('kremenova kislina'), null)
  assert.equal(parseOrganicName('5-metilbutan'), null)
  assert.equal(parseOrganicName('2,2,2-trimetilpropan'), null)
})

test('preverjanje imen: pravilno, različica, trivialno, napačno oštevilčenje, druga molekula', () => {
  const isopentane = sk('CC(C)CC')
  assert.equal(checkOrganicName(isopentane, '2-metilbutan').status, 'correct')
  assert.equal(checkOrganicName(isopentane, ' 2-Metilbutan ').status, 'correct')
  assert.equal(checkOrganicName(isopentane, 'izopentan').status, 'trivial')
  const wrongEnd = checkOrganicName(isopentane, '3-metilbutan')
  assert.equal(wrongEnd.status, 'misnamed')
  assert.match(wrongEnd.message, /druge strani/)
  assert.equal(checkOrganicName(isopentane, '2-metilpentan').status, 'other-molecule')
  assert.equal(checkOrganicName(sk('CC=CC'), '2-buten').status, 'variant')
  const chain = checkOrganicName(sk('CCC(C)C'), '2-etilpropan')
  assert.equal(chain.status, 'misnamed')
  assert.match(chain.message, /Glavna veriga/)
  const alphabet = checkOrganicName(sk('CCC(CC)C(C)C'), '2-metil-3-etilpentan')
  assert.equal(alphabet.status, 'misnamed')
  assert.match(alphabet.message, /abecednem/)
  assert.equal(checkOrganicName(isopentane, 'xyz').status, 'unreadable')
})

test('adicija: Markovnikovo pravilo, halogeni, vodik', () => {
  const propene = sk('C=CC')
  const hbr = addition(propene, 'HBr')!
  assert.deepEqual(hbr.products.map((p) => [p.name, p.major]), [['2-bromopropan', true], ['1-bromopropan', false]])
  const water = addition(propene, 'H2O')!
  assert.equal(water.products.find((p) => p.major)?.name, 'propan-2-ol')
  assert.deepEqual(addition(sk('C=C'), 'Br2')!.products.map((p) => p.name), ['1,2-dibromoetan'])
  assert.deepEqual(addition(sk('CC=CC'), 'H2')!.products.map((p) => p.name), ['butan'])
  assert.deepEqual(addition(sk('CC=CC'), 'HCl')!.products.map((p) => p.name), ['2-klorobutan'])
  assert.deepEqual(addition(sk('C=C(C)C'), 'HCl')!.products.filter((p) => p.major).map((p) => p.name), ['2-kloro-2-metilpropan'])
  assert.deepEqual(addition(sk('C#C'), 'H2')!.products.map((p) => p.name), ['eten'])
  assert.equal(addition(sk('CC'), 'H2'), null)
})

test('substitucija: vsi monohalogenirani izomeri; eliminacija: Zajcevo pravilo', () => {
  assert.deepEqual(substitution(sk('C'), 'Cl2')!.products.map((p) => p.name), ['klorometan'])
  assert.deepEqual(substitution(sk('CCC'), 'Cl2')!.products.map((p) => p.name).sort(), ['1-kloropropan', '2-kloropropan'])
  assert.equal(substitution(sk('CC(C)CC'), 'Br2')!.products.length, 4)
  const fromBromobutane = elimination(sk('CC(Br)CC'))!
  assert.deepEqual(fromBromobutane.products.find((p) => p.major)?.name, 'but-2-en')
  assert.ok(fromBromobutane.products.some((p) => p.name === 'but-1-en' && !p.major))
  assert.equal(fromBromobutane.byProduct, 'HBr')
  const fromEthanol = elimination(sk('CCO'))!
  assert.deepEqual(fromEthanol.products.map((p) => p.name), ['eten'])
  assert.equal(fromEthanol.byProduct, 'H2O')
  assert.equal(elimination(sk('CC')), null)
})

import { organicLayout } from './layout.ts'

test('učbeniška razporeditev: glavna veriga vodoravno, nobena atoma se ne prekrivata', () => {
  for (const n of [4, 5, 6, 7]) {
    for (const g of isomers('alkan', n)) {
      const full = withH(g)
      const chain = nameOrganic(g)!.mainChain
      const points = organicLayout(full, chain)
      chain.forEach((atom, k) => assert.deepEqual(points[atom], { x: k, y: 0 }))
      for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) {
          const d = Math.hypot(points[i]!.x - points[j]!.x, points[i]!.y - points[j]!.y)
          assert.ok(d > 0.3, `${nameOrganic(g)!.name}: atoma ${i} in ${j} se prekrivata`)
        }
      }
    }
  }
})
