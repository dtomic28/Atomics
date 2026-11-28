import { useState } from 'react'
import PageShell from '../components/PageShell.jsx'
import { useLearning } from '../context/LearningProvider.jsx'
import { requireElement } from '../chem/elements.ts'
import { molarMass, parseFormula, prettyFormula } from '../chem/formula.ts'
import { formatNumber } from '../chem/numberFormat.ts'
import { STOICH_REACTIONS } from '../chem/reactions.ts'
import { balanced, moleRatioParts } from '../chem/stoichiometry.ts'
import { formatBalanced } from '../chem/balance.ts'

const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b))
import { checkAnswer, generateTask, randomTask } from '../chem/taskGenerator.ts'

const KIND_LABELS = {
  'amount-ratio': 'množinsko razmerje',
  'mass-to-mass': 'masa → masa',
  'mass-to-gas': 'masa → prostornina plina',
  'gas-to-mass': 'prostornina plina → masa',
  heat: 'reakcijska toplota',
  'temperature-change': 'temperaturna sprememba',
  'solution-temperature-change': 'temperaturna sprememba raztopine',
  'gas-over-water': 'plin, zbran nad vodo',
}

const newSeed = () => Math.floor(Math.random() * 2 ** 31)

function TaskCard({ task, onSolved, onNext }) {
  const [input, setInput] = useState('')
  const [result, setResult] = useState(null)
  const [showSteps, setShowSteps] = useState(false)
  const [attempts, setAttempts] = useState(0)

  const submit = (event) => {
    event.preventDefault()
    const outcome = checkAnswer(task, input)
    setResult(outcome)
    if (outcome.status === 'invalid') return
    setAttempts((a) => a + 1)
    // Counts toward missions only when solved before the worked solution was opened.
    if (outcome.status === 'correct' && !showSteps) onSolved()
  }

  return (
    <section className="card">
      <div className="row">
        <span className="tag">{KIND_LABELS[task.kind]}</span>
        <span className="small muted">Naloga #{task.id.split('/').pop()}</span>
      </div>
      <h2 style={{ marginTop: 10 }}>{task.title}</h2>
      <p className="formula" style={{ fontSize: '1.3rem' }}>
        {task.equation}
        {task.over && <span className="small muted"> (pogoji: {task.over})</span>}
      </p>
      {task.ionicEquation && <p className="small">Ionska enačba: <span className="formula">{task.ionicEquation}</span></p>}
      <p className="small muted">{task.context}</p>
      <p style={{ marginTop: 12, fontSize: '1.05rem', lineHeight: 1.5 }}>{task.question}</p>
      {task.data.length > 0 && (
        <ul className="small muted">
          {task.data.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      <form className="row" onSubmit={submit} style={{ marginTop: 10 }}>
        <input
          className="field"
          inputMode="decimal"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          aria-label={`Odgovor v ${task.unit}`}
          placeholder="rezultat"
        />
        <span className="muted">{task.unit}</span>
        <button type="submit" className="btn btn--primary">
          Preveri
        </button>
        <button type="button" className="btn" onClick={() => setShowSteps((s) => !s)}>
          {showSteps ? 'Skrij rešitev' : 'Pokaži rešitev'}
        </button>
        <button type="button" className="btn" onClick={onNext}>
          Nova naloga
        </button>
      </form>
      {result && (
        <div
          role="status"
          className={`feedback ${result.status === 'correct' ? 'feedback--ok' : result.status === 'invalid' ? 'feedback--info' : 'feedback--bad'}`}
        >
          {result.message}
          {result.status === 'wrong' && result.hint && <div>Namig: {result.hint}</div>}
          {result.status === 'wrong' && !result.hint && attempts >= 2 && <div>Namig: preveri molske mase in enote, ali odpri rešitev.</div>}
        </div>
      )}
      {showSteps && (
        <ol className="steps">
          {task.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      )}
    </section>
  )
}

// Mr = Σ (number of atoms × Ar), shown term by term so the learner sees where the value comes from.
function MolarMassCalculator() {
  const [text, setText] = useState('CaCO3')
  // Parse first, render afterwards: errors are data here, not render failures.
  let result
  try {
    const parsed = parseFormula(text)
    result = {
      mass: molarMass(parsed),
      terms: Object.entries(parsed.counts).map(([symbol, n]) => ({ symbol, n, ar: requireElement(symbol).atomicMass })),
    }
  } catch (error) {
    result = { error: error.message }
  }
  const content = result.error ? (
    <p className="feedback feedback--bad">{result.error}</p>
  ) : (
    <>
      <p className="formula" style={{ fontSize: '1.2rem' }}>
        M({prettyFormula(text)}) = {formatNumber(result.mass, 5)} g/mol
      </p>
      <p className="small muted">
        M<sub>r</sub> = {result.terms.map((t) => `${t.n} · ${formatNumber(t.ar, 5)} (${t.symbol})`).join(' + ')}
      </p>
    </>
  )
  return (
    <section className="card">
      <h2>Molska masa</h2>
      <p className="small muted">
        Relativna molekulska masa M<sub>r</sub> je vsota relativnih atomskih mas A<sub>r</sub> vseh atomov v formuli;
        molska masa M ima enako številsko vrednost v g/mol.
      </p>
      <input className="field field--wide" value={text} onChange={(e) => setText(e.target.value)} aria-label="Formula" />
      {content}
    </section>
  )
}

function RatioReader() {
  const [reactionId, setReactionId] = useState(STOICH_REACTIONS[0].id)
  const reaction = STOICH_REACTIONS.find((r) => r.id === reactionId)
  const eq = balanced(reaction.equation)
  const species = [...eq.equation.reactants, ...eq.equation.products].map((s) => s.formula)
  const [pair, setPair] = useState([0, 1])
  const from = species[pair[0]] ?? species[0]
  const to = species[pair[1]] ?? species[1]
  const [a, b] = moleRatioParts(eq, from, to)
  // Show the ratio in lowest terms (2 : 2 → 1 : 1) next to the raw coefficients.
  const divisor = gcd(a, b)
  return (
    <section className="card">
      <h2>Množinska razmerja</h2>
      <select
        className="field field--wide"
        value={reactionId}
        onChange={(e) => {
          setReactionId(e.target.value)
          setPair([0, 1])
        }}
        aria-label="Reakcija"
      >
        {STOICH_REACTIONS.map((r) => (
          <option key={r.id} value={r.id}>
            {r.title}
          </option>
        ))}
      </select>
      <div className="row" style={{ marginTop: 10 }}>
        {[0, 1].map((slot) => (
          <select
            key={slot}
            className="field"
            value={pair[slot]}
            onChange={(e) => setPair((p) => p.map((v, i) => (i === slot ? Number(e.target.value) : v)))}
            aria-label={slot === 0 ? 'Prva snov' : 'Druga snov'}
          >
            {species.map((f, i) => (
              <option key={f} value={i}>
                {prettyFormula(f)}
              </option>
            ))}
          </select>
        ))}
      </div>
      <p className="formula" style={{ fontSize: '1.2rem', marginTop: 10 }}>
        n({prettyFormula(to)}) : n({prettyFormula(from)}) = {a / divisor} : {b / divisor}
      </p>
      <p className="small muted">
        Razmerje preberemo iz koeficientov urejene enačbe: {formatBalanced(eq.equation, eq.coefficients, prettyFormula)}
      </p>
    </section>
  )
}

function StoichiometryPage() {
  const { increment } = useLearning()
  const [reactionId, setReactionId] = useState('')
  const [kind, setKind] = useState('')
  const [task, setTask] = useState(() => randomTask(newSeed()))

  const reaction = STOICH_REACTIONS.find((r) => r.id === reactionId)
  const kinds = [...new Set((reaction ? [reaction] : STOICH_REACTIONS).flatMap((r) => r.tasks.map((t) => t.kind)))]

  const next = () => {
    const filter = { ...(reactionId ? { reactionId } : {}), ...(kind && kinds.includes(kind) ? { kind } : {}) }
    if (reaction && filter.kind) {
      const spec = reaction.tasks.find((t) => t.kind === filter.kind)
      setTask(generateTask(reaction, spec, newSeed()))
    } else setTask(randomTask(newSeed(), filter))
  }

  return (
    <PageShell
      title="Računske naloge: stehiometrija in energija"
      intro="Naloge nastajajo po predlogah iz reakcij, ki jih učni načrt predlaga za eksperimentalno delo. Vsaka naloga ima nove podatke, rešitev po korakih in namig, če narediš tipično napako."
      curriculum="UN 2025, str. 54 (množina snovi, molska masa, plini), str. 60 (množinska razmerja, entalpija), str. 62 (reakcije)"
    >
      <section className="card">
        <div className="row">
          <select className="field field--wide" value={reactionId} onChange={(e) => setReactionId(e.target.value)} aria-label="Reakcija">
            <option value="">Vse reakcije</option>
            {STOICH_REACTIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
          <select className="field" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Vrsta naloge">
            <option value="">Vse vrste nalog</option>
            {kinds.map((k) => (
              <option key={k} value={k}>
                {KIND_LABELS[k]}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn--primary" onClick={next}>
            Ustvari nalogo
          </button>
        </div>
      </section>
      <TaskCard key={task.id} task={task} onSolved={() => increment('stoich')} onNext={next} />
      <div className="grid-2">
        <MolarMassCalculator />
        <RatioReader />
      </div>
    </PageShell>
  )
}

export default StoichiometryPage
