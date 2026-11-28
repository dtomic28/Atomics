import { useState } from 'react'
import PageShell from '../components/PageShell.jsx'
import { useLearning } from '../context/LearningProvider.jsx'
import { BINARY_COMPOUNDS, OXIDATION_EXERCISES } from '../chem/inorganic/compounds.ts'
import { checkBinaryName, formulaFromName, nameBinary } from '../chem/inorganic/naming.ts'
import { formatOxidation, oxidationNumbers } from '../chem/inorganic/oxidation.ts'
import { parseFormula, prettyFormula } from '../chem/formula.ts'

const MODES = [
  { id: 'name', label: 'Formula → ime' },
  { id: 'formula', label: 'Ime → formula' },
  { id: 'oxidation', label: 'Oksidacijska števila' },
]

// Fixed "shuffled" order without Math.random in render: visit index i·step mod n, where step is
// coprime with n, so every exercise appears once per round and groups are mixed.
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b))
function shuffled(list, seed) {
  const n = list.length
  let step = (seed * 7 + 5) % n || 1
  while (gcd(step, n) !== 1) step++
  return list.map((_, i) => list[(i * step) % n])
}

function NameExercise() {
  const { increment } = useLearning()
  const [group, setGroup] = useState('')
  const [index, setIndex] = useState(0)
  const [input, setInput] = useState('')
  const [result, setResult] = useState(null)
  const pool = shuffled(BINARY_COMPOUNDS.filter((c) => !group || c.group === group), 3)
  const compound = pool[index % pool.length]
  const expected = nameBinary(compound.formula)

  const next = () => {
    setIndex((i) => i + 1)
    setInput('')
    setResult(null)
  }
  return (
    <section className="card">
      <div className="row">
        <select className="field" value={group} onChange={(e) => { setGroup(e.target.value); setIndex(0); setResult(null) }} aria-label="Skupina spojin">
          <option value="">Vse binarne spojine</option>
          {[...new Set(BINARY_COMPOUNDS.map((c) => c.group))].map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>
      <p className="formula" style={{ fontSize: '2.2rem', margin: '14px 0' }}>
        {prettyFormula(compound.formula)}
      </p>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          const check = checkBinaryName(compound.formula, input)
          setResult(check)
          if (check.ok && !result?.ok) increment('named')
        }}
      >
        <input className="field field--wide" value={input} onChange={(e) => setInput(e.target.value)} placeholder="npr. železov(III) oksid ali diželezov trioksid" aria-label="Ime spojine" />
        <button type="submit" className="btn btn--primary">
          Preveri
        </button>
        <button type="button" className="btn" onClick={() => setResult({ ok: false, shown: true, message: `${expected.name}${expected.stock && expected.stock !== expected.name ? ` ali ${expected.stock}` : ''}${expected.multiplicative !== expected.name ? ` (z množilnimi predponami: ${expected.multiplicative})` : ''}` })}>
          Pokaži ime
        </button>
        <button type="button" className="btn" onClick={next}>
          Naslednja
        </button>
      </form>
      {result && <p className={`feedback ${result.ok ? 'feedback--ok' : result.shown ? 'feedback--info' : 'feedback--bad'}`} role="status">{result.message}</p>}
    </section>
  )
}

function FormulaExercise() {
  const { increment } = useLearning()
  const [index, setIndex] = useState(0)
  const [input, setInput] = useState('')
  const [result, setResult] = useState(null)
  const pool = shuffled(BINARY_COMPOUNDS, 5)
  const compound = nameBinary(pool[index % pool.length].formula)
  // Ask with the Stock name for metals and the multiplicative one for molecular compounds.
  const question = compound.name

  const check = (e) => {
    e.preventDefault()
    let typed
    try {
      typed = parseFormula(input.trim())
    } catch (error) {
      setResult({ ok: false, message: error.message })
      return
    }
    const target = parseFormula(compound.formula)
    const same = JSON.stringify(Object.entries(typed.counts).sort()) === JSON.stringify(Object.entries(target.counts).sort())
    setResult({ ok: same, message: same ? 'Pravilno!' : `Ni pravilno. Pomoč: iz oksidacijskih števil izračunaj razmerje atomov, da je vsota 0. Pravilno: ${prettyFormula(compound.formula)}` })
    if (same && !result?.ok) increment('named')
  }
  return (
    <section className="card">
      <p style={{ fontSize: '1.5rem', margin: '10px 0' }}>
        <strong>{question}</strong>
      </p>
      <form className="row" onSubmit={check}>
        <input className="field" value={input} onChange={(e) => setInput(e.target.value)} placeholder="npr. Fe2O3" aria-label="Formula" />
        <button type="submit" className="btn btn--primary">
          Preveri
        </button>
        <button type="button" className="btn" onClick={() => { setIndex((i) => i + 1); setInput(''); setResult(null) }}>
          Naslednja
        </button>
      </form>
      {result && <p className={`feedback ${result.ok ? 'feedback--ok' : 'feedback--bad'}`} role="status">{result.message}</p>}
      <NameToFormula />
    </section>
  )
}

function NameToFormula() {
  const [text, setText] = useState('svinčev(IV) oksid')
  const formula = formulaFromName(text)
  return (
    <div style={{ marginTop: 18 }}>
      <h3>Pretvornik imena v formulo</h3>
      <input className="field field--wide" value={text} onChange={(e) => setText(e.target.value)} aria-label="Ime binarne spojine" />
      <p className="formula" style={{ fontSize: '1.3rem' }}>
        {formula ? prettyFormula(formula) : <span className="muted small">Imena ne prepoznam (primer: železov(III) oksid, didušikov tetraoksid).</span>}
      </p>
    </div>
  )
}

function OxidationExercise() {
  const { increment } = useLearning()
  const [index, setIndex] = useState(0)
  const [inputs, setInputs] = useState({})
  const [checked, setChecked] = useState(null)
  const [showSteps, setShowSteps] = useState(false)
  const species = OXIDATION_EXERCISES[index % OXIDATION_EXERCISES.length]
  const result = oxidationNumbers(species)
  const symbols = Object.keys(parseFormula(species).counts)

  const normalise = (v) => v.replace(/\s/g, '').replace('−', '-').replace(/^\+/, '')
  const check = (e) => {
    e.preventDefault()
    const marks = Object.fromEntries(symbols.map((s) => [s, normalise(inputs[s] ?? '') === normalise(formatOxidation(result.numbers[s]))]))
    setChecked(marks)
    if (Object.values(marks).every(Boolean) && !showSteps) increment('oxidation')
  }
  return (
    <section className="card">
      <p className="formula" style={{ fontSize: '2.2rem', margin: '10px 0' }}>
        {prettyFormula(species)}
      </p>
      <form className="row" onSubmit={check}>
        {symbols.map((s) => (
          <label key={s} className="row">
            <strong>{s}:</strong>
            <input
              className="field"
              style={{ width: 80 }}
              value={inputs[s] ?? ''}
              onChange={(e) => setInputs((prev) => ({ ...prev, [s]: e.target.value }))}
              aria-label={`Oksidacijsko število ${s}`}
              placeholder="+2"
            />
            {checked && <span className={checked[s] ? 'good' : 'bad'}>{checked[s] ? '✓' : '✗'}</span>}
          </label>
        ))}
        <button type="submit" className="btn btn--primary">
          Preveri
        </button>
        <button type="button" className="btn" onClick={() => setShowSteps((v) => !v)}>
          {showSteps ? 'Skrij postopek' : 'Pokaži postopek'}
        </button>
        <button type="button" className="btn" onClick={() => { setIndex((i) => i + 1); setInputs({}); setChecked(null); setShowSteps(false) }}>
          Naslednja
        </button>
      </form>
      {checked && Object.values(checked).every(Boolean) && <p className="feedback feedback--ok">Pravilno! Vsota oksidacijskih števil je enaka naboju delca ({result.charge}).</p>}
      {showSteps && (
        <ol className="steps">
          {result.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}
      <p className="small muted" style={{ marginTop: 8 }}>
        Pri povprečnih vrednostih vpiši ulomek, npr. +8/3 (Fe v Fe₃O₄).
      </p>
    </section>
  )
}

function NamesPage() {
  const [mode, setMode] = useState('name')
  return (
    <PageShell
      title="Imena spojin in oksidacijska števila"
      intro="Binarne spojine poimenujemo z množilnimi predponami (didušikov tetraoksid) ali z oksidacijskim številom po Stockovem sistemu (železov(III) oksid). Kovine z enim samim oksidacijskim številom (Na, K, Mg, Ca, Al, Zn, Ag …) pišemo brez rimske številke."
      curriculum="UN 2025, str. 45–48 (IUPAC nomenklatura binarnih spojin, oksidacijsko število)"
    >
      <div className="seg" role="tablist" aria-label="Vaja" style={{ marginTop: 12 }}>
        {MODES.map((m) => (
          <button key={m.id} type="button" role="tab" aria-selected={mode === m.id} className={`seg__option${mode === m.id ? ' seg__option--active' : ''}`} onClick={() => setMode(m.id)}>
            {m.label}
          </button>
        ))}
      </div>
      {mode === 'name' && <NameExercise />}
      {mode === 'formula' && <FormulaExercise />}
      {mode === 'oxidation' && <OxidationExercise />}
      <section className="card small">
        <h2>Pravila poimenovanja</h2>
        <ol className="steps">
          <li>Najprej zapišemo manj elektronegativni element (kovino) s pridevnikom na -ov/-ev: natrijev, železov, dušikov.</li>
          <li>Drugi element dobi končnico -id: oksid, klorid, sulfid, nitrid, fluorid, bromid, jodid, hidrid, karbid, fosfid.</li>
          <li>Množilne predpone: di, tri, tetra, penta, heksa, hepta, okta, nona, deka; »mono« običajno izpustimo.</li>
          <li>Stockov sistem: oksidacijsko število kovine zapišemo z rimsko številko v oklepaju takoj za pridevnikom: bakrov(II) oksid.</li>
          <li>Oksidacijska števila: element 0, F −1, kovine 1. skupine +1, 2. skupine +2, H +1 (s kovinami −1), O −2 (v peroksidih −1); vsota je enaka naboju delca.</li>
        </ol>
      </section>
    </PageShell>
  )
}

export default NamesPage
