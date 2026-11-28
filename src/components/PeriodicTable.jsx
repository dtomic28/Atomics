import { ALL_SYMBOLS, getElement, valenceElectrons } from '../chem/elements.ts'
import { longConfiguration, nobleGasConfiguration, orbitalBoxes, shellOccupancy, valenceShell } from '../chem/electronConfig.ts'
import { gridPosition } from '../chem/periodicGrid.ts'
import './PeriodicTable.css'

const CATEGORY_CLASS = {
  'alkalijska kovina': 'alkali',
  'zemeljskoalkalijska kovina': 'alkaline',
  'prehodna kovina': 'transition',
  kovina: 'metal',
  polkovina: 'metalloid',
  nekovina: 'nonmetal',
  halogen: 'halogen',
  'žlahtni plin': 'noble',
  aktinoid: 'actinoid',
}

/**
 * Compact periodic table. Elements of the curriculum list (with data) are coloured by category and
 * clickable; the others are greyed out. `inGame` marks atoms that can be used in the lab.
 */
function PeriodicTable({ selected, onSelect, inGame = [] }) {
  return (
    <div className="ptable" role="grid" aria-label="Periodni sistem elementov">
      {ALL_SYMBOLS.map((symbol, i) => {
        const z = i + 1
        const { row, col } = gridPosition(z)
        const element = getElement(symbol)
        const style = { gridRow: row, gridColumn: col }
        const className = [
          'ptable__cell',
          element ? `ptable__cell--${CATEGORY_CLASS[element.category]}` : 'ptable__cell--inactive',
          selected === symbol && 'ptable__cell--selected',
          inGame.includes(symbol) && 'ptable__cell--game',
        ]
          .filter(Boolean)
          .join(' ')
        return element ? (
          <button
            key={symbol}
            type="button"
            className={className}
            style={style}
            onClick={() => onSelect(symbol)}
            aria-label={`${element.name}, vrstno število ${z}`}
            aria-pressed={selected === symbol}
          >
            <span className="ptable__z">{z}</span>
            <span className="ptable__symbol">{symbol}</span>
          </button>
        ) : (
          <span key={symbol} className={className} style={style} aria-hidden="true">
            <span className="ptable__z">{z}</span>
            <span className="ptable__symbol">{symbol}</span>
          </span>
        )
      })}
      <span className="ptable__marker" style={{ gridRow: 6, gridColumn: 3 }}>
        57–71
      </span>
      <span className="ptable__marker" style={{ gridRow: 7, gridColumn: 3 }}>
        89–103
      </span>
    </div>
  )
}

function OrbitalBoxes({ subshell }) {
  return (
    <span className="orbital">
      <span className="orbital__label">
        {subshell.n}
        {subshell.type}
      </span>
      {orbitalBoxes(subshell).map((box, i) => (
        <span key={i} className="orbital__box">
          {box === 2 ? '↑↓' : box === 1 ? '↑' : ''}
        </span>
      ))}
    </span>
  )
}

/** Details of one element: masses, electronegativity, electron configuration and orbitals. */
export function ElementCard({ symbol, inGame = false }) {
  const element = getElement(symbol)
  if (!element) return null
  const valence = valenceElectrons(element)
  const shell = valenceShell(symbol)
  return (
    <div className="element-card">
      <div className="element-card__head">
        <span className="element-card__symbol">{symbol}</span>
        <div>
          <strong>{element.name}</strong>
          <div className="small muted">
            {element.category} · {element.period}. perioda · {element.group}. skupina
          </div>
        </div>
      </div>
      <dl className="element-card__data">
        <dt>Vrstno število Z</dt>
        <dd>{element.z}</dd>
        <dt>Relativna atomska masa Aᵣ</dt>
        <dd>{element.atomicMass.toLocaleString('sl-SI')}</dd>
        <dt>Molska masa M</dt>
        <dd>{element.atomicMass.toLocaleString('sl-SI')} g/mol</dd>
        <dt>Elektronegativnost</dt>
        <dd>{element.electronegativity?.toLocaleString('sl-SI') ?? '—'}</dd>
        <dt>Elektroni po lupinah</dt>
        <dd>{shellOccupancy(symbol).join(', ')}</dd>
        <dt>Elektronska konfiguracija</dt>
        <dd className="formula">
          {nobleGasConfiguration(symbol)}
          {longConfiguration(symbol) !== nobleGasConfiguration(symbol) && <div className="small muted">{longConfiguration(symbol)}</div>}
        </dd>
        <dt>Valenčni elektroni</dt>
        <dd>{valence === null ? 'prehodni element (d-orbitale)' : valence}</dd>
        {valence !== null && (
          <>
            <dt>Valenčne orbitale</dt>
            <dd>
              {shell.subshells.map((s) => (
                <OrbitalBoxes key={`${s.n}${s.type}`} subshell={s} />
              ))}
            </dd>
          </>
        )}
      </dl>
      {inGame && <p className="small">Ta atom lahko povlečeš na platno iz vrstice z atomi.</p>}
    </div>
  )
}

export default PeriodicTable
