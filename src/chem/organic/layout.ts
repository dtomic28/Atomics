import type { Point } from '../structure/layout2d.ts'
import { neighbours, type MolGraph } from '../structure/molGraph.ts'

// Textbook layout of a structural formula on a square grid: the main chain runs horizontally,
// branches leave it vertically (alternating up/down along the chain so neighbouring branches do not
// collide), a branch continues straight and its own branches go sideways, and hydrogens take the
// remaining grid directions of each atom. Works on the full graph (hydrogens included) and needs
// the main chain, e.g. from nameOrganic().mainChain.

// Shorter C–H bonds keep hydrogens of neighbouring atoms apart on the unit grid.
const H_DISTANCE = 0.62
type Dir = readonly [number, number]
const UP: Dir = [0, -1]
const DOWN: Dir = [0, 1]
const LEFT: Dir = [-1, 0]
const RIGHT: Dir = [1, 0]
const ALL: readonly Dir[] = [UP, RIGHT, DOWN, LEFT]
const DIAGONALS: readonly Dir[] = [[1, -1], [1, 1], [-1, 1], [-1, -1]]
const CROWDED = 0.45

const key = (x: number, y: number) => `${Math.round(x * 10)},${Math.round(y * 10)}`
// Directions are compared by value: [0, -1] built on the fly must equal UP.
const has = (dirs: readonly Dir[], d: Dir) => dirs.some((x) => x[0] === d[0] && x[1] === d[1])

export function organicLayout(graph: MolGraph, mainChain: readonly number[]): Point[] {
  const positions: (Point | undefined)[] = new Array(graph.atoms.length).fill(undefined)
  const occupied = new Set<string>()
  const place = (atom: number, x: number, y: number) => {
    positions[atom] = { x, y }
    occupied.add(key(x, y))
  }
  const isH = (i: number) => graph.atoms[i]!.symbol === 'H'

  mainChain.forEach((atom, k) => place(atom, k, 0))
  // Directions already used by bonds of each placed atom.
  const used = new Map<number, Dir[]>()
  mainChain.forEach((atom, k) => {
    const dirs: Dir[] = []
    if (k > 0) dirs.push(LEFT)
    if (k < mainChain.length - 1) dirs.push(RIGHT)
    used.set(atom, dirs)
  })

  // Places the heavy subtree of `atom` (coming from `parent`) continuing in direction `dir`.
  const grow = (atom: number, parent: number, dir: Dir) => {
    const here = positions[atom]!
    const dirs: Dir[] = [[-dir[0], -dir[1]] as Dir]
    used.set(atom, dirs)
    const children = neighbours(graph, atom).map((n) => n.index).filter((i) => i !== parent && !isH(i) && positions[i] === undefined)
    // The first child continues straight, the others turn sideways.
    const options: Dir[] = [dir, [dir[1], dir[0]] as Dir, [-dir[1], -dir[0]] as Dir]
    for (const child of children) {
      const choice = options.find((d) => !has(dirs, d) && !occupied.has(key(here.x + d[0], here.y + d[1]))) ?? options[0]!
      place(child, here.x + choice[0], here.y + choice[1])
      dirs.push(choice)
      grow(child, atom, choice)
    }
  }

  mainChain.forEach((atom, k) => {
    const here = positions[atom]!
    const branches = neighbours(graph, atom).map((n) => n.index).filter((i) => !isH(i) && !mainChain.includes(i))
    // Alternate the first branch direction along the chain: up, down, up, …
    const order: Dir[] = k % 2 === 0 ? [UP, DOWN] : [DOWN, UP]
    if (k === 0) order.push(LEFT)
    if (k === mainChain.length - 1) order.push(RIGHT)
    for (const branch of branches) {
      const dirs = used.get(atom)!
      const dir = order.find((d) => !has(dirs, d) && !occupied.has(key(here.x + d[0], here.y + d[1]))) ?? order[0]!
      place(branch, here.x + dir[0], here.y + dir[1])
      dirs.push(dir)
      grow(branch, atom, dir)
    }
  })

  // Hydrogens: free grid directions of their heavy atom, at a shorter distance; each one takes the
  // free direction farthest from everything already drawn.
  const placed = () => positions.filter((p): p is Point => p !== undefined)
  graph.atoms.forEach((_, i) => {
    if (isH(i) || !positions[i]) return
    const here = positions[i]!
    const free = ALL.filter((d) => !has(used.get(i) ?? [], d))
    for (const n of neighbours(graph, i)) {
      if (!isH(n.index) || positions[n.index]) continue
      const score = (d: Dir) => {
        const length = Math.hypot(d[0], d[1])
        const point = { x: here.x + (d[0] / length) * H_DISTANCE, y: here.y + (d[1] / length) * H_DISTANCE }
        const clearance = Math.min(...placed().map((p) => Math.hypot(p.x - point.x, p.y - point.y)))
        return { d, point, clearance }
      }
      let best = (free.length ? free : ALL).map(score).sort((a, b) => b.clearance - a.clearance)[0]!
      // Crowded (two methyl groups side by side): a diagonal position is clearer than a grid one.
      if (best.clearance < CROWDED) {
        const diagonal = DIAGONALS.map(score).sort((a, b) => b.clearance - a.clearance)[0]!
        if (diagonal.clearance > best.clearance) best = diagonal
      }
      positions[n.index] = best.point
      const used = free.findIndex((d) => d === best.d)
      if (used >= 0) free.splice(used, 1)
    }
  })

  // Anything left (should not happen for supported molecules) goes next to the chain start.
  return positions.map((p, i) => p ?? { x: -1, y: i * 0.3 })
}
