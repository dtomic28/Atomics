import type { BondOrder, MolGraph } from '../structure/molGraph.ts'
import { canonicalCode } from './canonical.ts'
import { normalizeName, nameOrganic, STEMS } from './iupac.ts'
import { addAtom, freeValence, setBondOrder } from './skeleton.ts'

// Parses the names this app generates (and common learner variants) back into a skeleton, so the
// checker can tell "a different molecule" from "the right molecule with a rule broken"
// (e.g. 3-metilbutan is really 2-metilbutan numbered from the wrong end).
//
// Supported: straight-chain parents with an/en/in (one or more multiple bonds), -ol / -diol,
// prefixes metil … pentil, izopropil (propan-2-il, 1-metiletil), terc-/sec-/izobutil,
// fluoro, kloro, bromo, jodo, metoksi, etoksi, with or without locants, old-style "2-buten".

const MULT: Readonly<Record<string, number>> = { di: 2, tri: 3, tetra: 4, penta: 5, heksa: 6, bis: 2, tris: 3, tetrakis: 4 }

type Group =
  | { kind: 'alkyl'; length: number }
  | { kind: 'branched'; shape: 'izopropil' | 'terc-butil' | 'sec-butil' | 'izobutil' }
  | { kind: 'halo'; symbol: 'F' | 'Cl' | 'Br' | 'I' }
  | { kind: 'alkoxy'; length: number }

// Longer spellings first so that "izopropil" is not read as "propil".
const SUBSTITUENTS: readonly [string, Group][] = [
  ['propan-2-il', { kind: 'branched', shape: 'izopropil' }],
  ['1-metiletil', { kind: 'branched', shape: 'izopropil' }],
  ['izopropil', { kind: 'branched', shape: 'izopropil' }],
  ['1,1-dimetiletil', { kind: 'branched', shape: 'terc-butil' }],
  ['terc-butil', { kind: 'branched', shape: 'terc-butil' }],
  ['tert-butil', { kind: 'branched', shape: 'terc-butil' }],
  ['1-metilpropil', { kind: 'branched', shape: 'sec-butil' }],
  ['sec-butil', { kind: 'branched', shape: 'sec-butil' }],
  ['2-metilpropil', { kind: 'branched', shape: 'izobutil' }],
  ['izobutil', { kind: 'branched', shape: 'izobutil' }],
  ['metoksi', { kind: 'alkoxy', length: 1 }],
  ['etoksi', { kind: 'alkoxy', length: 2 }],
  ['propoksi', { kind: 'alkoxy', length: 3 }],
  ['fluoro', { kind: 'halo', symbol: 'F' }],
  ['kloro', { kind: 'halo', symbol: 'Cl' }],
  ['bromo', { kind: 'halo', symbol: 'Br' }],
  ['jodo', { kind: 'halo', symbol: 'I' }],
  ...STEMS.slice(0, 6).map((stem, i) => [`${stem}il`, { kind: 'alkyl', length: i + 1 }] as [string, Group]),
]

const escape = (s: string) => s.replace(/[-,]/g, (c) => `\\${c}`)
const SUBST_RE = SUBSTITUENTS.map(([word]) => escape(word)).join('|')
const LOCS = String.raw`\d+(?:,\d+)*`
const MULT_RE = 'di|tri|tetra|penta|heksa|bis|tris|tetrakis'
const STEM_RE = [...STEMS].sort((a, b) => b.length - a.length).join('|')

const PREFIX_GROUP = new RegExp(String.raw`(?:(${LOCS})-)?(${MULT_RE})?(${SUBST_RE})`, 'g')
const FULL = new RegExp(
  String.raw`^((?:(?:${LOCS}-)?(?:${MULT_RE})?(?:${SUBST_RE})-?)*?)` + // prefixes
    String.raw`(?:(${LOCS})-)?` + // old-style locant before the parent ("2-buten", "2-propanol")
    String.raw`(${STEM_RE})(a)?` + // parent stem (+ euphonic a in "buta-1,3-dien")
    String.raw`(?:-(${LOCS})-)?(di|tri)?(an|en|in)` + // unsaturation
    String.raw`(?:-(${LOCS})-(di|tri)?ol|(ol))?$`, // alcohol suffix
)

export interface ParsedName {
  readonly skeleton: MolGraph
}

const listOf = (locs: string | undefined) => (locs ? locs.split(',').map(Number) : [])

function attachGroup(graph: MolGraph, at: number, group: Group): MolGraph | null {
  if (freeValence(graph, at) < 1) return null
  let g = graph
  switch (group.kind) {
    case 'halo':
      return addAtom(g, group.symbol, at)
    case 'alkyl': {
      let previous = at
      for (let k = 0; k < group.length; k++) {
        g = addAtom(g, 'C', previous)
        previous = g.atoms.length - 1
      }
      return g
    }
    case 'alkoxy': {
      g = addAtom(g, 'O', at)
      let previous = g.atoms.length - 1
      for (let k = 0; k < group.length; k++) {
        g = addAtom(g, 'C', previous)
        previous = g.atoms.length - 1
      }
      return g
    }
    case 'branched': {
      // Build the branch from its attachment carbon.
      g = addAtom(g, 'C', at)
      const first = g.atoms.length - 1
      if (group.shape === 'izopropil') return addAtom(addAtom(g, 'C', first), 'C', first)
      if (group.shape === 'terc-butil') return addAtom(addAtom(addAtom(g, 'C', first), 'C', first), 'C', first)
      if (group.shape === 'sec-butil') {
        g = addAtom(g, 'C', first)
        g = addAtom(g, 'C', first)
        return addAtom(g, 'C', g.atoms.length - 1)
      }
      g = addAtom(g, 'C', first)
      const second = g.atoms.length - 1
      return addAtom(addAtom(g, 'C', second), 'C', second)
    }
  }
}

/**
 * Skeleton described by a name, or null if the name cannot be read (unknown words, impossible
 * locants or valences). Missing locants are tolerated where the textbook usage omits them.
 */
export function parseOrganicName(input: string): ParsedName | null {
  const text = normalizeName(input)
  const match = FULL.exec(text)
  if (!match) return null
  const [, prefixText = '', oldLocs, stem, , unsatLocs, unsatMult, unsat, olLocs, olMult, olPlain] = match
  const length = STEMS.indexOf(stem as (typeof STEMS)[number]) + 1
  if (length < 1) return null

  let g: MolGraph = { atoms: [], bonds: [] }
  for (let i = 0; i < length; i++) g = addAtom(g, 'C', i === 0 ? null : i - 1)

  // Unsaturation: new style "-2-en", old style "2-buten", or no locant (eten, propen → position 1).
  if (unsat !== 'an') {
    const count = unsatMult ? MULT[unsatMult]! : 1
    let locants = listOf(unsatLocs ?? (olLocs || olPlain || !oldLocs ? undefined : oldLocs))
    if (locants.length === 0) locants = count === 1 ? [1] : []
    if (locants.length !== count) return null
    const order: BondOrder = unsat === 'en' ? 2 : 3
    for (const l of locants) {
      if (l < 1 || l >= length) return null
      const a = l - 1
      if (freeValence(g, a) < order - 1 || freeValence(g, a + 1) < order - 1) return null
      g = setBondOrder(g, a, a + 1, order)
    }
  }

  // Alcohol: "-2-ol", "-1,2-diol", "anol" (methanol/ethanol) or old style "2-propanol".
  if (olLocs || olPlain) {
    const count = olMult ? MULT[olMult]! : 1
    let locants = listOf(olLocs ?? (unsat === 'an' ? oldLocs : undefined))
    if (locants.length === 0 && length <= 2 && count === 1) locants = [1]
    if (locants.length !== count) return null
    for (const l of locants) {
      if (l < 1 || l > length) return null
      const attached = addAtom(g, 'O', l - 1)
      if (freeValence(g, l - 1) < 1) return null
      g = attached
    }
  }

  // Prefix groups in any order: "3-etil-2-metil", "2,2-dimetil", "kloro" (no locant).
  for (const part of prefixText.matchAll(PREFIX_GROUP)) {
    const [, locs, mult, word] = part
    const group = SUBSTITUENTS.find(([w]) => w === word)?.[1]
    if (!group) return null
    const count = mult ? MULT[mult]! : 1
    let locants = listOf(locs)
    // Omitted locants are only unambiguous on methane/ethane, or for "metilpropan"-style names.
    if (locants.length === 0) locants = Array.from({ length: count }, () => (length <= 2 ? 1 : 2))
    if (locants.length !== count) return null
    for (const l of locants) {
      if (l < 1 || l > length) return null
      const next = attachGroup(g, l - 1, group)
      if (!next) return null
      g = next
    }
  }
  return { skeleton: g }
}

export type NameCheck =
  | { readonly status: 'correct'; readonly message: string }
  | { readonly status: 'variant'; readonly message: string }
  | { readonly status: 'trivial'; readonly message: string }
  | { readonly status: 'misnamed'; readonly message: string; readonly correct: string }
  | { readonly status: 'other-molecule'; readonly message: string; readonly otherName: string | null }
  | { readonly status: 'unreadable'; readonly message: string }

/**
 * Checks a learner's name for a given skeleton and explains the most likely mistake.
 */
export function checkOrganicName(skeleton: MolGraph, input: string): NameCheck {
  const expected = nameOrganic(skeleton)
  if (!expected) return { status: 'unreadable', message: 'Za to molekulo poimenovanje ni podprto.' }
  const typed = normalizeName(input)
  if (!typed) return { status: 'unreadable', message: 'Vpiši ime spojine.' }
  if (typed === normalizeName(expected.name)) return { status: 'correct', message: `Pravilno: ${expected.name}` }
  if (expected.alternatives.some((a) => normalizeName(a) === typed)) {
    return { status: 'variant', message: `Pravilno. Po priporočilih IUPAC zapišemo: ${expected.name}` }
  }
  if (expected.trivial.some((t) => normalizeName(t) === typed)) {
    return { status: 'trivial', message: `To je trivialno (običajno) ime. Ime po IUPAC: ${expected.name}` }
  }

  const parsed = parseOrganicName(input)
  if (!parsed) {
    return {
      status: 'unreadable',
      message: 'Imena ne razumem. Preveri osnovo (met, et, prop, but …), končnico (-an, -en, -in, -ol) in zapis lokantov (2-metil…).',
    }
  }
  if (canonicalCode(parsed.skeleton) === canonicalCode(skeleton)) {
    return { status: 'misnamed', message: diagnose(expected.name, typed), correct: expected.name }
  }
  return {
    status: 'other-molecule',
    message: 'To ime opisuje drugo molekulo. Preštej ogljikove atome v najdaljši verigi in preveri položaje skupin.',
    otherName: nameOrganic(parsed.skeleton)?.name ?? null,
  }
}

// The molecule is right, so the name breaks a naming rule; guess which one from the difference.
function diagnose(correct: string, typed: string): string {
  const parent = (s: string) => s.replace(/^.*?(met|et|prop|but|pent|heks|hept|okt|non|dek)(?=a?-?\d*-?(an|en|in))/, '$1')
  // Substituent words in citation order (multiplying prefixes ignored, as for alphabetisation).
  const substituentWords = new RegExp(SUBSTITUENTS.map(([w]) => escape(w)).join('|'), 'g')
  const words = (s: string) => normalizeName(s).match(substituentWords) ?? []
  if (parent(normalizeName(correct)) !== parent(typed)) {
    return `Glavna veriga ni pravilno izbrana: izberi najdaljšo verigo (z večkratno vezjo oz. skupino –OH). Pravilno: ${correct}`
  }
  if ([...words(correct)].sort().join() === [...words(typed)].sort().join() && words(correct).join() !== words(typed).join()) {
    return `Predpone zapiši po abecednem redu (brez upoštevanja di-, tri-). Pravilno: ${correct}`
  }
  return `Verigo oštevilči z druge strani, da dobijo večkratne vezi oz. skupine najnižje številke. Pravilno: ${correct}`
}
