import type { BondOrder, MolGraph } from '../structure/molGraph.ts'
import { neighbours } from '../structure/molGraph.ts'
import { canonicalCode } from './canonical.ts'
import { nameOrganic } from './iupac.ts'
import { addAtom, hydrogenCount, removeAtom, setBondOrder } from './skeleton.ts'

// Organic reaction types of the curriculum (UN 2025, p. 109 and p. 115): addition to alkenes and
// alkynes (electrophilic addition, Markovnikov's rule), radical substitution of alkanes, and
// elimination (the reverse of addition, Zaitsev's rule) from haloalkanes and alcohols.

export type AdditionReagent = 'H2' | 'Cl2' | 'Br2' | 'HCl' | 'HBr' | 'H2O'
export type SubstitutionReagent = 'Cl2' | 'Br2'

export interface OrganicProduct {
  readonly skeleton: MolGraph
  readonly name: string | null
  /** Main product by Markovnikov/Zaitsev; false for the minor product of a mixture. */
  readonly major: boolean
}

export interface OrganicReaction {
  readonly type: 'adicija' | 'substitucija' | 'eliminacija'
  readonly products: readonly OrganicProduct[]
  /** Inorganic by-product written in the equation (HCl, HBr, H2O) or null. */
  readonly byProduct: string | null
  /** Reaction conditions above the arrow. */
  readonly conditions: string
  /** Short explanation for the learner (which rule decided the main product). */
  readonly explanation: string
}

export const ADDITION_REAGENTS: readonly { id: AdditionReagent; label: string; conditions: string }[] = [
  { id: 'H2', label: 'vodik (H₂)', conditions: 'katalizator Ni ali Pt' },
  { id: 'Cl2', label: 'klor (Cl₂)', conditions: '' },
  { id: 'Br2', label: 'brom (Br₂)', conditions: 'bromovica se razbarva' },
  { id: 'HCl', label: 'vodikov klorid (HCl)', conditions: '' },
  { id: 'HBr', label: 'vodikov bromid (HBr)', conditions: '' },
  { id: 'H2O', label: 'voda (H₂O)', conditions: 'H⁺ (H₂SO₄) kot katalizator' },
]

const multipleBonds = (g: MolGraph) => g.bonds.filter((b) => b.order > 1)

function unique(products: OrganicProduct[]): OrganicProduct[] {
  const seen = new Map<string, OrganicProduct>()
  for (const p of products) {
    const code = canonicalCode(p.skeleton)
    const existing = seen.get(code)
    // The same product reached two ways is major if either way says so.
    seen.set(code, existing ? { ...existing, major: existing.major || p.major } : p)
  }
  return [...seen.values()]
}

const product = (skeleton: MolGraph, major = true): OrganicProduct => ({ skeleton, name: nameOrganic(skeleton)?.name ?? null, major })

/**
 * Addition of one equivalent of a reagent to the (first) multiple bond.
 * HX and H2O follow Markovnikov's rule: H goes to the carbon that already has more hydrogens,
 * X/OH to the other one. If both carbons have equally many H, both products form (no preference).
 */
export function addition(g: MolGraph, reagent: AdditionReagent): OrganicReaction | null {
  const bond = multipleBonds(g)[0]
  if (!bond) return null
  if (reagent === 'H2O' && bond.order === 3) return null // gives a ketone via the enol – out of scope
  const reduced = setBondOrder(g, bond.a, bond.b, (bond.order - 1) as BondOrder)
  const conditions = ADDITION_REAGENTS.find((r) => r.id === reagent)!.conditions
  const kind = bond.order === 3 ? 'alkin' : 'alken'

  if (reagent === 'H2') {
    return {
      type: 'adicija',
      products: [product(reduced)],
      byProduct: null,
      conditions,
      explanation: `Vodik se adira na ${bond.order === 3 ? 'trojno' : 'dvojno'} vez: iz ${kind}a nastane ${bond.order === 3 ? 'alken' : 'alkan'}.`,
    }
  }
  if (reagent === 'Cl2' || reagent === 'Br2') {
    const x = reagent === 'Cl2' ? 'Cl' : 'Br'
    return {
      type: 'adicija',
      products: [product(addAtom(addAtom(reduced, x, bond.a), x, bond.b))],
      byProduct: null,
      conditions,
      explanation: `Halogen se adira na oba ogljikova atoma ${bond.order === 3 ? 'trojne' : 'dvojne'} vezi (nastane 1,2-dihalogeno spojina).${reagent === 'Br2' ? ' Razbarvanje bromovice je dokaz nenasičenosti.' : ''}`,
    }
  }

  // HCl, HBr, H2O: Markovnikov.
  const group = reagent === 'HCl' ? 'Cl' : reagent === 'HBr' ? 'Br' : 'O'
  const ha = hydrogenCount(g, bond.a)
  const hb = hydrogenCount(g, bond.b)
  const xOnA = addAtom(reduced, group, bond.a)
  const xOnB = addAtom(reduced, group, bond.b)
  let products: OrganicProduct[]
  let explanation: string
  if (ha === hb) {
    products = unique([product(xOnA), product(xOnB)])
    explanation =
      products.length === 1
        ? 'Dvojna vez je simetrična, zato nastane en sam produkt.'
        : 'Ogljikova atoma dvojne vezi imata enako vodikov, zato nastaneta oba produkta v podobnih količinah.'
  } else {
    // H to the carbon with more H → X to the carbon with fewer H.
    const major = ha > hb ? xOnB : xOnA
    const minor = ha > hb ? xOnA : xOnB
    products = unique([product(major, true), product(minor, false)])
    explanation = `Markovnikovo pravilo: vodik se veže na ogljikov atom, ki že ima več vodikov, ${reagent === 'H2O' ? 'skupina –OH' : group} pa na drugega.`
  }
  return { type: 'adicija', products, byProduct: null, conditions, explanation }
}

/**
 * Radical substitution of one hydrogen by a halogen on light (alkanes): every distinct
 * monohalogenated product is listed; at this level no product is preferred.
 */
export function substitution(g: MolGraph, reagent: SubstitutionReagent): OrganicReaction | null {
  if (multipleBonds(g).length > 0 || g.atoms.some((a) => a.symbol !== 'C')) return null
  const x = reagent === 'Cl2' ? 'Cl' : 'Br'
  const products = unique(
    g.atoms.map((_, i) => i).filter((i) => hydrogenCount(g, i) > 0).map((i) => product(addAtom(g, x, i))),
  )
  return {
    type: 'substitucija',
    products,
    byProduct: reagent === 'Cl2' ? 'HCl' : 'HBr',
    conditions: 'svetloba (UV)',
    explanation:
      products.length === 1
        ? 'Vsi vodikovi atomi so enakovredni, zato nastane en monosubstituiran produkt.'
        : `Halogen lahko zamenja vodik na neenakovrednih mestih, zato nastane zmes ${products.length} izomerov.`,
  }
}

/**
 * Elimination of HX (haloalkane, hot KOH in ethanol) or H2O (alcohol, conc. H2SO4, ~170 °C):
 * a double bond forms between the carbon carrying X/OH and a neighbouring carbon with hydrogen.
 * Zaitsev's rule: the main product is the more substituted alkene (fewer H on the double bond).
 */
export function elimination(g: MolGraph): OrganicReaction | null {
  const leaving = g.atoms
    .map((a, i) => ({ symbol: a.symbol, i }))
    .find(({ symbol, i }) => ['Cl', 'Br', 'I', 'O'].includes(symbol) && neighbours(g, i).length === 1 && (symbol !== 'O' || hydrogenCount(g, i) === 1))
  if (!leaving) return null
  const alpha = neighbours(g, leaving.i)[0]!.index
  const betas = neighbours(g, alpha).map((n) => n.index).filter((c) => g.atoms[c]!.symbol === 'C' && hydrogenCount(g, c) > 0)
  if (betas.length === 0) return null

  const without = removeAtom(g, leaving.i)
  const shift = (i: number) => (i > leaving.i ? i - 1 : i)
  const candidates = betas.map((beta) => {
    const alkene = setBondOrder(without, shift(alpha), shift(beta), 2)
    // Hydrogens on the double-bond carbons: fewer = more substituted = Zaitsev product.
    const h = hydrogenCount(alkene, shift(alpha)) + hydrogenCount(alkene, shift(beta))
    return { alkene, h }
  })
  const minH = Math.min(...candidates.map((c) => c.h))
  const products = unique(candidates.map((c) => product(c.alkene, c.h === minH)))
  const alcohol = leaving.symbol === 'O'
  return {
    type: 'eliminacija',
    products,
    byProduct: alcohol ? 'H2O' : `H${leaving.symbol}`,
    conditions: alcohol ? 'konc. H₂SO₄, segrevanje (≈ 170 °C)' : 'KOH v etanolu, segrevanje',
    explanation:
      products.length === 1
        ? `Iz molekule se odcepi ${alcohol ? 'voda' : `H${leaving.symbol}`} in nastane dvojna vez.`
        : 'Zajcevo pravilo: glavni produkt je alken z bolj substituirano dvojno vezjo (manj vodikov na ogljikih dvojne vezi).',
  }
}
