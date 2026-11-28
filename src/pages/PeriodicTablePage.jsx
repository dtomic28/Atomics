import { useState } from 'react'
import PageShell from '../components/PageShell.jsx'
import PeriodicTable, { ElementCard } from '../components/PeriodicTable.jsx'
import atoms from '../data/atoms.json'

const GAME_ATOMS = atoms.map((a) => a.symbol)

const LEGEND = [
  ['alkali', 'alkalijske kovine'],
  ['alkaline', 'zemeljskoalkalijske kovine'],
  ['transition', 'prehodne kovine'],
  ['metal', 'druge kovine'],
  ['metalloid', 'polkovine'],
  ['nonmetal', 'nekovine'],
  ['halogen', 'halogeni'],
  ['noble', 'žlahtni plini'],
  ['actinoid', 'aktinoidi'],
]

function PeriodicTablePage() {
  const [selected, setSelected] = useState('O')
  return (
    <PageShell
      title="Periodni sistem elementov"
      intro="Barvni elementi so tisti, ki jih učni načrt zahteva za poimenovanje in računanje (od H do Sr ter Cs, Ba, Ag, Pt, Au, Hg, Pb, I, Xe, Rn, U). Izberi element za relativno atomsko maso, elektronegativnost, elektronsko konfiguracijo in valenčne orbitale."
      curriculum="UN 2025, str. 37–38 (zgradba atoma, orbitala, valenčni elektron), str. 47 (izbrani elementi)"
    >
      <section className="card">
        <div className="ptable-wrap">
          <PeriodicTable selected={selected} onSelect={setSelected} inGame={GAME_ATOMS} />
        </div>
        <div className="legend" style={{ marginTop: 10 }}>
          {LEGEND.map(([key, label]) => (
            <span key={key}>
              <span className={`legend__dot ptable__cell--${key}`} style={{ border: '1px solid #999' }} />
              {label}
            </span>
          ))}
          <span>
            <span className="legend__dot" style={{ background: 'var(--color-primary)' }} />
            atom v laboratoriju
          </span>
        </div>
      </section>
      <section className="card">
        <ElementCard symbol={selected} inGame={GAME_ATOMS.includes(selected)} />
        <p className="small muted" style={{ marginTop: 10 }}>
          Za interaktivne prikaze priporočamo tudi periodni sistem Royal Society of Chemistry (
          <a href="https://periodic-table.rsc.org/" target="_blank" rel="noreferrer">
            periodic-table.rsc.org
          </a>
          ), iz katerega so vrednosti A<sub>r</sub> in elektronegativnosti.
        </p>
      </section>
    </PageShell>
  )
}

export default PeriodicTablePage
