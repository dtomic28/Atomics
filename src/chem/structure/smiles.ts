import { getElement } from '../elements.ts'
import type { BondOrder, MolAtom, MolBond, MolGraph } from './molGraph.ts'

// Parser for the subset of SMILES needed to describe the curriculum molecules compactly:
//   atoms of the organic subset (B C N O P S F Cl Br I) with implicit hydrogens,
//   bracket atoms with explicit H count and charge ([NH4+], [Be], [Xe], [O-]),
//   bonds "-", "=", "#", branches "( )", ring closures with digits (P4: "P12P3P1P23"),
//   and "." to separate ions of an ionic compound ("[Na+].[Cl-]").
// Hydrogens are added as explicit atoms, because Lewis structures and VSEPR need them.

// Normal valences of the organic subset; implicit H fill up to the smallest valence that is not
// below the current bond-order sum (so SO2 "O=S=O" gets S with valence 4 and no H).
const NORMAL_VALENCES: Readonly<Record<string, readonly number[]>> = {
  B: [3],
  C: [4],
  N: [3, 5],
  O: [2],
  P: [3, 5],
  S: [2, 4, 6],
  F: [1],
  Cl: [1],
  Br: [1],
  I: [1],
}

interface PendingAtom {
  symbol: string
  charge: number
  /** Explicit H count from a bracket atom; null means "implicit, fill to normal valence". */
  hydrogens: number | null
}

export class SmilesError extends Error {
  override name = 'SmilesError'
}

export function parseSmiles(smiles: string): MolGraph {
  const atoms: PendingAtom[] = []
  const bonds: { a: number; b: number; order: BondOrder }[] = []
  const branchStack: number[] = []
  const rings = new Map<number, { atom: number; order: BondOrder | null }>()
  let previous: number | null = null
  let pendingOrder: BondOrder | null = null
  let i = 0

  const addAtom = (atom: PendingAtom) => {
    const index = atoms.length
    atoms.push(atom)
    if (previous !== null) bonds.push({ a: previous, b: index, order: pendingOrder ?? 1 })
    previous = index
    pendingOrder = null
  }

  while (i < smiles.length) {
    const ch = smiles[i]!
    if (ch === '(') {
      if (previous === null) throw new SmilesError(`Veja brez atoma v »${smiles}«.`)
      branchStack.push(previous)
      i++
    } else if (ch === ')') {
      const top = branchStack.pop()
      if (top === undefined) throw new SmilesError(`Odvečen zaklepaj v »${smiles}«.`)
      previous = top
      i++
    } else if (ch === '-' || ch === '=' || ch === '#') {
      pendingOrder = ch === '-' ? 1 : ch === '=' ? 2 : 3
      i++
    } else if (ch === '.') {
      previous = null
      pendingOrder = null
      i++
    } else if (/\d/.test(ch)) {
      if (previous === null) throw new SmilesError(`Številka obroča brez atoma v »${smiles}«.`)
      const digit = Number(ch)
      const open = rings.get(digit)
      if (open) {
        bonds.push({ a: open.atom, b: previous, order: pendingOrder ?? open.order ?? 1 })
        rings.delete(digit)
      } else rings.set(digit, { atom: previous, order: pendingOrder })
      pendingOrder = null
      i++
    } else if (ch === '[') {
      const close = smiles.indexOf(']', i)
      if (close < 0) throw new SmilesError(`Manjka ] v »${smiles}«.`)
      addAtom(parseBracket(smiles.slice(i + 1, close)))
      i = close + 1
    } else {
      // Two-letter symbols of the organic subset first (Cl, Br).
      const two = smiles.slice(i, i + 2)
      const symbol = two === 'Cl' || two === 'Br' ? two : ch
      if (!NORMAL_VALENCES[symbol]) throw new SmilesError(`Neznan atom »${symbol}« v »${smiles}«.`)
      addAtom({ symbol, charge: 0, hydrogens: null })
      i += symbol.length
    }
  }
  if (branchStack.length) throw new SmilesError(`Manjka zaklepaj v »${smiles}«.`)
  if (rings.size) throw new SmilesError(`Nezaprt obroč v »${smiles}«.`)

  return expandHydrogens(atoms, bonds)
}

// "[NH4+]" → N, 4 H, +1; "[Fe+3]" and "[Fe+++]" → +3; "[O-2]" → -2.
function parseBracket(content: string): PendingAtom {
  const match = /^([A-Z][a-z]?)(H(\d*))?([+-]+|[+-]\d+)?$/.exec(content)
  if (!match || !getElement(match[1]!)) throw new SmilesError(`Neveljaven atom v oklepaju: [${content}]`)
  const chargeText = match[4] ?? ''
  let charge = 0
  if (chargeText) {
    const sign = chargeText[0] === '+' ? 1 : -1
    charge = /\d/.test(chargeText) ? sign * Number(chargeText.slice(1)) : sign * chargeText.length
  }
  return { symbol: match[1]!, charge, hydrogens: match[2] ? Number(match[3] || 1) : 0 }
}

function expandHydrogens(pending: PendingAtom[], bonds: { a: number; b: number; order: BondOrder }[]): MolGraph {
  const atoms: MolAtom[] = pending.map((p) => (p.charge ? { symbol: p.symbol, charge: p.charge } : { symbol: p.symbol }))
  const allBonds: MolBond[] = [...bonds]
  pending.forEach((p, index) => {
    const used = bonds.reduce((sum, b) => sum + (b.a === index || b.b === index ? b.order : 0), 0)
    let hydrogens = p.hydrogens
    if (hydrogens === null) {
      const valence = NORMAL_VALENCES[p.symbol]!.find((v) => v >= used)
      hydrogens = valence === undefined ? 0 : valence - used
    }
    for (let h = 0; h < hydrogens; h++) {
      allBonds.push({ a: index, b: atoms.length, order: 1 })
      atoms.push({ symbol: 'H' })
    }
  })
  return { atoms, bonds: allBonds }
}
