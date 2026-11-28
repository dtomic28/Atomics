import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageShell from '../components/PageShell.jsx'
import MolDiagram from '../components/structure/MolDiagram.jsx'
import ShapeView from '../components/structure/ShapeView.jsx'
import FormulaView, { FormulaTypeSwitch } from '../components/structure/FormulaView.jsx'
import { requireElement, valenceElectrons } from '../chem/elements.ts'
import { nobleGasConfiguration, orbitalBoxes, valenceShell } from '../chem/electronConfig.ts'
import { prettyFormula } from '../chem/formula.ts'
import { analyzeMolecule } from '../chem/structure/analysis.ts'
import { libraryGraph, MOLECULE_LIBRARY } from '../chem/structure/library.ts'
import { fromSandboxStructure, neighbours } from '../chem/structure/molGraph.ts'
import structures from '../data/structures.json'
import molecules from '../data/molecules.json'
import './StructurePage.css'

// Sandbox substances with a drawn structure, except fragments (they are reactive intermediates).
const SANDBOX_ENTRIES = molecules.substances
  .filter((s) => structures[s.id] && s.kind !== 'fragment')
  .map((s) => ({ id: `lab:${s.id}`, name: s.name, formula: s.id, group: 'iz laboratorija', sandboxId: s.id }))

const ENTRIES = [...MOLECULE_LIBRARY, ...SANDBOX_ENTRIES]
const GROUPS = ['oblike molekul', 'molekule elementov', 'organske molekule', 'ioni', 'iz laboratorija']

// Analyses are pure and the entries static, so each molecule is analysed at most once.
const analysisCache = new Map()
function analysisOf(entry) {
  if (!analysisCache.has(entry.id)) {
    const graph = entry.sandboxId ? fromSandboxStructure(structures[entry.sandboxId]) : libraryGraph(entry.id)
    analysisCache.set(entry.id, analyzeMolecule(graph))
  }
  return analysisCache.get(entry.id)
}

function Toggle({ checked, onChange, children }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {children}
    </label>
  )
}

function OrbitalRow({ subshell }) {
  return (
    <span className="orbital">
      <span className="orbital__label">
        {subshell.n}
        {subshell.type}
      </span>
      {orbitalBoxes(subshell).map((box, i) => (
        <span key={i} className="orbital__box" aria-label={`${box} elektron(a)`}>
          {box === 2 ? '↑↓' : box === 1 ? '↑' : ''}
        </span>
      ))}
    </span>
  )
}

function ValenceTable({ symbols }) {
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Atom</th>
          <th className="num">Valenčni e⁻</th>
          <th>Elektronska konfiguracija</th>
          <th>Valenčne orbitale</th>
        </tr>
      </thead>
      <tbody>
        {symbols.map((symbol) => {
          const shell = valenceShell(symbol)
          return (
            <tr key={symbol}>
              <td>
                <strong>{symbol}</strong> <span className="muted small">{requireElement(symbol).name}</span>
              </td>
              <td className="num">{valenceElectrons(requireElement(symbol)) ?? '—'}</td>
              <td className="formula">{nobleGasConfiguration(symbol)}</td>
              <td>
                {shell.subshells.map((s) => (
                  <OrbitalRow key={`${s.n}${s.type}`} subshell={s} />
                ))}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function StructurePage() {
  const [params, setParams] = useSearchParams()
  const requested = params.get('snov')
  const entry =
    ENTRIES.find((e) => e.id === requested || e.sandboxId === requested) ?? ENTRIES.find((e) => e.id === 'H2O')
  const [showLonePairs, setShowLonePairs] = useState(true)
  const [bondsAsDots, setBondsAsDots] = useState(false)
  const [showPartial, setShowPartial] = useState(true)
  const [centreIndex, setCentreIndex] = useState(0)

  const analysis = analysisOf(entry)
  const { graph, lewis } = analysis
  const centre = analysis.centres[Math.min(centreIndex, analysis.centres.length - 1)]
  const symbols = [...new Set(graph.atoms.map((a) => a.symbol))]
  const uniqueBonds = [
    ...new Map(
      analysis.bonds.map((b) => {
        const pair = [graph.atoms[b.a].symbol, graph.atoms[b.b].symbol].sort()
        return [`${pair.join('-')}-${b.order}`, { ...b, pair }]
      }),
    ).values(),
  ]

  const choose = (id) => {
    setParams({ snov: id })
    setCentreIndex(0)
  }

  return (
    <PageShell
      title="Zgradba molekul: elektroni, vezi in oblika"
      intro="Atomi se povezujejo z valenčnimi (zunanjimi) elektroni. Poglej, kateri elektronski pari so vezni in kateri nevezni, kako elektronegativnost določa polarnost vezi in kako odboj elektronskih parov določi obliko molekule."
      curriculum="UN 2025, str. 37–38 (orbitala, valenčni elektron), str. 45–48 (vezi, oblika molekul, elektronegativnost, polarnost)"
    >
      <section className="card">
        <div className="row">
          <select className="field field--wide" value={entry.id} onChange={(e) => choose(e.target.value)} aria-label="Izberi molekulo">
            {GROUPS.map((group) => (
              <optgroup key={group} label={group}>
                {ENTRIES.filter((e) => e.group === group).map((e) => (
                  <option key={e.id} value={e.id}>
                    {prettyFormula(e.formula)} – {e.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <FormulaTypeSwitch />
        </div>
        <div className="structure__grid">
          <div>
            <h2>
              {entry.name} <span className="formula">{prettyFormula(entry.formula)}</span>
            </h2>
            <FormulaView analysis={analysis} formula={entry.formula} rational={entry.rational} showLonePairs={showLonePairs} />
          </div>
          <div>
            <h2>Lewisova struktura</h2>
            <div className="row small">
              <Toggle checked={showLonePairs} onChange={setShowLonePairs}>
                nevezni pari
              </Toggle>
              <Toggle checked={bondsAsDots} onChange={setBondsAsDots}>
                vezni pari kot pike
              </Toggle>
              <Toggle checked={showPartial} onChange={setShowPartial}>
                delni naboji δ
              </Toggle>
            </div>
            <MolDiagram
              analysis={analysis}
              showLonePairs={showLonePairs}
              bondsAsDots={bondsAsDots}
              showPartial={showPartial}
              highlight={centre?.atom ?? null}
              title={`Lewisova struktura: ${entry.name}`}
            />
            <div className="legend">
              <span>
                <span className="legend__dot" style={{ background: '#2b2a28' }} />
                vezni elektronski par
              </span>
              <span>
                <span className="legend__dot" style={{ background: '#c0392b' }} />
                nevezni elektronski par
              </span>
              <span>
                <span className="legend__dot" style={{ background: '#d97706' }} />
                samski elektron
              </span>
            </div>
            <p className="small" style={{ marginTop: 8 }}>
              Valenčnih elektronov skupaj: <strong>{lewis.totalValenceElectrons}</strong> · veznih parov:{' '}
              <strong>{lewis.bondingPairs}</strong> · neveznih parov: <strong>{lewis.lonePairs}</strong>
            </p>
          </div>
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <h2>Polarnost</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Vez</th>
                <th className="num">ΔEN</th>
                <th>Vrsta vezi</th>
              </tr>
            </thead>
            <tbody>
              {uniqueBonds.map((b) => (
                <tr key={`${b.pair.join('-')}-${b.order}`}>
                  <td>{b.pair.join(b.order === 3 ? '≡' : b.order === 2 ? '=' : '–')}</td>
                  <td className="num">{b.polarity.deltaEN.toFixed(2).replace('.', ',')}</td>
                  <td>{b.polarity.type}</td>
                </tr>
              ))}
              {uniqueBonds.length === 0 && (
                <tr>
                  <td colSpan={3} className="muted">
                    Med ioni ni kovalentnih vezi (ionska vez).
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <p className={`feedback ${analysis.polarity.kind === 'polarna' ? 'feedback--info' : 'feedback--ok'}`}>
            Molekula je <strong>{analysis.polarity.kind === 'ionska' ? 'ionska spojina' : analysis.polarity.kind}</strong>.{' '}
            {analysis.polarity.reason}
          </p>
          <p className="small muted">
            Meje: ΔEN &lt; 0,4 nepolarna kovalentna vez; 0,4–1,7 polarna kovalentna vez; nad 1,7 (med kovino in nekovino)
            ionska vez. Meje so dogovor, prehod med vrstami vezi je postopen.
          </p>
        </section>

        <section className="card">
          <h2>Oblika molekule (odboj elektronskih parov)</h2>
          {analysis.centres.length === 0 ? (
            <p className="muted">
              {graph.atoms.length <= 2 ? 'Dvoatomna molekula je vedno linearna.' : 'Ta delec nima osrednjega atoma z vsaj dvema sosedoma.'}
            </p>
          ) : (
            <>
              {analysis.centres.length > 1 && (
                <div className="row small" role="radiogroup" aria-label="Osrednji atom">
                  {analysis.centres.map((c, i) => (
                    <button
                      key={c.atom}
                      type="button"
                      role="radio"
                      aria-checked={centre === c}
                      className={`btn btn--small${centre === c ? ' btn--primary' : ''}`}
                      onClick={() => setCentreIndex(i)}
                    >
                      okoli {graph.atoms[c.atom].symbol}
                      {analysis.centres.filter((x) => graph.atoms[x.atom].symbol === graph.atoms[c.atom].symbol).length > 1
                        ? ` (${i + 1})`
                        : ''}
                    </button>
                  ))}
                </div>
              )}
              <ShapeView
                geometry={centre}
                centreSymbol={graph.atoms[centre.atom].symbol}
                ligandSymbols={neighbours(graph, centre.atom).map((n) => graph.atoms[n.index].symbol)}
              />
              <p className="small">{centre.explanation}</p>
            </>
          )}
        </section>
      </div>

      <section className="card">
        <h2>Valenčni elektroni in orbitale</h2>
        <ValenceTable symbols={symbols.filter((s) => valenceElectrons(requireElement(s)) !== null)} />
        <dl className="glossary">
          <dt>Orbitala</dt>
          <dd>
            Območje okoli jedra, kjer je verjetnost, da najdemo elektron, največja. V eni orbitali sta največ dva elektrona
            z nasprotnima spinoma (↑↓). Orbitale iste vrste tvorijo podlupino (s, p, d, f).
          </dd>
          <dt>Valenčni (zunanji) elektron</dt>
          <dd>
            Elektron v zunanji lupini atoma. Pri elementih glavnih skupin je število valenčnih elektronov enako številki
            skupine (1, 2) oziroma številki skupine minus 10 (13–18). Valenčni elektroni sodelujejo pri nastanku vezi.
          </dd>
          <dt>Vezni in nevezni elektronski par</dt>
          <dd>
            Vezni par si delita dva atoma (kovalentna vez), nevezni par pripada samo enemu atomu. Oba se odbijata in
            določata obliko molekule (teorija odboja elektronskih parov, VSEPR).
          </dd>
          <dt>Elektronegativnost</dt>
          <dd>Sposobnost atoma, da v vezi k sebi privlači vezni elektronski par (Paulingova lestvica).</dd>
        </dl>
      </section>
    </PageShell>
  )
}

export default StructurePage
