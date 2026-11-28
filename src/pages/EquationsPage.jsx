import { useMemo, useState } from 'react'
import PageShell from '../components/PageShell.jsx'
import { useLearning } from '../context/LearningProvider.jsx'
import {
  balance,
  conservationRows,
  describeSystem,
  formatBalanced,
  isBalanced,
  isSmallest,
  parseEquation,
  unknownName,
} from '../chem/balance.ts'
import { EQUATION_EXERCISES } from '../chem/equationSets.ts'
import { prettyFormula } from '../chem/formula.ts'
import './EquationsPage.css'

// Exercises are static data, so they are parsed once instead of on every render.
const PARSED_EXERCISES = new Map(EQUATION_EXERCISES.map((e) => [e.id, parseEquation(e.equation)]))

const LEVELS = [
  { value: 'osnovna', label: 'Osnovna raven' },
  { value: 'napredna', label: 'Napredna raven' },
]

// Safe parse for the custom-equation field: returns { equation } or { error }.
function tryParse(text) {
  try {
    return { equation: parseEquation(text) }
  } catch (error) {
    return { error: error.message }
  }
}

// Per-element totals on each side for the learner's current coefficients: the core feedback,
// because it shows exactly which element is not conserved instead of a bare "wrong".
function sideTotals(equation, coefficients) {
  const n = equation.reactants.length
  return conservationRows(equation).map((row) => {
    let left = 0
    let right = 0
    row.counts.forEach((count, i) => {
      const c = coefficients[i] ?? 1
      if (i < n) left += count * c
      else right += count * c
    })
    return { label: row.label, left, right }
  })
}

function SpeciesInput({ index, species, value, onChange }) {
  return (
    <span className="eq__term">
      <input
        className="eq__coef"
        type="number"
        min="1"
        max="999"
        inputMode="numeric"
        aria-label={`Koeficient ${unknownName(index)} pred ${species.formula}`}
        placeholder="1"
        value={value}
        onChange={(event) => onChange(index, event.target.value)}
      />
      <span className="formula">{prettyFormula(species.formula)}</span>
    </span>
  )
}

function EquationEditor({ equation, exerciseId, onSolved }) {
  const count = equation.reactants.length + equation.products.length
  const [values, setValues] = useState(() => Array(count).fill(''))
  const [checked, setChecked] = useState(null)
  const [revealed, setRevealed] = useState(false)
  const solution = useMemo(() => balance(equation), [equation])

  const coefficients = values.map((v) => (v === '' ? 1 : Number(v)))
  const setValue = (i, v) => {
    setValues((prev) => prev.map((old, j) => (j === i ? v : old)))
    setChecked(null)
  }

  const check = () => {
    const ok = isBalanced(equation, coefficients)
    const smallest = ok && isSmallest(coefficients)
    setChecked({ ok, smallest, totals: sideTotals(equation, coefficients) })
    // Solved counts only once per exercise and only without looking at the solution.
    if (ok && smallest && !revealed) onSolved?.(exerciseId)
  }

  const n = equation.reactants.length
  return (
    <div>
      <div className="eq" aria-label="Enačba z vnosnimi polji za koeficiente">
        {equation.reactants.map((s, i) => (
          <span key={`r${i}`} className="eq__group">
            {i > 0 && <span className="eq__plus">+</span>}
            <SpeciesInput index={i} species={s} value={values[i]} onChange={setValue} />
          </span>
        ))}
        <span className="eq__arrow">→</span>
        {equation.products.map((s, i) => (
          <span key={`p${i}`} className="eq__group">
            {i > 0 && <span className="eq__plus">+</span>}
            <SpeciesInput index={i + n} species={s} value={values[i + n]} onChange={setValue} />
          </span>
        ))}
      </div>

      <div className="row" style={{ marginTop: 14 }}>
        <button type="button" className="btn btn--primary" onClick={check}>
          Preveri
        </button>
        <button type="button" className="btn" onClick={() => setRevealed((r) => !r)}>
          {revealed ? 'Skrij postopek' : 'Pokaži postopek (sistem enačb)'}
        </button>
        <span className="muted small">Prazno polje pomeni koeficient 1.</span>
      </div>

      {checked && (
        <div className={`feedback ${checked.ok && checked.smallest ? 'feedback--ok' : 'feedback--bad'}`} role="status">
          {checked.ok && checked.smallest && 'Pravilno! Enačba je urejena z najmanjšimi celimi koeficienti.'}
          {checked.ok && !checked.smallest &&
            'Atomi se ohranjajo, a koeficienti niso najmanjši: deli jih z njihovim največjim skupnim deliteljem.'}
          {!checked.ok && 'Enačba še ni urejena. Poglej, katerih atomov (ali naboja) ni enako na obeh straneh:'}
        </div>
      )}

      {checked && (
        <table className="table eq__totals">
          <thead>
            <tr>
              <th>Element</th>
              <th className="num">Levo</th>
              <th className="num">Desno</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {checked.totals.map((row) => (
              <tr key={row.label}>
                <td>{row.label === 'naboj' ? 'naboj' : row.label}</td>
                <td className="num">{row.left}</td>
                <td className="num">{row.right}</td>
                <td className={row.left === row.right ? 'good' : 'bad'}>{row.left === row.right ? '✓' : '✗'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {revealed && <Solution equation={equation} solution={solution} />}
    </div>
  )
}

function Solution({ equation, solution }) {
  const rows = solution.rows ?? conservationRows(equation)
  const species = [...equation.reactants, ...equation.products]
  return (
    <div className="eq__solution">
      <h3>Postopek s sistemom linearnih enačb</h3>
      <p className="small muted">
        Koeficiente označimo s črkami ({species.map((s, i) => `${unknownName(i)} pred ${prettyFormula(s.formula)}`).join(', ')}).
        Za vsak element zapišemo, da je atomov levo enako kot desno
        {rows.some((r) => r.label === 'naboj') ? ', pri ionski enačbi pa se ohranja tudi naboj' : ''}:
      </p>
      <pre className="eq__system">{describeSystem(equation, rows).join('\n')}</pre>
      {solution.ok ? (
        <>
          <p className="small">
            Sistem ima eno samo neodvisno rešitev (do večkratnika natančno). Eno neznanko izberemo, ostale izrazimo z
            njo in rešitev pomnožimo, da so vsi koeficienti najmanjša cela števila:
          </p>
          <p className="eq__answer">
            {solution.coefficients.map((c, i) => `${unknownName(i)} = ${c}`).join(', ')}
          </p>
          <p className="formula eq__answer">{formatBalanced(solution.equation, solution.coefficients, prettyFormula)}</p>
        </>
      ) : (
        <p className="feedback feedback--bad">{solution.message}</p>
      )}
    </div>
  )
}

function EquationsPage() {
  const { increment } = useLearning()
  const [level, setLevel] = useState('osnovna')
  const exercises = EQUATION_EXERCISES.filter((e) => e.level === level)
  const [exerciseId, setExerciseId] = useState(exercises[0]?.id)
  const [solvedIds, setSolvedIds] = useState([])
  const [custom, setCustom] = useState('')
  const [customEquation, setCustomEquation] = useState(null)

  const exercise = EQUATION_EXERCISES.find((e) => e.id === exerciseId) ?? exercises[0]
  const equation = PARSED_EXERCISES.get(exercise.id)

  const chooseLevel = (value) => {
    setLevel(value)
    setExerciseId(EQUATION_EXERCISES.find((e) => e.level === value)?.id)
  }
  // Next unsolved exercise after the current one (wrapping around), so "Naslednja" never repeats
  // a solved equation while unsolved ones remain.
  const nextExercise = () => {
    const start = exercises.findIndex((e) => e.id === exercise.id)
    const ordered = [...exercises.slice(start + 1), ...exercises.slice(0, start + 1)]
    setExerciseId((ordered.find((e) => !solvedIds.includes(e.id)) ?? ordered[0]).id)
  }
  const handleSolved = (id) => {
    if (solvedIds.includes(id)) return
    setSolvedIds((prev) => [...prev, id])
    increment('balanced')
  }

  const parsedCustom = customEquation ? tryParse(customEquation) : null

  return (
    <PageShell
      title="Urejanje enačb kemijskih reakcij"
      intro="Vpiši koeficiente pred formule. Število atomov vsakega elementa (pri ionskih enačbah tudi naboj) mora biti na obeh straneh enako. Formul ne smeš spreminjati."
      curriculum="UN 2025, str. 60 (urejene enačbe, množinska razmerja), str. 62 (predlogi reakcij)"
    >
      <section className="card">
        <div className="row">
          <div className="seg" role="radiogroup" aria-label="Raven">
            {LEVELS.map((l) => (
              <button
                key={l.value}
                type="button"
                role="radio"
                aria-checked={level === l.value}
                className={`seg__option${level === l.value ? ' seg__option--active' : ''}`}
                onClick={() => chooseLevel(l.value)}
              >
                {l.label}
              </button>
            ))}
          </div>
          <select
            className="field field--wide"
            aria-label="Izberi enačbo"
            value={exercise.id}
            onChange={(event) => setExerciseId(event.target.value)}
          >
            {exercises.map((e) => (
              <option key={e.id} value={e.id}>
                {solvedIds.includes(e.id) ? '✓ ' : ''}
                {e.label}
              </option>
            ))}
          </select>
          <button type="button" className="btn" onClick={nextExercise}>
            Naslednja nerešena
          </button>
        </div>
        <h2 style={{ marginTop: 16 }}>{exercise.label}</h2>
        <EquationEditor key={exercise.id} equation={equation} exerciseId={exercise.id} onSolved={handleSolved} />
        <p className="small muted" style={{ marginTop: 12 }}>
          Rešenih brez pomoči v tej seji: {solvedIds.length}
        </p>
      </section>

      <section className="card">
        <h2>Lastna enačba</h2>
        <p className="small muted">
          Zapiši reaktante in produkte, npr. <code>Al + O2 -&gt; Al2O3</code> ali ionsko <code>Fe^3+ + OH- -&gt; Fe(OH)3</code>.
          Naboj zapiši s strešico (<code>Fe^3+</code>), ker je <code>Fe3+</code> dvoumen zapis.
        </p>
        <form
          className="row"
          onSubmit={(event) => {
            event.preventDefault()
            setCustomEquation(custom)
          }}
        >
          <input
            className="field field--wide"
            value={custom}
            onChange={(event) => setCustom(event.target.value)}
            placeholder="npr. C3H8 + O2 -> CO2 + H2O"
            aria-label="Lastna enačba"
          />
          <button type="submit" className="btn btn--primary">
            Uredi
          </button>
        </form>
        {parsedCustom?.error && <p className="feedback feedback--bad">{parsedCustom.error}</p>}
        {parsedCustom?.equation && (
          <EquationEditor key={customEquation} equation={parsedCustom.equation} exerciseId={null} />
        )}
      </section>
    </PageShell>
  )
}

export default EquationsPage
