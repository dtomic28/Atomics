// Shared element data for every chemistry module (balancer, stoichiometry, Lewis structures,
// periodic table, IUPAC naming). The curriculum (UN 2025, p. 47) requires the elements from H to Sr
// plus Cs, Ba, Ag, Pt, Au, Hg, Pb, I, Xe, Rn and U, so exactly those carry full data.
//
// Sources: standard atomic weights as published on the RSC periodic table
// (https://www.rsc.org/periodic-table, conventional/abridged IUPAC values), Pauling
// electronegativities from the same table. Rn and U are radioactive: Rn uses the mass number of its
// longest-lived isotope (222), U the IUPAC standard atomic weight. `scripts/verify-elements.mjs`
// cross-checks every value against the PubChem periodic table.

export type ElementCategory =
  | 'alkalijska kovina'
  | 'zemeljskoalkalijska kovina'
  | 'prehodna kovina'
  | 'kovina'
  | 'polkovina'
  | 'nekovina'
  | 'halogen'
  | 'žlahtni plin'
  | 'aktinoid'

/** Rough metal/non-metal split used by naming and bond classification. */
export type MetalClass = 'kovina' | 'polkovina' | 'nekovina'

export interface ElementData {
  readonly z: number
  readonly symbol: string
  /** Slovenian element name, e.g. "železo". */
  readonly name: string
  /** Possessive adjective used in compound names, e.g. "železov" in "železov(III) oksid". */
  readonly adjective: string
  /** Anion name in binary compounds ("klorid", "oksid"); only for elements that form one. */
  readonly anionName?: string
  /** Relative atomic mass Ar (dimensionless; numerically equal to M in g/mol). */
  readonly atomicMass: number
  /** Pauling electronegativity; null for He, Ne, Ar and Rn, which have no established value. */
  readonly electronegativity: number | null
  readonly group: number
  readonly period: number
  readonly category: ElementCategory
  readonly metalClass: MetalClass
  /**
   * Oxidation numbers used for naming ionic compounds. A metal with a single entry has a fixed
   * oxidation number and is named without a Roman numeral (natrijev klorid); metals with more
   * entries get the Stock numeral (železov(III) oksid).
   */
  readonly cationCharges?: readonly number[]
  /** Charge of the monatomic anion (Cl⁻ → -1, O²⁻ → -2). */
  readonly anionCharge?: number
}

// Compact row format keeps the table readable and cheap to parse:
// [z, symbol, name, adjective, Ar, EN, group, period, category, cationCharges?, anion?]
type Row = readonly [
  number,
  string,
  string,
  string,
  number,
  number | null,
  number,
  number,
  ElementCategory,
  (readonly number[] | null)?,
  (readonly [string, number] | null)?,
]

const ROWS: readonly Row[] = [
  [1, 'H', 'vodik', 'vodikov', 1.008, 2.2, 1, 1, 'nekovina', [1], ['hidrid', -1]],
  [2, 'He', 'helij', 'helijev', 4.003, null, 18, 1, 'žlahtni plin'],
  [3, 'Li', 'litij', 'litijev', 6.94, 0.98, 1, 2, 'alkalijska kovina', [1]],
  [4, 'Be', 'berilij', 'berilijev', 9.012, 1.57, 2, 2, 'zemeljskoalkalijska kovina', [2]],
  [5, 'B', 'bor', 'borov', 10.81, 2.04, 13, 2, 'polkovina', null, ['borid', -3]],
  [6, 'C', 'ogljik', 'ogljikov', 12.011, 2.55, 14, 2, 'nekovina', null, ['karbid', -4]],
  [7, 'N', 'dušik', 'dušikov', 14.007, 3.04, 15, 2, 'nekovina', null, ['nitrid', -3]],
  [8, 'O', 'kisik', 'kisikov', 15.999, 3.44, 16, 2, 'nekovina', null, ['oksid', -2]],
  [9, 'F', 'fluor', 'fluorov', 18.998, 3.98, 17, 2, 'halogen', null, ['fluorid', -1]],
  [10, 'Ne', 'neon', 'neonov', 20.18, null, 18, 2, 'žlahtni plin'],
  [11, 'Na', 'natrij', 'natrijev', 22.99, 0.93, 1, 3, 'alkalijska kovina', [1]],
  [12, 'Mg', 'magnezij', 'magnezijev', 24.305, 1.31, 2, 3, 'zemeljskoalkalijska kovina', [2]],
  [13, 'Al', 'aluminij', 'aluminijev', 26.982, 1.61, 13, 3, 'kovina', [3]],
  [14, 'Si', 'silicij', 'silicijev', 28.085, 1.9, 14, 3, 'polkovina', null, ['silicid', -4]],
  [15, 'P', 'fosfor', 'fosforjev', 30.974, 2.19, 15, 3, 'nekovina', null, ['fosfid', -3]],
  [16, 'S', 'žveplo', 'žveplov', 32.06, 2.58, 16, 3, 'nekovina', null, ['sulfid', -2]],
  [17, 'Cl', 'klor', 'klorov', 35.45, 3.16, 17, 3, 'halogen', null, ['klorid', -1]],
  [18, 'Ar', 'argon', 'argonov', 39.95, null, 18, 3, 'žlahtni plin'],
  [19, 'K', 'kalij', 'kalijev', 39.098, 0.82, 1, 4, 'alkalijska kovina', [1]],
  [20, 'Ca', 'kalcij', 'kalcijev', 40.078, 1.0, 2, 4, 'zemeljskoalkalijska kovina', [2]],
  [21, 'Sc', 'skandij', 'skandijev', 44.956, 1.36, 3, 4, 'prehodna kovina', [3]],
  [22, 'Ti', 'titan', 'titanov', 47.867, 1.54, 4, 4, 'prehodna kovina', [2, 3, 4]],
  [23, 'V', 'vanadij', 'vanadijev', 50.942, 1.63, 5, 4, 'prehodna kovina', [2, 3, 4, 5]],
  [24, 'Cr', 'krom', 'kromov', 51.996, 1.66, 6, 4, 'prehodna kovina', [2, 3, 6]],
  [25, 'Mn', 'mangan', 'manganov', 54.938, 1.55, 7, 4, 'prehodna kovina', [2, 3, 4, 7]],
  [26, 'Fe', 'železo', 'železov', 55.845, 1.83, 8, 4, 'prehodna kovina', [2, 3]],
  [27, 'Co', 'kobalt', 'kobaltov', 58.933, 1.88, 9, 4, 'prehodna kovina', [2, 3]],
  [28, 'Ni', 'nikelj', 'nikljev', 58.693, 1.91, 10, 4, 'prehodna kovina', [2, 3]],
  [29, 'Cu', 'baker', 'bakrov', 63.546, 1.9, 11, 4, 'prehodna kovina', [1, 2]],
  [30, 'Zn', 'cink', 'cinkov', 65.38, 1.65, 12, 4, 'prehodna kovina', [2]],
  [31, 'Ga', 'galij', 'galijev', 69.723, 1.81, 13, 4, 'kovina', [3]],
  [32, 'Ge', 'germanij', 'germanijev', 72.63, 2.01, 14, 4, 'polkovina'],
  [33, 'As', 'arzen', 'arzenov', 74.922, 2.18, 15, 4, 'polkovina', null, ['arzenid', -3]],
  [34, 'Se', 'selen', 'selenov', 78.971, 2.55, 16, 4, 'nekovina', null, ['selenid', -2]],
  [35, 'Br', 'brom', 'bromov', 79.904, 2.96, 17, 4, 'halogen', null, ['bromid', -1]],
  [36, 'Kr', 'kripton', 'kriptonov', 83.798, 3.0, 18, 4, 'žlahtni plin'],
  [37, 'Rb', 'rubidij', 'rubidijev', 85.468, 0.82, 1, 5, 'alkalijska kovina', [1]],
  [38, 'Sr', 'stroncij', 'stroncijev', 87.62, 0.95, 2, 5, 'zemeljskoalkalijska kovina', [2]],
  [47, 'Ag', 'srebro', 'srebrov', 107.868, 1.93, 11, 5, 'prehodna kovina', [1]],
  [53, 'I', 'jod', 'jodov', 126.904, 2.66, 17, 5, 'halogen', null, ['jodid', -1]],
  [54, 'Xe', 'ksenon', 'ksenonov', 131.293, 2.6, 18, 5, 'žlahtni plin'],
  [55, 'Cs', 'cezij', 'cezijev', 132.905, 0.79, 1, 6, 'alkalijska kovina', [1]],
  [56, 'Ba', 'barij', 'barijev', 137.327, 0.89, 2, 6, 'zemeljskoalkalijska kovina', [2]],
  [78, 'Pt', 'platina', 'platinov', 195.084, 2.28, 10, 6, 'prehodna kovina', [2, 4]],
  [79, 'Au', 'zlato', 'zlatov', 196.967, 2.54, 11, 6, 'prehodna kovina', [1, 3]],
  [80, 'Hg', 'živo srebro', 'živosrebrov', 200.592, 2.0, 12, 6, 'prehodna kovina', [1, 2]],
  [82, 'Pb', 'svinec', 'svinčev', 207.2, 2.33, 14, 6, 'kovina', [2, 4]],
  [86, 'Rn', 'radon', 'radonov', 222, null, 18, 6, 'žlahtni plin'],
  [92, 'U', 'uran', 'uranov', 238.029, 1.38, 3, 7, 'aktinoid', [3, 4, 5, 6]],
]

const metalClassOf = (category: ElementCategory): MetalClass => {
  if (category === 'polkovina') return 'polkovina'
  if (category === 'nekovina' || category === 'halogen' || category === 'žlahtni plin') return 'nekovina'
  return 'kovina'
}

export const ELEMENTS: readonly ElementData[] = ROWS.map(
  ([z, symbol, name, adjective, atomicMass, electronegativity, group, period, category, charges, anion]) => ({
    z,
    symbol,
    name,
    adjective,
    atomicMass,
    electronegativity,
    group,
    period,
    category,
    metalClass: metalClassOf(category),
    ...(charges ? { cationCharges: charges } : {}),
    ...(anion ? { anionName: anion[0], anionCharge: anion[1] } : {}),
  }),
)

const BY_SYMBOL: ReadonlyMap<string, ElementData> = new Map(ELEMENTS.map((e) => [e.symbol, e]))

export const getElement = (symbol: string): ElementData | undefined => BY_SYMBOL.get(symbol)

/** Like getElement, but throws: for code paths where an unknown symbol is a programming error. */
export function requireElement(symbol: string): ElementData {
  const element = BY_SYMBOL.get(symbol)
  if (!element) throw new Error(`Neznan element ali element brez podatkov: ${symbol}`)
  return element
}

/**
 * Valence (outer-shell) electrons for main-group elements: groups 1–2 have as many as the group
 * number, groups 13–18 have group − 10 (He is the exception with 2). Transition metals and
 * actinoids return null, because "valence electrons" is not a single number for them at this level.
 */
export function valenceElectrons(element: ElementData): number | null {
  if (element.symbol === 'He') return 2
  if (element.group <= 2) return element.group
  if (element.group >= 13) return element.group - 10
  return null
}

// Every symbol of the periodic table, so the periodic-table bar can draw the full grid even for
// elements that carry no data. Index = Z − 1.
export const ALL_SYMBOLS: readonly string[] = (
  'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr ' +
  'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb ' +
  'Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf ' +
  'Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'
).split(' ')
