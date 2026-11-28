// Grid position (row, column) of element Z in the 18-column periodic table. Lanthanoids (57–71)
// and actinoids (89–103) go to rows 9 and 10 below a spacer row, with a placeholder in group 3 of
// periods 6 and 7 (the layout used by the RSC and most school tables).

const PERIOD_STARTS = [3, 11, 19, 37, 55, 87, 119] as const

export function gridPosition(z: number): { row: number; col: number } {
  if (z === 1) return { row: 1, col: 1 }
  if (z === 2) return { row: 1, col: 18 }
  const index = PERIOD_STARTS.findIndex((start, i) => z >= start && z < (PERIOD_STARTS[i + 1] ?? Infinity))
  const period = index + 2
  const offset = z - PERIOD_STARTS[index]!
  if (period <= 3) return { row: period, col: offset < 2 ? offset + 1 : offset + 11 }
  if (period <= 5) return { row: period, col: offset + 1 }
  if (offset < 2) return { row: period, col: offset + 1 }
  if (offset < 17) return { row: period + 3, col: offset + 2 }
  return { row: period, col: offset - 13 }
}
