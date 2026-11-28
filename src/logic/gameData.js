// Podatki igre, pripravljeni za uporabo v aplikaciji.
//   import { combine, explainRejection } from '../logic/gameData.js'
//   combine('H', 'O')            // → { product: { id: 'OH', kind: 'fragment', ... }, products, ... }
//   combine('H2', 'O').products  // → [OH, H] – prvi je glavni produkt, ostali so ostanki
//   explainRejection('N2', 'H2') // → 'Trojna vez v N₂ je zelo močna ...'
import atoms from '../data/atoms.json'
import molecules from '../data/molecules.json'
import featured from '../data/featured.json'
import { createCombiner } from './combine.js'
import { deriveLabMechanics } from '../chem/conditions.ts'

export const {
  combine,
  react,
  explainRejection,
  getSubstance,
  isFragment,
  isCatalyst,
  countsInProgress,
  allSubstances,
  recipes,
} = createCombiner({
  atoms,
  substances: molecules.substances,
  recipes: molecules.recipes,
  rejections: molecules.rejections,
  rejectionDefaults: molecules.rejectionDefaults,
})

export { atoms }
// Števec napredka (x/19): brez fragmentov in dodatnih snovi, kot je SO₃.
export const TOTAL_SUBSTANCES = allSubstances.filter((s) => countsInProgress(s.id)).length

// Ključne snovi (ključi v featured.json) ob odkritju odprejo velik, opisni infoboks.
export const getFeatured = (id) => featured[id] ?? null

// Lab controls (temperature range, lamp, catalysts) derived from the recipes' conditions only.
export const labMechanics = deriveLabMechanics(molecules.recipes)

// Substances available on the lab shelf (ethanol, V2O5 …): starting materials like atoms.
export const reagents = allSubstances.filter((s) => s.reagent)
