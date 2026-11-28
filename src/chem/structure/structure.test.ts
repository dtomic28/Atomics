import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analyzeMolecule } from './analysis.ts'
import { lewisStructure } from './lewis.ts'
import { libraryGraph, MOLECULE_LIBRARY } from './library.ts'
import { elementCounts, fromSandboxStructure } from './molGraph.ts'
import { bondPolarity } from './polarity.ts'
import { parseSmiles, SmilesError } from './smiles.ts'
import { parseFormula } from '../formula.ts'

const shapeOf = (id: string) => analyzeMolecule(libraryGraph(id)).centres[0]?.shape

test('parseSmiles doda implicitne vodike in razume oklepaje, veje, obroče in ione', () => {
  assert.deepEqual(elementCounts(parseSmiles('CCO')), { C: 2, O: 1, H: 6 })
  assert.deepEqual(elementCounts(parseSmiles('O=S=O')), { O: 2, S: 1 })
  assert.deepEqual(elementCounts(parseSmiles('OS(=O)(=O)O')), { O: 4, S: 1, H: 2 })
  assert.deepEqual(elementCounts(parseSmiles('[NH4+]')), { N: 1, H: 4 })
  assert.equal(parseSmiles('P12P3P1P23').bonds.length, 6)
  assert.equal(parseSmiles('[Na+].[Cl-]').bonds.length, 0)
  assert.throws(() => parseSmiles('C(C'), SmilesError)
  assert.throws(() => parseSmiles('Xy'), SmilesError)
})

test('knjižnica: formula se ujema z grafom in vsaka molekula je analizirana brez napake', () => {
  for (const molecule of MOLECULE_LIBRARY) {
    const graph = libraryGraph(molecule.id)
    const parsed = parseFormula(molecule.formula)
    assert.deepEqual(elementCounts(graph), parsed.counts, molecule.id)
    const analysis = analyzeMolecule(graph)
    assert.equal(analysis.layout.length, graph.atoms.length)
    // Formal charges add up to the total charge of the species.
    const formal = analysis.lewis.atoms.reduce((s, a) => s + a.formalCharge, 0)
    assert.equal(formal, parsed.charge, `${molecule.id}: formalni naboj`)
  }
})

test('VSEPR: oblike molekul iz učnega načrta (str. 48)', () => {
  assert.equal(shapeOf('CO2'), 'linearna')
  assert.equal(shapeOf('BeCl2'), 'linearna')
  assert.equal(shapeOf('H2O'), 'kotna')
  assert.equal(shapeOf('SO2'), 'kotna')
  assert.equal(shapeOf('BF3'), 'trikotna planarna')
  assert.equal(shapeOf('SO3'), 'trikotna planarna')
  assert.equal(shapeOf('NH3'), 'trikotna piramidalna')
  assert.equal(shapeOf('CH4'), 'tetraedrična')
  assert.equal(shapeOf('PF5'), 'trikotna bipiramidalna')
  assert.equal(shapeOf('SF6'), 'oktaedrična')
  assert.equal(shapeOf('SF4'), 'oblika gugalnice')
  assert.equal(shapeOf('ClF3'), 'T-oblika')
  assert.equal(shapeOf('XeF2'), 'linearna')
  assert.equal(shapeOf('XeF4'), 'kvadratna planarna')
  assert.equal(analyzeMolecule(libraryGraph('H2O')).centres[0]?.axe, 'AX₂E₂')
  // Around carbon (UN 2025, p. 109): tetrahedral in ethane, trigonal planar in ethene, linear in ethyne.
  assert.deepEqual(analyzeMolecule(libraryGraph('C2H6')).centres.map((c) => c.idealAngle), [109.5, 109.5])
  assert.deepEqual(analyzeMolecule(libraryGraph('C2H4')).centres.map((c) => c.shape), ['trikotna planarna', 'trikotna planarna'])
  assert.deepEqual(analyzeMolecule(libraryGraph('C2H2')).centres.map((c) => c.shape), ['linearna', 'linearna'])
  // Ethanol: tetrahedral C atoms and bent O (UN 2025, p. 48: arrangement around C and O).
  assert.deepEqual(analyzeMolecule(libraryGraph('C2H5OH')).centres.map((c) => c.shape), ['tetraedrična', 'tetraedrična', 'kotna'])
})

test('Lewis: vezni in nevezni pari, nepopolni in razširjeni oktet', () => {
  const pairs = (id: string) => {
    const lewis = lewisStructure(libraryGraph(id))
    return [lewis.bondingPairs, lewis.lonePairs]
  }
  assert.deepEqual(pairs('H2O'), [2, 2])
  assert.deepEqual(pairs('NH3'), [3, 1])
  assert.deepEqual(pairs('CO2'), [4, 4])
  assert.deepEqual(pairs('N2'), [3, 2])
  assert.deepEqual(pairs('O2'), [2, 4])
  assert.deepEqual(pairs('Cl2'), [1, 6])
  assert.deepEqual(pairs('P4'), [6, 4])
  assert.deepEqual(pairs('BF3'), [3, 9])
  assert.deepEqual(pairs('C2H5OH'), [8, 2])
  assert.equal(lewisStructure(libraryGraph('BeCl2')).atoms[1]!.shellElectrons, 4)
  assert.equal(lewisStructure(libraryGraph('BF3')).atoms[1]!.shellElectrons, 6)
  assert.equal(lewisStructure(libraryGraph('SF6')).atoms[1]!.shellElectrons, 12)
  assert.equal(lewisStructure(libraryGraph('XeF2')).atoms[1]!.lonePairs, 3)
})

test('Lewis: C≡O ima po en nevezni par in formalna naboja −1 (C) / +1 (O)', () => {
  const lewis = lewisStructure(parseSmiles('[C-]#[O+]'))
  assert.deepEqual(lewis.atoms.map((a) => [a.lonePairs, a.formalCharge]), [[1, -1], [1, 1]])
})

test('polarnost vezi po razliki elektronegativnosti', () => {
  assert.equal(bondPolarity('H', 'H').type, 'nepolarna kovalentna')
  assert.equal(bondPolarity('C', 'H').type, 'nepolarna kovalentna')
  assert.equal(bondPolarity('H', 'Cl').type, 'polarna kovalentna')
  assert.equal(bondPolarity('H', 'Cl').negativeEnd, 1)
  assert.equal(bondPolarity('O', 'H').deltaEN, 1.24)
  assert.equal(bondPolarity('Na', 'Cl').type, 'ionska')
  // ΔEN 1,78 > 1,7, but both are non-metals: polar covalent, not ionic.
  assert.equal(bondPolarity('H', 'F').type, 'polarna kovalentna')
  assert.equal(bondPolarity('Mg', 'Cl').type, 'ionska')
  assert.equal(bondPolarity('Be', 'Cl').type, 'polarna kovalentna')
})

test('polarnost molekul: simetrične molekule s polarnimi vezmi so nepolarne', () => {
  const kind = (id: string) => analyzeMolecule(libraryGraph(id)).polarity.kind
  for (const id of ['CO2', 'BF3', 'CH4', 'CCl4', 'SF6', 'PF5', 'BeCl2', 'H2', 'Cl2', 'O2', 'N2', 'C2H4', 'C2H6', 'C2H2', 'XeF4', 'SO3']) {
    assert.equal(kind(id), 'nepolarna', id)
  }
  for (const id of ['H2O', 'NH3', 'HF', 'SO2', 'PCl3', 'CH3Cl', 'C2H5OH', 'CH3OH', 'H2S', 'SF4', 'ClF3']) {
    assert.equal(kind(id), 'polarna', id)
  }
})

test('zgradbe iz peskovnika (structures.json) dajo veljavne Lewisove strukture', () => {
  const structures = JSON.parse(readFileSync(new URL('../../data/structures.json', import.meta.url), 'utf8'))
  const molecules = JSON.parse(readFileSync(new URL('../../data/molecules.json', import.meta.url), 'utf8'))
  for (const [id, structure] of Object.entries(structures) as [string, Parameters<typeof fromSandboxStructure>[0]][]) {
    const graph = fromSandboxStructure(structure)
    const analysis = analyzeMolecule(graph)
    const substance = molecules.substances.find((s: { id: string }) => s.id === id)
    // Fragments are reactive because an atom lacks a full octet (radicals, carbenes).
    if (substance?.kind === 'fragment') {
      const incomplete = analysis.lewis.atoms.some((a, i) => graph.atoms[i]!.symbol !== 'H' && a.shellElectrons < 8)
      assert.ok(incomplete, `${id}: nepopoln oktet`)
      continue
    }
    for (const atom of analysis.lewis.atoms) assert.ok(atom.lonePairs >= 0 && atom.unpaired === 0, `${id}: elektroni`)
    // Data polarity (where given) agrees with the computed one.
    if (substance?.polarity) assert.equal(analysis.polarity.kind === 'polarna' ? 'polar' : 'nonpolar', substance.polarity, id)
    if (substance?.bond === 'ionic') assert.equal(analysis.polarity.kind, 'ionska', id)
  }
})
