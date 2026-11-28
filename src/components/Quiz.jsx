import { useState } from 'react'
import { useLearning } from '../context/LearningProvider.jsx'
import { quizFor } from '../learning/quiz.ts'
import { analyzeMolecule } from '../chem/structure/analysis.ts'
import { fromSandboxStructure } from '../chem/structure/molGraph.ts'
import structures from '../data/structures.json'
import './Quiz.css'

const analyses = new Map()
function analysisFor(id) {
  if (!structures[id]) return null
  if (!analyses.has(id)) {
    try {
      analyses.set(id, analyzeMolecule(fromSandboxStructure(structures[id])))
    } catch {
      analyses.set(id, null)
    }
  }
  return analyses.get(id)
}

/**
 * One quick question after a discovery. Only the first answer counts towards the quiz mission,
 * so guessing through the options earns nothing.
 */
function Quiz({ substance }) {
  const { increment } = useLearning()
  const [picked, setPicked] = useState(null)
  const q = quizFor(substance, analysisFor(substance.id))
  if (!q) return null

  const choose = (index) => {
    if (picked !== null) return
    setPicked(index)
    if (index === q.answer) increment('quizCorrect')
  }
  return (
    <div className="quiz" role="group" aria-label="Hitro vprašanje">
      <p className="quiz__label">Hitro vprašanje</p>
      <p className="quiz__prompt">{q.prompt}</p>
      <div className="quiz__options">
        {q.options.map((option, i) => {
          const state = picked === null ? '' : i === q.answer ? ' quiz__option--right' : i === picked ? ' quiz__option--wrong' : ''
          return (
            <button key={option} type="button" className={`quiz__option${state}`} onClick={() => choose(i)} disabled={picked !== null && i !== picked && i !== q.answer}>
              {option}
            </button>
          )
        })}
      </div>
      {picked !== null && (
        <p className="quiz__explanation" role="status">
          {picked === q.answer ? 'Pravilno! ' : 'Ni pravilno. '}
          {q.explanation}
        </p>
      )}
    </div>
  )
}

export default Quiz
