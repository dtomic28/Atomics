import { components, neighbours, type MolGraph } from './molGraph.ts'

export interface Point {
  readonly x: number
  readonly y: number
}

export const BOND_LENGTH = 1

/**
 * 2D positions for drawing a structural formula when no hand-made coordinates exist.
 *
 * Tree molecules (everything in the curriculum except P₄) are laid out breadth-first from the atom
 * with most neighbours. Each atom spreads its remaining neighbours evenly over the angle left after
 * the bond to its parent, which reproduces the textbook pictures (CH₄ as a cross, H₂O bent).
 * Atoms with exactly two neighbours continue the chain as a 120° zig-zag that alternates direction,
 * except linear centres (`isLinear`, e.g. CO₂ or alkyne carbons), which continue straight.
 * Ring bonds are drawn but do not steer the layout. Separate ions are placed side by side.
 */
export function layout2d(graph: MolGraph, isLinear: (atom: number) => boolean = () => false): Point[] {
  if (graph.atoms.length > 0 && graph.atoms.every((a) => a.x !== undefined && a.y !== undefined)) {
    return graph.atoms.map((a) => ({ x: a.x!, y: a.y! }))
  }
  const positions: (Point | undefined)[] = new Array(graph.atoms.length).fill(undefined)
  let offsetX = 0
  for (const component of components(graph)) {
    const root = component.reduce(
      (best, i) => (neighbours(graph, i).length > neighbours(graph, best).length ? i : best),
      component[0]!,
    )
    positions[root] = { x: 0, y: 0 }
    // `turn` alternates the zig-zag: +1 turns one way, −1 the other.
    const queue: { atom: number; incoming: number | null; turn: number }[] = [{ atom: root, incoming: null, turn: 1 }]
    while (queue.length) {
      const { atom, incoming, turn } = queue.shift()!
      const here = positions[atom]!
      const children = neighbours(graph, atom)
        .map((n) => n.index)
        .filter((i) => positions[i] === undefined)
      if (children.length === 0) continue
      const degree = neighbours(graph, atom).length
      const linear = isLinear(atom)

      let angles: number[]
      if (incoming === null) {
        // Root: two neighbours → straight line or a bent "V"; otherwise evenly around a circle,
        // starting at the top so CH4 / NH3 look like their textbook drawings.
        if (degree === 2) angles = linear ? [0, Math.PI] : [Math.PI / 6, (5 * Math.PI) / 6]
        else angles = children.map((_, k) => -Math.PI / 2 + (2 * Math.PI * k) / degree)
      } else if (degree === 2) {
        angles = [linear ? incoming : incoming + turn * (Math.PI / 3)]
      } else {
        const back = incoming + Math.PI
        const step = (2 * Math.PI) / degree
        angles = children.map((_, k) => back + step * (k + 1))
      }

      children.forEach((child, k) => {
        const angle = angles[k]!
        positions[child] = { x: here.x + Math.cos(angle) * BOND_LENGTH, y: here.y + Math.sin(angle) * BOND_LENGTH }
        queue.push({ atom: child, incoming: angle, turn: -turn })
      })
    }
    // Shift the component right of the previous one.
    const minX = Math.min(...component.map((i) => positions[i]!.x))
    for (const i of component) positions[i] = { x: positions[i]!.x - minX + offsetX, y: positions[i]!.y }
    offsetX = Math.max(...component.map((i) => positions[i]!.x)) + BOND_LENGTH * 1.4
  }
  return centre(positions.map((p) => p ?? { x: 0, y: 0 }))
}

function centre(points: Point[]): Point[] {
  if (points.length === 0) return points
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2
  return points.map((p) => ({ x: p.x - cx, y: p.y - cy }))
}

/**
 * Directions (radians) for the lone pairs of one atom in a 2D drawing: each pair goes into the
 * largest free angle between the bonds (and pairs) already placed, so dots never sit on a bond.
 * A free atom or ion gets the textbook order: top, right, bottom, left.
 */
export function lonePairAngles(bondAngles: readonly number[], count: number): number[] {
  const angles = [...bondAngles]
  const result: number[] = []
  const presets = [-Math.PI / 2, 0, Math.PI / 2, Math.PI]
  for (let k = 0; k < count; k++) {
    if (angles.length === 0) {
      const preset = presets[k % 4]!
      angles.push(preset)
      result.push(preset)
      continue
    }
    const sorted = [...angles].sort((a, b) => a - b)
    let best = { gap: -1, mid: 0 }
    sorted.forEach((a, i) => {
      const next = i === sorted.length - 1 ? sorted[0]! + 2 * Math.PI : sorted[i + 1]!
      const gap = next - a
      if (gap > best.gap + 1e-6) best = { gap, mid: a + gap / 2 }
    })
    angles.push(best.mid)
    result.push(best.mid)
  }
  return result
}
