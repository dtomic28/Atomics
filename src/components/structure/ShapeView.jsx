import { domainDirections } from '../../chem/structure/vsepr.ts'
import './structure.css'

const R = 78
const SIZE = 220

// Viewing rotation (degrees about y, then about x) per number of electron domains, chosen so that
// no ligand projects onto the centre: planar shapes face the viewer, the tetrahedron is tilted
// forward (textbook view with one corner up), the octahedron is turned so its z-axis atoms show.
const VIEW = { 2: [0, 0], 3: [0, 0], 4: [0, 20], 5: [0, 28], 6: [30, 25] }
const rad = (deg) => (deg * Math.PI) / 180

function project([x, y, z], domains) {
  const [ry, rx] = (VIEW[domains] ?? [0, 20]).map(rad)
  const x1 = x * Math.cos(ry) + z * Math.sin(ry)
  const z1 = -x * Math.sin(ry) + z * Math.cos(ry)
  const y2 = y * Math.cos(rx) - z1 * Math.sin(rx)
  const z2 = y * Math.sin(rx) + z1 * Math.cos(rx)
  return { x: x1 * R, y: y2 * R, depth: z2 }
}

/**
 * Electron-pair repulsion picture of one centre: bonds to the ligands, lone pairs as lobes.
 * Atoms further back are smaller and paler (depth cue), and the bond angle is printed below.
 * Shared by the molecule-structure page (B) and the carbon geometry in the organic module (C).
 */
function ShapeView({ geometry, centreSymbol, ligandSymbols }) {
  const { bonds, lonePairs } = domainDirections(geometry.domains, geometry.lonePairs)
  const items = [
    ...bonds.map((v, i) => ({ kind: 'bond', p: project(v, geometry.domains), symbol: ligandSymbols[i] ?? '?' })),
    ...lonePairs.map((v) => ({ kind: 'lone', p: project(v, geometry.domains) })),
  ].sort((a, b) => a.p.depth - b.p.depth)
  // Items behind the centre are drawn before it, items in front after it.
  const behind = items.filter((it) => it.p.depth < 0)
  const front = items.filter((it) => it.p.depth >= 0)
  const half = SIZE / 2

  // Drawing order: everything behind the centre, then the bond lines in front, then the centre
  // atom (covering the line ends), then the front atoms and lobes, so labels are never crossed.
  const lobe = (it, k) => {
    const scale = 0.85 + 0.25 * it.p.depth
    const angle = (Math.atan2(it.p.y, it.p.x) * 180) / Math.PI
    return (
      <g key={`l${k}`} transform={`rotate(${angle})`} className="shape__lone" opacity={0.55 + 0.3 * it.p.depth}>
        <ellipse cx={R * 0.42} cy={0} rx={R * 0.38 * scale} ry={R * 0.2 * scale} />
        <circle cx={R * 0.5} cy={-4} r={2.6} className="shape__dot" />
        <circle cx={R * 0.5} cy={4} r={2.6} className="shape__dot" />
      </g>
    )
  }
  // Only bonds clearly pointing away from the viewer are dashed (textbook wedge-and-dash convention).
  const line = (it, k) => (
    <line key={`b${k}`} x1={0} y1={0} x2={it.p.x} y2={it.p.y} className={`shape__bond${it.p.depth < -0.5 ? ' shape__bond--back' : ''}`} />
  )
  const atom = (it, k) => {
    const scale = 0.85 + 0.25 * it.p.depth
    return (
      <g key={`a${k}`} opacity={0.65 + 0.35 * (it.p.depth + 1) / 2}>
        <circle cx={it.p.x} cy={it.p.y} r={14 * scale} className="shape__ligand" style={{ fill: `var(--atom-${it.symbol}, var(--atom-unknown))` }} />
        <text x={it.p.x} y={it.p.y} className="shape__label">
          {it.symbol}
        </text>
      </g>
    )
  }
  const isBond = (it) => it.kind === 'bond'
  const isLone = (it) => it.kind === 'lone'

  return (
    <figure className="shape">
      <svg viewBox={`${-half} ${-half} ${SIZE} ${SIZE}`} width={SIZE} height={SIZE} role="img" aria-label={`Oblika: ${geometry.shape}`}>
        {behind.filter(isLone).map(lobe)}
        {behind.filter(isBond).map(line)}
        {behind.filter(isBond).map(atom)}
        {front.filter(isBond).map(line)}
        <circle r={16} className="shape__centre" style={{ fill: `var(--atom-${centreSymbol}, var(--atom-unknown))` }} />
        <text className="shape__label">{centreSymbol}</text>
        {front.filter(isLone).map(lobe)}
        {front.filter(isBond).map(atom)}
      </svg>
      <figcaption>
        <strong>{geometry.shape}</strong> · {geometry.axe}
        <br />
        kot med vezmi: {geometry.angleLabel}
      </figcaption>
    </figure>
  )
}

export default ShapeView
