import { useState } from 'react'
import PageShell from '../components/PageShell.jsx'
import MolDiagram from '../components/structure/MolDiagram.jsx'
import ShapeView from '../components/structure/ShapeView.jsx'
import FormulaView, { FormulaTypeSwitch } from '../components/structure/FormulaView.jsx'
import { useLearning } from '../context/LearningProvider.jsx'
import { countsToFormula, hillOrder, prettyFormula } from '../chem/formula.ts'
import { canonicalCode } from '../chem/organic/canonical.ts'
import { FAMILY_LABELS, generalFormula, isomers } from '../chem/organic/enumerate.ts'
import { nameOrganic } from '../chem/organic/iupac.ts'
import { checkOrganicName, parseOrganicName } from '../chem/organic/nameParser.ts'
import { organicLayout } from '../chem/organic/layout.ts'
import { addition, ADDITION_REAGENTS, elimination, substitution } from '../chem/organic/reactions.ts'
import { carbonType, hydrocarbonClass, skeletonCounts, withHydrogens } from '../chem/organic/skeleton.ts'
import { analyzeMolecule } from '../chem/structure/analysis.ts'
import { rationalFormula } from '../chem/structure/formulaTypes.ts'
import { neighbours } from '../chem/structure/molGraph.ts'
import { isomerKey } from '../learning/missions.ts'
import './OrganicPage.css'

const RANGES = { alkan: [1, 7], alken: [2, 6], alkin: [2, 6] }
const TABS = [
  { id: 'isomers', label: 'Izomeri' },
  { id: 'naming', label: 'Poimenovanje' },
  { id: 'reactions', label: 'Reakcije' },
  { id: 'geometry', label: 'Vezi okoli ogljika' },
]
const CARBON_COLOURS = { primarni: '#3e63dd', sekundarni: '#30a46c', terciarni: '#e5484d', kvartarni: '#8e4ec6' }

// Skeletons are static per (family, n) and each analysis is pure, so cache by canonical code.
// The structural formula uses the textbook grid layout (straight main chain) instead of the
// generic tree layout.
const analyses = new Map()
function analysisOf(skeleton) {
  const code = canonicalCode(skeleton)
  if (!analyses.has(code)) {
    const full = withHydrogens(skeleton)
    const analysis = analyzeMolecule(full)
    const chain = nameOrganic(skeleton)?.mainChain
    analyses.set(code, chain ? { ...analysis, layout: organicLayout(full, chain) } : analysis)
  }
  return analyses.get(code)
}

const formulaOf = (skeleton) => {
  const counts = skeletonCounts(skeleton)
  return countsToFormula(counts, hillOrder(counts))
}

function FamilyPicker({ family, n, onChange }) {
  const [min, max] = RANGES[family]
  return (
    <div className="row">
      <div className="seg" role="radiogroup" aria-label="Vrsta ogljikovodika">
        {Object.keys(RANGES).map((f) => (
          <button
            key={f}
            type="button"
            role="radio"
            aria-checked={family === f}
            className={`seg__option${family === f ? ' seg__option--active' : ''}`}
            onClick={() => onChange(f, Math.min(Math.max(n, RANGES[f][0]), RANGES[f][1]))}
          >
            {FAMILY_LABELS[f]}
          </button>
        ))}
      </div>
      <label className="row small">
        ogljikovih atomov:
        <select className="field" value={n} onChange={(e) => onChange(family, Number(e.target.value))}>
          {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}

function IsomerCard({ skeleton, found, reveal }) {
  const visible = found || reveal
  return (
    <div className={`iso-card${found ? ' iso-card--found' : ''}`}>
      {visible ? (
        <>
          <FormulaView analysis={analysisOf(skeleton)} />
          <p className="iso-card__name">{nameOrganic(skeleton)?.name}</p>
        </>
      ) : (
        <p className="iso-card__unknown" aria-label="Še ne najden izomer">
          ?
        </p>
      )}
    </div>
  )
}

function IsomersTab() {
  const { isomersFound, isomerFound, increment } = useLearning()
  const [family, setFamily] = useState('alkan')
  const [n, setN] = useState(5)
  const [input, setInput] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [reveal, setReveal] = useState(false)
  const list = isomers(family, n)
  const key = isomerKey(family, n)
  const found = new Set(isomersFound[key] ?? [])
  const general = generalFormula(family, n)

  const submit = (event) => {
    event.preventDefault()
    const parsed = parseOrganicName(input)
    if (!parsed) {
      setFeedback({ ok: false, text: 'Imena ne razumem. Primer zapisa: 2-metilbutan, pent-2-en, 3-metilbut-1-in.' })
      return
    }
    const code = canonicalCode(parsed.skeleton)
    const match = list.find((g) => canonicalCode(g) === code)
    if (!match) {
      const formula = formulaOf(parsed.skeleton)
      setFeedback({
        ok: false,
        text: `To ni izomer ${prettyFormula(countsToFormula({ C: general.C, H: general.H }))} v tej skupini: ime opisuje ${nameOrganic(parsed.skeleton)?.name ?? 'drugo spojino'} (${prettyFormula(formula)}).`,
      })
      return
    }
    const check = checkOrganicName(match, input)
    const already = found.has(code)
    if (!already) isomerFound(key, code)
    if (!already && (check.status === 'correct' || check.status === 'variant')) increment('isomerNamed')
    setFeedback({
      ok: check.status === 'correct' || check.status === 'variant',
      text: already ? `Ta izomer si že našel: ${nameOrganic(match).name}.` : check.status === 'correct' ? `Nov izomer: ${check.message.replace('Pravilno: ', '')}` : check.message,
    })
    setInput('')
  }

  return (
    <section className="card">
      <FamilyPicker
        family={family}
        n={n}
        onChange={(f, k) => {
          setFamily(f)
          setN(k)
          setFeedback(null)
          setReveal(false)
        }}
      />
      <p style={{ marginTop: 12 }}>
        Splošna formula: <strong className="formula">{FAMILY_LABELS[family].replace(/^.*\(|\)$/g, '')}</strong> · molekulska formula:{' '}
        <strong className="formula">{prettyFormula(countsToFormula({ C: general.C, H: general.H }))}</strong> · najdenih{' '}
        <strong>
          {found.size} / {list.length}
        </strong>{' '}
        strukturnih izomerov
      </p>
      <form className="row" onSubmit={submit} style={{ marginTop: 8 }}>
        <input
          className="field field--wide"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Vpiši ime izomera, npr. 2-metilbutan"
          aria-label="Ime izomera"
        />
        <button type="submit" className="btn btn--primary">
          Preveri
        </button>
        <button type="button" className="btn" onClick={() => setReveal((r) => !r)}>
          {reveal ? 'Skrij manjkajoče' : 'Pokaži vse'}
        </button>
        <FormulaTypeSwitch />
      </form>
      {feedback && (
        <p className={`feedback ${feedback.ok ? 'feedback--ok' : 'feedback--bad'}`} role="status">
          {feedback.text}
        </p>
      )}
      <p className="small muted" style={{ marginTop: 8 }}>
        Šteti so strukturni izomeri acikličnih ogljikovodikov z eno večkratno vezjo. Cikloalkani (tudi CₙH₂ₙ) in
        cis-trans izomeri (stereoizomerija) niso vključeni.
      </p>
      <div className="iso-grid">
        {list.map((g) => (
          <IsomerCard key={canonicalCode(g)} skeleton={g} found={found.has(canonicalCode(g))} reveal={reveal} />
        ))}
      </div>
    </section>
  )
}

function NamingTab() {
  const { increment } = useLearning()
  const [family, setFamily] = useState('alkan')
  const [n, setN] = useState(6)
  const [index, setIndex] = useState(0)
  const [input, setInput] = useState('')
  const [result, setResult] = useState(null)
  const [showTypes, setShowTypes] = useState(false)
  const list = isomers(family, n)
  const skeleton = list[index % list.length]
  const analysis = analysisOf(skeleton)
  const expected = nameOrganic(skeleton)

  const next = () => {
    setIndex((i) => i + 1)
    setInput('')
    setResult(null)
  }
  const submit = (event) => {
    event.preventDefault()
    const check = checkOrganicName(skeleton, input)
    setResult(check)
    if ((check.status === 'correct' || check.status === 'variant') && result?.status !== 'correct') increment('isomerNamed')
  }
  const ok = result && (result.status === 'correct' || result.status === 'variant')

  return (
    <section className="card">
      <FamilyPicker
        family={family}
        n={n}
        onChange={(f, k) => {
          setFamily(f)
          setN(k)
          setIndex(0)
          setResult(null)
        }}
      />
      <div className="row" style={{ marginTop: 12 }}>
        <FormulaTypeSwitch />
        <label className="toggle small">
          <input type="checkbox" checked={showTypes} onChange={(e) => setShowTypes(e.target.checked)} /> vrste ogljikovih atomov
        </label>
      </div>
      <div className="naming__molecule">
        {showTypes ? (
          <>
            <MolDiagram
              analysis={analysis}
              showLonePairs={false}
              atomColour={(i) => CARBON_COLOURS[carbonType(skeleton, i) ?? ''] ?? null}
              title="Strukturna formula z vrstami ogljikovih atomov"
            />
            <div className="legend">
              {Object.entries(CARBON_COLOURS).map(([type, colour]) => (
                <span key={type}>
                  <span className="legend__dot" style={{ background: colour }} />
                  {type} C
                </span>
              ))}
            </div>
          </>
        ) : (
          <FormulaView analysis={analysis} />
        )}
      </div>
      <form className="row" onSubmit={submit}>
        <input className="field field--wide" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ime po IUPAC" aria-label="Ime spojine" />
        <button type="submit" className="btn btn--primary">
          Preveri
        </button>
        <button type="button" className="btn" onClick={() => setResult({ status: 'shown', message: `Rešitev: ${expected?.name}` })}>
          Pokaži ime
        </button>
        <button type="button" className="btn" onClick={next}>
          Naslednja molekula
        </button>
      </form>
      {result && (
        <p className={`feedback ${ok ? 'feedback--ok' : result.status === 'shown' || result.status === 'trivial' ? 'feedback--info' : 'feedback--bad'}`} role="status">
          {result.message}
          {result.status === 'other-molecule' && result.otherName && <> (Tvoje ime opisuje {result.otherName}.)</>}
        </p>
      )}
      <details className="small" style={{ marginTop: 12 }}>
        <summary>Pravila poimenovanja</summary>
        <ol className="steps">
          <li>Izberi glavno verigo: najdaljšo verigo ogljikovih atomov (pri alkenih in alkinih mora vsebovati večkratno vez).</li>
          <li>Verigo oštevilči tako, da dobi večkratna vez najnižjo številko, nato skupine (substituenti) najnižje številke.</li>
          <li>Skupine (metil, etil, propil, izopropil …) zapiši po abecedi; enake združi s predponami di-, tri-, tetra-.</li>
          <li>Osnova imena pove število C atomov (met-, et-, prop-, but-, pent-, heks- …), končnica vrsto vezi: -an, -en, -in.</li>
        </ol>
      </details>
    </section>
  )
}

const REACTANT_PRESETS = [
  { label: 'eten', name: 'eten' },
  { label: 'propen', name: 'propen' },
  { label: 'but-1-en', name: 'but-1-en' },
  { label: 'but-2-en', name: 'but-2-en' },
  { label: '2-metilpropen', name: '2-metilprop-1-en' },
  { label: 'etin', name: 'etin' },
  { label: 'propin', name: 'propin' },
  { label: 'metan', name: 'metan' },
  { label: 'propan', name: 'propan' },
  { label: '2-metilbutan', name: '2-metilbutan' },
  { label: '2-bromobutan', name: '2-bromobutan' },
  { label: 'etanol', name: 'etanol' },
  { label: 'butan-2-ol', name: 'butan-2-ol' },
]

const rationalOf = (skeleton) => rationalFormula(withHydrogens(skeleton)) ?? formulaOf(skeleton)

function ReactionsTab() {
  const [reactantName, setReactantName] = useState('propen')
  const [kind, setKind] = useState('adicija')
  const [reagent, setReagent] = useState('HBr')
  const parsed = parseOrganicName(reactantName)
  const reactant = parsed?.skeleton
  const cls = reactant ? hydrocarbonClass(reactant) : null

  let reaction = null
  if (reactant) {
    if (kind === 'adicija') reaction = addition(reactant, reagent)
    else if (kind === 'substitucija') reaction = substitution(reactant, reagent === 'Br2' ? 'Br2' : 'Cl2')
    else reaction = elimination(reactant)
  }
  const why =
    !reactant
      ? 'Imena ne razumem.'
      : kind === 'adicija'
        ? 'Adicija poteče na dvojni ali trojni vezi (alkeni, alkini).'
        : kind === 'substitucija'
          ? 'Substitucija s halogenom na svetlobi je značilna za alkane.'
          : 'Eliminacija poteče iz halogenoalkanov ali alkoholov.'
  const reagentText = kind === 'adicija' ? reagent : kind === 'substitucija' ? (reagent === 'Br2' ? 'Br2' : 'Cl2') : null

  return (
    <section className="card">
      <div className="row">
        <select className="field" value="" onChange={(e) => e.target.value && setReactantName(e.target.value)} aria-label="Izberi reaktant">
          <option value="">Izberi spojino …</option>
          {REACTANT_PRESETS.map((p) => (
            <option key={p.name} value={p.name}>
              {p.label}
            </option>
          ))}
        </select>
        <input className="field field--wide" value={reactantName} onChange={(e) => setReactantName(e.target.value)} aria-label="Ime reaktanta" />
        <div className="seg" role="radiogroup" aria-label="Vrsta reakcije">
          {['adicija', 'substitucija', 'eliminacija'].map((k) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} className={`seg__option${kind === k ? ' seg__option--active' : ''}`} onClick={() => setKind(k)}>
              {k}
            </button>
          ))}
        </div>
        {kind !== 'eliminacija' && (
          <select className="field" value={reagent} onChange={(e) => setReagent(e.target.value)} aria-label="Reagent">
            {(kind === 'adicija' ? ADDITION_REAGENTS : ADDITION_REAGENTS.filter((r) => r.id === 'Cl2' || r.id === 'Br2')).map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        )}
      </div>
      {reactant && (
        <p className="small muted" style={{ marginTop: 8 }}>
          Reaktant: {nameOrganic(reactant)?.name} ({cls ?? 'derivat ogljikovodika'}), {prettyFormula(rationalOf(reactant))}
        </p>
      )}
      {!reaction ? (
        <p className="feedback feedback--bad">Ta reakcija za izbrano spojino ne poteče. {why}</p>
      ) : (
        <>
          <p className="formula reaction__equation">
            {prettyFormula(rationalOf(reactant))}
            {reagentText && ` + ${prettyFormula(reagentText)}`} <span className="reaction__arrow">→{reaction.conditions && <small>{reaction.conditions}</small>}</span>{' '}
            {/* The equation shows the main product(s); a minor product of a mixture is in its own card. */}
            {reaction.products.filter((p) => p.major).map((p) => prettyFormula(rationalOf(p.skeleton))).join(' / ')}
            {reaction.byProduct && ` + ${prettyFormula(reaction.byProduct)}`}
          </p>
          <p className="feedback feedback--info">{reaction.explanation}</p>
          <div className="iso-grid">
            {reaction.products.map((p) => (
              <div key={canonicalCode(p.skeleton)} className={`iso-card${p.major ? ' iso-card--found' : ''}`}>
                <FormulaView analysis={analysisOf(p.skeleton)} />
                <p className="iso-card__name">
                  {p.name ?? '—'} {reaction.products.length > 1 && <span className="tag">{p.major ? 'glavni produkt' : 'stranski produkt'}</span>}
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

// Bond length and energy of carbon–carbon bonds (textbook averages; UN 2025, p. 109).
const CC_BONDS = [
  { bond: 'C–C', example: 'etan', length: 154, energy: 348 },
  { bond: 'C=C', example: 'eten', length: 134, energy: 614 },
  { bond: 'C≡C', example: 'etin', length: 120, energy: 839 },
]

function GeometryTab() {
  const [name, setName] = useState('eten')
  const [centre, setCentre] = useState(0)
  const parsed = parseOrganicName(name)
  const analysis = parsed ? analysisOf(parsed.skeleton) : null
  const carbons = analysis ? analysis.centres.filter((c) => analysis.graph.atoms[c.atom].symbol === 'C') : []
  const selected = carbons[Math.min(centre, carbons.length - 1)]

  return (
    <section className="card">
      <div className="row">
        {['etan', 'eten', 'etin', 'propen', 'but-2-in', '2-metilpropan'].map((n) => (
          <button key={n} type="button" className={`btn btn--small${name === n ? ' btn--primary' : ''}`} onClick={() => { setName(n); setCentre(0) }}>
            {n}
          </button>
        ))}
        <input className="field" value={name} onChange={(e) => { setName(e.target.value); setCentre(0) }} aria-label="Ime ogljikovodika" />
      </div>
      {!analysis ? (
        <p className="feedback feedback--bad">Imena ne razumem.</p>
      ) : (
        <div className="structure-row">
          <MolDiagram analysis={analysis} showLonePairs={false} highlight={selected?.atom ?? null} title="Strukturna formula" />
          {selected && (
            <div>
              <div className="row small" role="radiogroup" aria-label="Ogljikov atom">
                {carbons.map((c, i) => (
                  <button key={c.atom} type="button" role="radio" aria-checked={selected === c} className={`btn btn--small${selected === c ? ' btn--primary' : ''}`} onClick={() => setCentre(i)}>
                    C{i + 1}
                  </button>
                ))}
              </div>
              <ShapeView
                geometry={selected}
                centreSymbol="C"
                ligandSymbols={neighbours(analysis.graph, selected.atom).map((nb) => analysis.graph.atoms[nb.index].symbol)}
              />
            </div>
          )}
        </div>
      )}
      <table className="table" style={{ maxWidth: 520, marginTop: 12 }}>
        <thead>
          <tr>
            <th>Vez</th>
            <th>Primer</th>
            <th className="num">Dolžina (pm)</th>
            <th className="num">Energija (kJ/mol)</th>
            <th>Razporeditev okoli C</th>
          </tr>
        </thead>
        <tbody>
          {CC_BONDS.map((b, i) => (
            <tr key={b.bond}>
              <td>{b.bond}</td>
              <td>{b.example}</td>
              <td className="num">{b.length}</td>
              <td className="num">{b.energy}</td>
              <td>{['tetraedrična, 109,5°', 'trikotna planarna, 120°', 'linearna, 180°'][i]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small muted">Večkratna vez je krajša in močnejša od enojne, a ni dvakrat oz. trikrat močnejša.</p>
    </section>
  )
}

function OrganicPage() {
  const [tab, setTab] = useState('isomers')
  return (
    <PageShell
      title="Ogljikovodiki: izomeri, imena in reakcije"
      intro="Alkani, alkeni in alkini: poišči vse strukturne izomere, poimenuj jih po IUPAC, preizkusi adicijo, substitucijo in eliminacijo ter razišči kote med vezmi okoli ogljikovega atoma."
      curriculum="UN 2025, str. 108–109 (formule, vezi okoli C, vrste reakcij), str. 114–116 (ogljikovodiki, izomerija, IUPAC)"
    >
      <div className="seg" role="tablist" aria-label="Področje" style={{ marginTop: 12 }}>
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`seg__option${tab === t.id ? ' seg__option--active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'isomers' && <IsomersTab />}
      {tab === 'naming' && <NamingTab />}
      {tab === 'reactions' && <ReactionsTab />}
      {tab === 'geometry' && <GeometryTab />}
    </PageShell>
  )
}

export default OrganicPage
