import { requireElement } from '../../chem/elements.ts'
import { neighbours } from '../../chem/structure/molGraph.ts'
import { skeleton } from '../../chem/structure/formulaTypes.ts'
import { layout2d, lonePairAngles } from '../../chem/structure/layout2d.ts'
import './structure.css'

const BOND_PX = 64
const PAD = 34
const DOT_R = 2.6
const PAIR_RADIUS = 17
const PAIR_SPREAD = 4.2
const LABEL_GAP = 13

// Rescales any layout (structures.json uses ~80 px bonds, auto layouts use 1) to a fixed bond length.
function scaled(points, bonds) {
  const lengths = bonds.map((b) => Math.hypot(points[b.a].x - points[b.b].x, points[b.a].y - points[b.b].y)).filter((l) => l > 0)
  const typical = lengths.length ? lengths.sort((x, y) => x - y)[Math.floor(lengths.length / 2)] : 1
  const factor = BOND_PX / (typical || 1)
  return points.map((p) => ({ x: p.x * factor, y: p.y * factor }))
}

function viewBox(points) {
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const minX = Math.min(...xs) - PAD
  const minY = Math.min(...ys) - PAD
  return { minX, minY, width: Math.max(...xs) - minX + PAD, height: Math.max(...ys) - minY + PAD }
}

function chargeText(charge) {
  if (!charge) return ''
  const magnitude = Math.abs(charge) === 1 ? '' : String(Math.abs(charge))
  return `${magnitude}${charge > 0 ? '+' : '−'}`
}

function BondLines({ from, to, order, dots, polar }) {
  const length = Math.hypot(to.x - from.x, to.y - from.y)
  const ux = (to.x - from.x) / length
  const uy = (to.y - from.y) / length
  const nx = -uy
  const ny = ux
  const a = { x: from.x + ux * LABEL_GAP, y: from.y + uy * LABEL_GAP }
  const b = { x: to.x - ux * LABEL_GAP, y: to.y - uy * LABEL_GAP }
  if (dots) {
    // A shared pair drawn as two dots across the bond, pairs side by side for multiple bonds.
    const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
    return Array.from({ length: order }, (_, k) => {
      const along = (k - (order - 1) / 2) * 8
      const cx = mid.x + ux * along
      const cy = mid.y + uy * along
      return (
        <g key={k} className="mol__pair mol__pair--bonding">
          <circle cx={cx + nx * 3.2} cy={cy + ny * 3.2} r={DOT_R} />
          <circle cx={cx - nx * 3.2} cy={cy - ny * 3.2} r={DOT_R} />
        </g>
      )
    })
  }
  return Array.from({ length: order }, (_, k) => {
    const offset = (k - (order - 1) / 2) * 6
    return (
      <line
        key={k}
        className={`mol__bond${polar ? ' mol__bond--polar' : ''}`}
        x1={a.x + nx * offset}
        y1={a.y + ny * offset}
        x2={b.x + nx * offset}
        y2={b.y + ny * offset}
      />
    )
  })
}

/**
 * Lewis / structural formula of a molecule.
 *   showLonePairs   – non-bonding pairs as dot pairs ("strukturna formula z neveznimi pari")
 *   bondsAsDots     – shared pairs drawn as dots instead of lines (pure Lewis notation)
 *   showPartial     – δ+ / δ− from electronegativity differences
 *   highlight       – index of an atom to emphasise (e.g. the centre shown in the shape view)
 *   atomColour      – optional (index) => CSS colour for a disc behind an atom (carbon types)
 */
function MolDiagram({ analysis, showLonePairs = true, bondsAsDots = false, showPartial = false, highlight = null, atomColour, title }) {
  const { graph, lewis } = analysis
  const points = scaled(analysis.layout, graph.bonds)
  const box = viewBox(points)

  const partial = graph.atoms.map((atom, i) => {
    if (!showPartial) return null
    const own = requireElement(atom.symbol).electronegativity ?? 0
    let pull = 0
    for (const bond of analysis.bonds) {
      if (bond.polarity.type === 'nepolarna kovalentna') continue
      const other = bond.a === i ? bond.b : bond.b === i ? bond.a : null
      if (other === null) continue
      pull += (requireElement(graph.atoms[other].symbol).electronegativity ?? 0) - own
    }
    if (Math.abs(pull) < 0.05) return null
    return pull > 0 ? 'δ+' : 'δ−'
  })

  return (
    <svg
      className="mol"
      viewBox={`${box.minX} ${box.minY} ${box.width} ${box.height}`}
      width={Math.min(box.width, 460)}
      role="img"
      aria-label={title}
    >
      {graph.bonds.map((bond, i) => (
        <BondLines
          key={i}
          from={points[bond.a]}
          to={points[bond.b]}
          order={bond.order}
          dots={bondsAsDots}
          polar={showPartial && analysis.bonds[i].polarity.type !== 'nepolarna kovalentna'}
        />
      ))}
      {graph.atoms.map((atom, i) => {
        const p = points[i]
        const electrons = lewis.atoms[i]
        const bondAngles = neighbours(graph, i).map((n) => Math.atan2(points[n.index].y - p.y, points[n.index].x - p.x))
        const pairs = showLonePairs ? lonePairAngles(bondAngles, electrons.lonePairs + electrons.unpaired) : []
        const charge = atom.charge || electrons.formalCharge
        return (
          <g key={i} className={`mol__atom${highlight === i ? ' mol__atom--highlight' : ''}`}>
            {highlight === i && <circle className="mol__halo" cx={p.x} cy={p.y} r={15} />}
            {atomColour?.(i) && <circle cx={p.x} cy={p.y} r={14} style={{ fill: atomColour(i), opacity: 0.35 }} />}
            <text x={p.x} y={p.y} className="mol__symbol">
              {atom.symbol}
            </text>
            {charge ? (
              <text x={p.x + 12} y={p.y - 11} className="mol__charge">
                {chargeText(charge)}
              </text>
            ) : null}
            {partial[i] && (
              <text x={p.x - 13} y={p.y - 13} className={`mol__partial mol__partial--${partial[i] === 'δ+' ? 'plus' : 'minus'}`}>
                {partial[i]}
              </text>
            )}
            {pairs.map((angle, k) => {
              const cx = p.x + Math.cos(angle) * PAIR_RADIUS
              const cy = p.y + Math.sin(angle) * PAIR_RADIUS
              const nx = -Math.sin(angle) * PAIR_SPREAD
              const ny = Math.cos(angle) * PAIR_SPREAD
              const single = k >= electrons.lonePairs
              return (
                <g key={k} className="mol__pair mol__pair--lone">
                  {single ? (
                    <circle cx={cx} cy={cy} r={DOT_R} className="mol__unpaired" />
                  ) : (
                    <>
                      <circle cx={cx + nx} cy={cy + ny} r={DOT_R} />
                      <circle cx={cx - nx} cy={cy - ny} r={DOT_R} />
                    </>
                  )}
                </g>
              )
            })}
          </g>
        )
      })}
    </svg>
  )
}

/**
 * Skeletal formula: carbon atoms are line ends and corners, hydrogens on carbon are omitted,
 * heteroatoms are written with their hydrogens (OH, NH2, Cl).
 */
export function SkeletalDiagram({ analysis, title }) {
  const sk = skeleton(analysis.graph)
  const isLinear = (i) => analysis.centres.find((c) => c.atom === sk.original[i])?.shape === 'linearna'
  const points = scaled(layout2d({ atoms: sk.graph.atoms.map(({ symbol }) => ({ symbol })), bonds: sk.graph.bonds }, isLinear), sk.graph.bonds)
  if (sk.graph.atoms.length < 2) {
    return <p className="small muted">Skeletna formula ima smisel pri verigah ogljikovih atomov (vsaj dva atoma C).</p>
  }
  const box = viewBox(points)
  return (
    <svg className="mol mol--skeletal" viewBox={`${box.minX} ${box.minY} ${box.width} ${box.height}`} width={Math.min(box.width, 460)} role="img" aria-label={title}>
      {sk.graph.bonds.map((bond, i) => {
        const from = points[bond.a]
        const to = points[bond.b]
        const length = Math.hypot(to.x - from.x, to.y - from.y)
        const ux = (to.x - from.x) / length
        const uy = (to.y - from.y) / length
        const trim = (index) => (sk.graph.atoms[index].symbol === 'C' ? 0 : LABEL_GAP)
        const a = { x: from.x + ux * trim(bond.a), y: from.y + uy * trim(bond.a) }
        const b = { x: to.x - ux * trim(bond.b), y: to.y - uy * trim(bond.b) }
        return Array.from({ length: bond.order }, (_, k) => {
          const offset = (k - (bond.order - 1) / 2) * 6
          return <line key={`${i}-${k}`} className="mol__bond" x1={a.x - uy * offset} y1={a.y + ux * offset} x2={b.x - uy * offset} y2={b.y + ux * offset} />
        })
      })}
      {sk.graph.atoms.map((atom, i) =>
        atom.symbol === 'C' ? null : (
          <text key={i} x={points[i].x} y={points[i].y} className="mol__symbol">
            {atom.symbol}
            {sk.hydrogens[i] ? `H${sk.hydrogens[i] > 1 ? sk.hydrogens[i] : ''}` : ''}
          </text>
        ),
      )}
    </svg>
  )
}

export default MolDiagram
