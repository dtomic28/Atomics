// Learner progress outside the sandbox (balancing, stoichiometry, naming, isomers, quizzes) and
// app-wide settings. Kept separate from the sandbox game state (gameReducer.js) so the original
// 8th-grade game and its save format stay untouched; it is persisted under its own key.

export type GameMode = 'free' | 'challenge'
export type FormulaType = 'molecular' | 'rational' | 'structural' | 'skeletal'

/** Counters that missions read. Every key is a kind of solved exercise. */
export interface Counters {
  readonly balanced: number
  readonly stoich: number
  readonly named: number
  readonly oxidation: number
  readonly isomerNamed: number
  readonly quizCorrect: number
  readonly reactions: number
}

export interface LearningState {
  readonly mode: GameMode
  readonly formulaType: FormulaType
  readonly tutorialDone: boolean
  readonly counters: Counters
  /** Molecular formula (e.g. "C5H12") → canonical codes of the isomers the learner has found. */
  readonly isomersFound: Readonly<Record<string, readonly string[]>>
  /** Ids of missions already completed (rewarded once). */
  readonly completedMissions: readonly string[]
  /** Points from completed missions. */
  readonly points: number
}

export type CounterKey = keyof Counters

export type LearningAction =
  | { readonly type: 'SET_MODE'; readonly mode: GameMode }
  | { readonly type: 'SET_FORMULA_TYPE'; readonly formulaType: FormulaType }
  | { readonly type: 'SET_TUTORIAL_DONE'; readonly done: boolean }
  | { readonly type: 'INCREMENT'; readonly counter: CounterKey; readonly by?: number }
  | { readonly type: 'ISOMER_FOUND'; readonly formula: string; readonly code: string }
  | { readonly type: 'COMPLETE_MISSIONS'; readonly missions: readonly { id: string; points: number }[] }
  | { readonly type: 'RESET' }

export const EMPTY_COUNTERS: Counters = {
  balanced: 0,
  stoich: 0,
  named: 0,
  oxidation: 0,
  isomerNamed: 0,
  quizCorrect: 0,
  reactions: 0,
}

export const initialLearningState: LearningState = {
  mode: 'challenge',
  formulaType: 'structural',
  tutorialDone: false,
  counters: EMPTY_COUNTERS,
  isomersFound: {},
  completedMissions: [],
  points: 0,
}

export function learningReducer(state: LearningState, action: LearningAction): LearningState {
  switch (action.type) {
    case 'SET_MODE':
      return state.mode === action.mode ? state : { ...state, mode: action.mode }
    case 'SET_FORMULA_TYPE':
      return state.formulaType === action.formulaType ? state : { ...state, formulaType: action.formulaType }
    case 'SET_TUTORIAL_DONE':
      return state.tutorialDone === action.done ? state : { ...state, tutorialDone: action.done }
    case 'INCREMENT':
      return {
        ...state,
        counters: { ...state.counters, [action.counter]: state.counters[action.counter] + (action.by ?? 1) },
      }
    case 'ISOMER_FOUND': {
      const found = state.isomersFound[action.formula] ?? []
      if (found.includes(action.code)) return state
      return { ...state, isomersFound: { ...state.isomersFound, [action.formula]: [...found, action.code] } }
    }
    case 'COMPLETE_MISSIONS': {
      const fresh = action.missions.filter((m) => !state.completedMissions.includes(m.id))
      if (fresh.length === 0) return state
      return {
        ...state,
        completedMissions: [...state.completedMissions, ...fresh.map((m) => m.id)],
        points: state.points + fresh.reduce((sum, m) => sum + m.points, 0),
      }
    }
    case 'RESET':
      // Settings survive a progress reset; only learning progress is cleared.
      return { ...initialLearningState, mode: state.mode, formulaType: state.formulaType, tutorialDone: state.tutorialDone }
  }
}

export const LEARNING_STORAGE_KEY = 'atomics:gimnazija'
const LEARNING_VERSION = 1

export function serializeLearning(state: LearningState): string {
  return JSON.stringify({ version: LEARNING_VERSION, ...state })
}

const MODES: readonly GameMode[] = ['free', 'challenge']
const FORMULA_TYPES: readonly FormulaType[] = ['molecular', 'rational', 'structural', 'skeletal']
const isCount = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0
const isStringArray = (x: unknown): x is string[] => Array.isArray(x) && x.every((s) => typeof s === 'string')

/** Restores a saved state field by field; anything malformed falls back to the default. */
export function deserializeLearning(raw: string | null): LearningState {
  if (!raw) return initialLearningState
  let data: Record<string, unknown>
  try {
    data = JSON.parse(raw) as Record<string, unknown>
  } catch {
    return initialLearningState
  }
  if (!data || data.version !== LEARNING_VERSION) return initialLearningState

  const savedCounters = (data.counters ?? {}) as Record<string, unknown>
  const counters = Object.fromEntries(
    (Object.keys(EMPTY_COUNTERS) as CounterKey[]).map((key) => [key, isCount(savedCounters[key]) ? savedCounters[key] : 0]),
  ) as unknown as Counters

  const isomersFound: Record<string, string[]> = {}
  for (const [formula, codes] of Object.entries((data.isomersFound ?? {}) as Record<string, unknown>)) {
    if (isStringArray(codes)) isomersFound[formula] = [...new Set(codes)]
  }

  return {
    mode: MODES.includes(data.mode as GameMode) ? (data.mode as GameMode) : initialLearningState.mode,
    formulaType: FORMULA_TYPES.includes(data.formulaType as FormulaType)
      ? (data.formulaType as FormulaType)
      : initialLearningState.formulaType,
    tutorialDone: data.tutorialDone === true,
    counters,
    isomersFound,
    completedMissions: isStringArray(data.completedMissions) ? data.completedMissions : [],
    points: isCount(data.points) ? data.points : 0,
  }
}
