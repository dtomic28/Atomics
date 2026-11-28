import type { LewisStructure } from './lewis.ts'
import { neighbours, type MolGraph } from './molGraph.ts'

export type ShapeName =
  | 'linearna'
  | 'kotna'
  | 'trikotna planarna'
  | 'trikotna piramidalna'
  | 'tetraedrična'
  | 'trikotna bipiramidalna'
  | 'oblika gugalnice'
  | 'T-oblika'
  | 'oktaedrična'
  | 'kvadratna piramidalna'
  | 'kvadratna planarna'

export interface CenterGeometry {
  readonly atom: number
  /** Bonded atoms (each bond counts once, whatever its order). */
  readonly bonded: number
  /** Non-bonding pairs (an unpaired electron also occupies a direction). */
  readonly lonePairs: number
  /** Number of electron domains = bonded + lone pairs (steric number). */
  readonly domains: number
  /** AXₙEₘ notation, e.g. "AX₂E₂" for water. */
  readonly axe: string
  readonly electronGeometry: ShapeName
  readonly shape: ShapeName
  /** Ideal angle of the electron geometry in degrees. */
  readonly idealAngle: number
  /** Textbook description of the real angle, e.g. "≈ 104,5°" or "180°". */
  readonly angleLabel: string
  /** Hybridisation-free explanation for the learner. */
  readonly explanation: string
}

const SUB = '₀₁₂₃₄₅₆₇₈₉'
const sub = (n: number) => (n === 1 ? '' : [...String(n)].map((d) => SUB[Number(d)]).join(''))

// (domains, lone pairs) → shape. Electron geometries follow the curriculum list (UN 2025, p. 48):
// linearna, kotna, trikotno planarna, trikotno piramidalna, tetraedrična, trikotno bipiramidalna,
// oktaedrična; the remaining molecular shapes of 5 and 6 domains are named for completeness.
const SHAPES: Readonly<Record<string, { shape: ShapeName; angle: string }>> = {
  '2,0': { shape: 'linearna', angle: '180°' },
  '3,0': { shape: 'trikotna planarna', angle: '120°' },
  '3,1': { shape: 'kotna', angle: '< 120° (≈ 119° pri SO₂)' },
  '4,0': { shape: 'tetraedrična', angle: '109,5°' },
  '4,1': { shape: 'trikotna piramidalna', angle: '< 109,5° (≈ 107° pri NH₃)' },
  '4,2': { shape: 'kotna', angle: '< 109,5° (≈ 104,5° pri H₂O)' },
  '5,0': { shape: 'trikotna bipiramidalna', angle: '90° in 120°' },
  '5,1': { shape: 'oblika gugalnice', angle: '< 90° in < 120°' },
  '5,2': { shape: 'T-oblika', angle: '< 90°' },
  '5,3': { shape: 'linearna', angle: '180°' },
  '6,0': { shape: 'oktaedrična', angle: '90°' },
  '6,1': { shape: 'kvadratna piramidalna', angle: '< 90°' },
  '6,2': { shape: 'kvadratna planarna', angle: '90°' },
}

const ELECTRON_GEOMETRY: Readonly<Record<number, { name: ShapeName; angle: number }>> = {
  2: { name: 'linearna', angle: 180 },
  3: { name: 'trikotna planarna', angle: 120 },
  4: { name: 'tetraedrična', angle: 109.5 },
  5: { name: 'trikotna bipiramidalna', angle: 90 },
  6: { name: 'oktaedrična', angle: 90 },
}

/**
 * Shape around one atom from the repulsion of its electron domains (VSEPR). Multiple bonds count
 * as one domain. Returns null for atoms with fewer than two neighbours, which have no "shape".
 */
export function centerGeometry(graph: MolGraph, lewis: LewisStructure, atom: number): CenterGeometry | null {
  const bonded = neighbours(graph, atom).length
  if (bonded < 2) return null
  const electrons = lewis.atoms[atom]!
  const lonePairs = electrons.lonePairs + electrons.unpaired
  const domains = bonded + lonePairs
  const entry = SHAPES[`${domains},${lonePairs}`]
  const geometry = ELECTRON_GEOMETRY[domains]
  if (!entry || !geometry) return null
  const multiple = neighbours(graph, atom).some((n) => n.order > 1)
  const explanation =
    `${bonded} ${bonded === 2 ? 'vezana atoma' : bonded <= 4 ? 'vezani atomi' : 'vezanih atomov'}` +
    ` in ${lonePairs} ${pairWord(lonePairs)} = ${domains} ${domainWord(domains)}.` +
    ` Elektronske skupine se med seboj odbijajo in se razporedijo čim dlje narazen (${geometry.name} razporeditev).` +
    (lonePairs > 0 ? ' Nevezni pari se odbijajo močneje kot vezni, zato je kot med vezmi manjši od idealnega.' : '') +
    (multiple ? ' Dvojna ali trojna vez šteje kot ena skupina.' : '')
  return {
    atom,
    bonded,
    lonePairs,
    domains,
    axe: `AX${sub(bonded)}${lonePairs ? `E${sub(lonePairs)}` : ''}`,
    electronGeometry: geometry.name,
    shape: entry.shape,
    idealAngle: geometry.angle,
    angleLabel: entry.angle,
    explanation,
  }
}

function pairWord(n: number): string {
  if (n === 1) return 'nevezni elektronski par'
  if (n === 2) return 'nevezna elektronska para'
  if (n === 3 || n === 4) return 'nevezni elektronski pari'
  return 'neveznih elektronskih parov'
}

function domainWord(n: number): string {
  if (n === 2) return 'elektronski skupini'
  if (n <= 4) return 'elektronske skupine'
  return 'elektronskih skupin'
}

/** All atoms with a defined shape (central atoms), in index order. */
export function allCenters(graph: MolGraph, lewis: LewisStructure): CenterGeometry[] {
  return graph.atoms.map((_, i) => centerGeometry(graph, lewis, i)).filter((g): g is CenterGeometry => g !== null)
}

export type Vec3 = readonly [number, number, number]

const normalize = (v: Vec3): Vec3 => {
  const length = Math.hypot(...v)
  return [v[0] / length, v[1] / length, v[2] / length]
}

/**
 * Ideal unit vectors of the electron domains around a centre, bond directions first and lone-pair
 * directions last. Lone pairs take equatorial positions in the trigonal bipyramid (more room) and
 * opposite positions in the octahedron, as VSEPR predicts.
 */
export function domainDirections(domains: number, lonePairs: number): { bonds: Vec3[]; lonePairs: Vec3[] } {
  const s3 = Math.sqrt(3) / 2
  let all: Vec3[]
  let lonePairSlots: number[]
  switch (domains) {
    case 2:
      all = [[-1, 0, 0], [1, 0, 0]]
      lonePairSlots = [1, 0]
      break
    case 3:
      all = [[0, -1, 0], [-s3, 0.5, 0], [s3, 0.5, 0]]
      lonePairSlots = [0, 1, 2]
      break
    case 4: {
      // One corner up, three below at azimuths 30°, 150°, 270° (cos θ = 1/3 below the horizontal):
      // seen slightly from above this is the textbook picture with two front bonds and one behind.
      const below = (deg: number): Vec3 => {
        const phi = (deg * Math.PI) / 180
        return [0.943 * Math.cos(phi), 0.333, 0.943 * Math.sin(phi)]
      }
      all = ([[0, -1, 0], below(30), below(150), below(270)] as Vec3[]).map(normalize)
      lonePairSlots = [0, 1, 2, 3]
      break
    }
    case 5:
      // 0, 1 axial; 2, 3, 4 equatorial
      all = [[0, -1, 0], [0, 1, 0], [1, 0, 0], [-0.5, 0, s3], [-0.5, 0, -s3]]
      lonePairSlots = [2, 3, 4, 0, 1]
      break
    case 6:
      all = [[0, -1, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]
      lonePairSlots = [0, 1, 2, 3, 4, 5]
      break
    default:
      return { bonds: [], lonePairs: [] }
  }
  const lp = lonePairSlots.slice(0, lonePairs)
  return {
    bonds: all.filter((_, i) => !lp.includes(i)),
    lonePairs: lp.map((i) => all[i]!),
  }
}
