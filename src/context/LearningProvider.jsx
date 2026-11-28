import { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import {
  deserializeLearning,
  initialLearningState,
  LEARNING_STORAGE_KEY,
  learningReducer,
  serializeLearning,
} from '../learning/learningState.ts'

const LearningContext = createContext(null)

// localStorage can throw (private mode, blocked storage); the app must work without it.
function readStorage() {
  try {
    return window.localStorage.getItem(LEARNING_STORAGE_KEY)
  } catch {
    return null
  }
}

function writeStorage(state) {
  try {
    window.localStorage.setItem(LEARNING_STORAGE_KEY, serializeLearning(state))
  } catch {
    // ignored: progress is simply not persisted this session
  }
}

const init = (override) => override ?? deserializeLearning(readStorage())

// App-wide settings (mode, formula type, tutorial) and progress of the gimnazija exercises.
// The reducer and (de)serialisation are pure and typed in learning/learningState.ts.
export function LearningProvider({ children, initialState }) {
  const [state, dispatch] = useReducer(learningReducer, initialState, init)

  useEffect(() => {
    writeStorage(state)
  }, [state])

  const value = useMemo(
    () => ({
      ...state,
      setMode: (mode) => dispatch({ type: 'SET_MODE', mode }),
      setFormulaType: (formulaType) => dispatch({ type: 'SET_FORMULA_TYPE', formulaType }),
      setTutorialDone: (done) => dispatch({ type: 'SET_TUTORIAL_DONE', done }),
      increment: (counter, by) => dispatch({ type: 'INCREMENT', counter, by }),
      isomerFound: (formula, code) => dispatch({ type: 'ISOMER_FOUND', formula, code }),
      completeMissions: (missions) => dispatch({ type: 'COMPLETE_MISSIONS', missions }),
      resetLearning: () => dispatch({ type: 'RESET' }),
    }),
    [state],
  )

  return <LearningContext.Provider value={value}>{children}</LearningContext.Provider>
}

// eslint-disable-next-line react/only-export-components -- hook belongs with its provider
export function useLearning() {
  const value = useContext(LearningContext)
  // Outside a provider (isolated component previews) fall back to read-only defaults.
  return value ?? { ...initialLearningState, setMode() {}, setFormulaType() {}, setTutorialDone() {}, increment() {}, isomerFound() {}, completeMissions() {}, resetLearning() {} }
}
