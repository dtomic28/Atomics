import type { MolGraph } from '../structure/molGraph.ts'
import { neighbours } from '../structure/molGraph.ts'
import { hydrogenCount } from './skeleton.ts'

// IUPAC names (Slovenian) of acyclic hydrocarbons and their simple derivatives:
// alkanes, alkenes, alkynes, alkyl and halogen substituents, alkoxy groups and alcohols (-ol).
//
// Rules follow the Slovenian secondary-school convention (UN 2025, p. 114–116; textbooks based on
// the 1979/1993 IUPAC recommendations): the main chain is chosen by
//   1. most carbons bearing the principal group (–OH),
//   2. most multiple bonds,  3. longest chain,  4. most double bonds,  5. most substituents;
// it is numbered to give the lowest locants to
//   6. –OH,  7. multiple bonds (then double bonds),  8. all prefixes,  9. the prefix cited first.
// Prefixes are cited alphabetically (izopropil under "i"), multiplying prefixes di/tri are ignored
// for alphabetisation, except inside a complex substituent in parentheses.

export const STEMS = ['met', 'et', 'prop', 'but', 'pent', 'heks', 'hept', 'okt', 'non', 'dek', 'undek', 'dodek'] as const
const MULTIPLIERS = ['', '', 'di', 'tri', 'tetra', 'penta', 'heksa', 'hepta', 'okta'] as const
const COMPLEX_MULTIPLIERS = ['', '', 'bis', 'tris', 'tetrakis'] as const
const HALO: Readonly<Record<string, string>> = { F: 'fluoro', Cl: 'kloro', Br: 'bromo', I: 'jodo' }

export interface OrganicName {
  /** Preferred name, e.g. "2-metilbut-1-en". */
  readonly name: string
  /** Other spellings accepted when checking a learner's answer (full locants, older style …). */
  readonly alternatives: readonly string[]
  /** Common (trivial) names, accepted as "correct molecule, but not the IUPAC name". */
  readonly trivial: readonly string[]
  /** Main-chain carbons in numbering order (index in the graph), for highlighting. */
  readonly mainChain: readonly number[]
}

interface Prefix {
  readonly name: string
  readonly locant: number
  /** Complex substituents are written in parentheses and alphabetised by their full name. */
  readonly complex: boolean
  /** Alternative spellings of this substituent (izopropil ↔ propan-2-il ↔ (1-metiletil)). */
  readonly alternatives: readonly string[]
}

const isCarbon = (g: MolGraph, i: number) => g.atoms[i]!.symbol === 'C'
const isHydroxyl = (g: MolGraph, i: number) =>
  g.atoms[i]!.symbol === 'O' && neighbours(g, i).length === 1 && hydrogenCount(g, i) === 1

/** Path between two carbons through carbon–carbon bonds only (null if not connected that way). */
function carbonPath(g: MolGraph, from: number, to: number): number[] | null {
  const parent = new Map<number, number>([[from, -1]])
  const queue = [from]
  while (queue.length) {
    const x = queue.shift()!
    if (x === to) break
    for (const n of neighbours(g, x)) {
      if (isCarbon(g, n.index) && !parent.has(n.index)) {
        parent.set(n.index, x)
        queue.push(n.index)
      }
    }
  }
  if (!parent.has(to)) return null
  const path: number[] = []
  for (let x = to; x !== -1; x = parent.get(x)!) path.push(x)
  return path.reverse()
}

const bondOrderBetween = (g: MolGraph, a: number, b: number) => neighbours(g, a).find((n) => n.index === b)?.order ?? 0

// ---------------------------------------------------------------- substituents

/** Carbons of the branch that starts at `start` and does not go back through `from`. */
function branchCarbons(g: MolGraph, start: number, from: number): number[] {
  const seen = new Set([from, start])
  const stack = [start]
  const result = [start]
  while (stack.length) {
    const x = stack.pop()!
    for (const n of neighbours(g, x)) {
      if (!seen.has(n.index) && isCarbon(g, n.index)) {
        seen.add(n.index)
        stack.push(n.index)
        result.push(n.index)
      }
    }
  }
  return result
}

/**
 * Name of an alkyl group attached at `start` (coming from `from`). The substituent's own chain is
 * the longest chain starting at the attachment carbon, numbered from it (1-…). Returns null for
 * unsaturated or functionalised branches, which this level does not name.
 */
function alkylName(g: MolGraph, start: number, from: number): { name: string; complex: boolean; alternatives: string[] } | null {
  const carbons = branchCarbons(g, start, from)
  // Unsaturation or heteroatoms inside the branch are out of scope.
  for (const c of carbons) {
    for (const n of neighbours(g, c)) {
      if (n.index === from) continue
      if (n.order > 1 || !isCarbon(g, n.index)) return null
    }
  }
  // Common names of the curriculum groups and their systematic equivalents.
  const shape = alkylShape(g, start, from)
  const known = KNOWN_ALKYLS[shape]
  if (known) return { ...known, alternatives: [...known.alternatives] }

  // Longest chain from the attachment point.
  let best: number[] = [start]
  for (const end of carbons) {
    const path = carbonPath(g, start, end)
    if (path && path.length > best.length) best = path
  }
  const onChain = new Set(best)
  const prefixes: Prefix[] = []
  best.forEach((c, k) => {
    for (const n of neighbours(g, c)) {
      if (n.index === from || onChain.has(n.index)) continue
      const sub = alkylName(g, n.index, c)
      if (!sub) return
      prefixes.push({ name: sub.name, locant: k + 1, complex: sub.complex, alternatives: sub.alternatives })
    }
  })
  const stem = STEMS[best.length - 1]
  if (!stem) return null
  if (prefixes.length === 0) return { name: `${stem}il`, complex: false, alternatives: [] }
  return { name: `(${assemblePrefixes(prefixes)}${stem}il)`, complex: true, alternatives: [] }
}

// Canonical description of a small alkyl branch: e.g. "C(C)(C)" for isopropyl seen from the
// attachment carbon (children sorted). Used only to recognise the named groups below.
function alkylShape(g: MolGraph, atom: number, from: number): string {
  const children = neighbours(g, atom)
    .filter((n) => n.index !== from && isCarbon(g, n.index))
    .map((n) => alkylShape(g, n.index, atom))
    .sort()
  return `C${children.length ? `(${children.join(')(')})` : ''}`
}

const KNOWN_ALKYLS: Readonly<Record<string, { name: string; complex: boolean; alternatives: readonly string[] }>> = {
  'C(C)(C)': { name: 'izopropil', complex: false, alternatives: ['propan-2-il', '(1-metiletil)', '1-metiletil'] },
  'C(C)(C)(C)': { name: 'terc-butil', complex: false, alternatives: ['(1,1-dimetiletil)', '2-metilpropan-2-il', 'tert-butil'] },
  'C(C(C)(C))': { name: 'izobutil', complex: false, alternatives: ['(2-metilpropil)', '2-metilpropil'] },
  'C(C(C))(C)': { name: 'sec-butil', complex: false, alternatives: ['(1-metilpropil)', 'butan-2-il'] },
}

/** Sort key for alphabetical citation: multiplying prefixes are ignored, the parenthesis too. */
const alphaKey = (p: { name: string; complex: boolean }) => p.name.replace(/^\(/, '')

function assemblePrefixes(prefixes: readonly Prefix[], omitLocants = false): string {
  const groups = new Map<string, Prefix[]>()
  for (const p of prefixes) groups.set(p.name, [...(groups.get(p.name) ?? []), p])
  const sorted = [...groups.values()].sort((a, b) => alphaKey(a[0]!).localeCompare(alphaKey(b[0]!), 'sl'))
  return sorted
    .map((group) => {
      const locants = group.map((p) => p.locant).sort((a, b) => a - b)
      const count = group.length
      const multiplier = group[0]!.complex ? COMPLEX_MULTIPLIERS[count] : MULTIPLIERS[count]
      return `${omitLocants ? '' : `${locants.join(',')}-`}${multiplier ?? ''}${group[0]!.name}`
    })
    .join('-')
}

// ---------------------------------------------------------------- main chain

interface Candidate {
  readonly chain: number[]
  readonly key: readonly (number | readonly number[])[]
  readonly prefixes: Prefix[]
  readonly hydroxyLocants: number[]
  readonly doubleLocants: number[]
  readonly tripleLocants: number[]
}

function describeChain(g: MolGraph, chain: number[]): Candidate | null {
  const onChain = new Set(chain)
  const position = new Map(chain.map((c, k) => [c, k + 1]))
  const prefixes: Prefix[] = []
  const hydroxyLocants: number[] = []
  for (const c of chain) {
    for (const n of neighbours(g, c)) {
      if (onChain.has(n.index)) continue
      const locant = position.get(c)!
      const symbol = g.atoms[n.index]!.symbol
      if (isHydroxyl(g, n.index)) hydroxyLocants.push(locant)
      else if (HALO[symbol]) prefixes.push({ name: HALO[symbol]!, locant, complex: false, alternatives: [] })
      else if (symbol === 'O') {
        // Ether oxygen: the other side is an alkoxy group (metoksi, etoksi …).
        const other = neighbours(g, n.index).find((m) => m.index !== c)
        if (!other || !isCarbon(g, other.index)) return null
        const alkyl = alkylName(g, other.index, n.index)
        if (!alkyl) return null
        const alkoxy = alkyl.name.replace(/il\)?$/, (m) => (m.endsWith(')') ? 'oksi)' : 'oksi'))
        prefixes.push({ name: alkoxy, locant, complex: alkyl.complex, alternatives: [] })
      } else if (symbol === 'C') {
        if (n.order > 1) return null
        const alkyl = alkylName(g, n.index, c)
        if (!alkyl) return null
        prefixes.push({ name: alkyl.name, locant, complex: alkyl.complex, alternatives: alkyl.alternatives })
      } else return null
    }
  }
  const doubleLocants: number[] = []
  const tripleLocants: number[] = []
  for (let k = 0; k < chain.length - 1; k++) {
    const order = bondOrderBetween(g, chain[k]!, chain[k + 1]!)
    if (order === 2) doubleLocants.push(k + 1)
    if (order === 3) tripleLocants.push(k + 1)
  }
  const multiple = [...doubleLocants, ...tripleLocants].sort((a, b) => a - b)
  const alphabetical = [...prefixes]
    .sort((a, b) => alphaKey(a).localeCompare(alphaKey(b), 'sl') || a.locant - b.locant)
    .map((p) => p.locant)
  // Larger is better for the first four entries, so they are negated; locant lists compare ascending.
  const key = [
    -hydroxyLocants.length,
    -multiple.length,
    -chain.length,
    -doubleLocants.length,
    -prefixes.length,
    hydroxyLocants,
    multiple,
    doubleLocants,
    prefixes.map((p) => p.locant).sort((a, b) => a - b),
    alphabetical,
  ]
  return { chain, key, prefixes, hydroxyLocants, doubleLocants, tripleLocants }
}

function compareKeys(a: Candidate['key'], b: Candidate['key']): number {
  for (let i = 0; i < a.length; i++) {
    const x = a[i]!
    const y = b[i]!
    if (typeof x === 'number' && typeof y === 'number') {
      if (x !== y) return x - y
      continue
    }
    const xs = x as readonly number[]
    const ys = y as readonly number[]
    for (let k = 0; k < Math.max(xs.length, ys.length); k++) {
      const d = (xs[k] ?? Infinity) - (ys[k] ?? Infinity)
      if (d !== 0) return d
    }
  }
  return 0
}

// ---------------------------------------------------------------- full name

const TRIVIAL: Readonly<Record<string, readonly string[]>> = {
  eten: ['etilen'],
  etin: ['acetilen'],
  propen: ['propilen'],
  '2-metilpropan': ['izobutan'],
  '2-metilbutan': ['izopentan'],
  '2,2-dimetilpropan': ['neopentan'],
  'propan-2-ol': ['izopropanol', 'izopropilni alkohol'],
  etanol: ['etilni alkohol', 'alkohol'],
  metanol: ['metilni alkohol'],
  'etan-1,2-diol': ['etilenglikol', 'glikol'],
  'propan-1,2,3-triol': ['glicerol', 'glicerin'],
  etoksietan: ['dietil eter', 'eter'],
  triklorometan: ['kloroform'],
}

/**
 * IUPAC name of an acyclic organic molecule given as a heavy-atom skeleton (implicit hydrogens).
 * Returns null for structures outside the supported scope (rings, unsaturated substituents …).
 */
export function nameOrganic(g: MolGraph): OrganicName | null {
  if (g.atoms.length === 0 || g.bonds.length !== g.atoms.length - 1) return null
  const carbons = g.atoms.map((_, i) => i).filter((i) => isCarbon(g, i))
  if (carbons.length === 0) return null

  let best: Candidate | null = null
  for (const s of carbons) {
    for (const t of carbons) {
      const chain = carbonPath(g, s, t)
      if (!chain) continue
      const candidate = describeChain(g, chain)
      if (!candidate) continue
      if (!best || compareKeys(candidate.key, best.key) < 0) best = candidate
    }
  }
  if (!best) return null
  return buildName(best)
}

function buildName(c: Candidate): OrganicName | null {
  const n = c.chain.length
  const stem = STEMS[n - 1]
  if (!stem) return null
  const multipleCount = c.doubleLocants.length + c.tripleLocants.length
  const hasOH = c.hydroxyLocants.length > 0

  // Locant omission (textbook usage): ethene/ethyne, propene/propyne without substituents,
  // methanol/ethanol, and the only substituent of methane/ethane derivatives.
  const omitUnsaturationLocant = n <= 2 || (n === 3 && multipleCount === 1 && !hasOH && c.prefixes.length === 0)
  const omitHydroxyLocant = n <= 2 && c.hydroxyLocants.length === 1 && multipleCount === 0
  const omitPrefixLocants = n === 1 || (n === 2 && c.prefixes.length === 1 && multipleCount === 0 && !hasOH)

  const make = (opts: { fullLocants?: boolean; oldStyle?: boolean; prefixVariant?: number }) => {
    const full = opts.fullLocants ?? false
    const prefixes = c.prefixes.map((p) => {
      if (opts.prefixVariant === undefined || p.alternatives.length === 0) return p
      const alt = p.alternatives[opts.prefixVariant % p.alternatives.length]!
      return { ...p, name: alt, complex: alt.startsWith('(') }
    })
    const prefix = assemblePrefixes(prefixes, omitPrefixLocants && !full)

    // Unsaturation part: "an", "-2-en", "a-1,3-dien", "-1-en-3-in".
    let core: string
    if (multipleCount === 0) core = `${stem}an`
    else {
      const parts: string[] = []
      const ending = (locants: number[], vowel: 'en' | 'in') =>
        `${locants.join(',')}-${MULTIPLIERS[locants.length] ?? ''}${vowel}`
      const vowelA = multipleCount > 1 ? 'a' : ''
      if (opts.oldStyle) {
        // Older Slovenian usage: locant in front of the parent name ("2-buten", "1-butin").
        const all = [...c.doubleLocants, ...c.tripleLocants]
        const word = `${stem}${vowelA}${c.doubleLocants.length ? `${MULTIPLIERS[c.doubleLocants.length]}en` : ''}${c.tripleLocants.length ? `${MULTIPLIERS[c.tripleLocants.length]}in` : ''}`
        core = omitUnsaturationLocant && !full ? word : `${all.join(',')}-${word}`
      } else {
        if (c.doubleLocants.length) parts.push(ending(c.doubleLocants, 'en'))
        if (c.tripleLocants.length) parts.push(ending(c.tripleLocants, 'in'))
        core = omitUnsaturationLocant && !full
          ? `${stem}${vowelA}${c.doubleLocants.length ? 'en' : ''}${c.tripleLocants.length ? 'in' : ''}`
          : `${stem}${vowelA}-${parts.join('-')}`
      }
    }

    let name: string
    if (!hasOH) name = core
    else {
      const count = c.hydroxyLocants.length
      const ol = `${MULTIPLIERS[count] ?? ''}ol`
      if (opts.oldStyle && multipleCount === 0 && count === 1) name = `${c.hydroxyLocants[0]}-${stem}anol`
      else if (omitHydroxyLocant && !full) name = `${core}ol`
      else name = `${core}-${c.hydroxyLocants.join(',')}-${ol}`
    }
    // Prefixes attach directly to the parent; a parent starting with a locant gets a hyphen.
    return prefix ? `${prefix}${/^\d/.test(name) ? '-' : ''}${name}` : name
  }

  const name = make({})
  const alternatives = new Set<string>([
    make({ fullLocants: true }),
    make({ oldStyle: true }),
    make({ oldStyle: true, fullLocants: true }),
  ])
  for (let v = 0; v < 3; v++) {
    alternatives.add(make({ prefixVariant: v }))
    alternatives.add(make({ prefixVariant: v, fullLocants: true }))
  }
  // "2-metilpropen" is common for 2-metilprop-1-en: accept the locant-free form for C3 parents.
  if (n === 3 && multipleCount === 1 && !hasOH) alternatives.add(name.replace(/-1-(en|in)$/, '$1'))
  alternatives.delete(name)
  return { name, alternatives: [...alternatives], trivial: TRIVIAL[name] ?? [], mainChain: c.chain }
}

/** Normalises a typed name for comparison: case, spaces, dash variants, parentheses. */
export function normalizeName(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFC')
    .replace(/[‐-―−]/g, '-')
    .replace(/[\s()]/g, '')
    .replace(/\.$/, '')
}
