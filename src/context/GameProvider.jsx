import { useEffect, useMemo, useReducer } from 'react'
import {
  atoms,
  combine,
  countsInProgress,
  explainRejection,
  getSubstance,
  isCatalyst,
  isFragment,
  labMechanics,
  react,
  reagents,
  TOTAL_SUBSTANCES,
} from '../logic/gameData.js'
import { clearState, loadState, saveState } from '../logic/persistence.js'
import { approximatePH } from '../chem/indicator.ts'
import { placeProducts } from '../logic/placeProducts.js'
import { moleculeExtent } from '../logic/structures.js'
import { GameContext } from './GameContext.js'
import { ActionTypes, createGameReducer, createInitialState, progressOf } from './gameReducer.js'

const gameReducer = createGameReducer({
  combine,
  react,
  atoms,
  unlockable: reagents.map((r) => r.id),
  isFragment,
  isCatalyst,
  isIndicator: (id) => getSubstance(id)?.kind === 'indicator',
  pHOf: (id) => approximatePH(id, getSubstance(id)?.acidBase),
  explainRejection,
  maxTemperature: labMechanics.temperatureRange[1],
  placeProducts: (params) => placeProducts({ ...params, extentOf: moleculeExtent }),
})

// localStorage je lahko nedosegljiv (zasebni način, testi brez brskalnika).
function getStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined
  } catch {
    return undefined
  }
}

const persistenceDeps = {
  initialState: createInitialState(atoms),
  exists: (id) => getSubstance(id) != null,
  isFragment,
}

// Ob zagonu nadaljujemo shranjeno igro (US8), sicer začnemo znova.
function initState(initialState) {
  return initialState ?? loadState(getStorage(), persistenceDeps) ?? createInitialState(atoms)
}

// Globalno stanje igre: atomi na platnu, inventar in odkritja.
// Stanje se ob vsaki spremembi shrani v localStorage, zato se ohrani po osvežitvi strani.
function GameProvider({ children, initialState }) {
  const [state, dispatch] = useReducer(gameReducer, initialState, initState)

  useEffect(() => {
    saveState(getStorage(), state)
  }, [state])

  const value = useMemo(() => {
    const actions = {
      addToCanvas: (substanceId, x, y) =>
        dispatch({ type: ActionTypes.ADD_TO_CANVAS, substanceId, x, y, at: Date.now() }),
      moveOnCanvas: (id, x, y) => dispatch({ type: ActionTypes.MOVE_ON_CANVAS, id, x, y }),
      removeFromCanvas: (id) => dispatch({ type: ActionTypes.REMOVE_FROM_CANVAS, id }),
      clearCanvas: () => dispatch({ type: ActionTypes.CLEAR_CANVAS }),
      combineOnCanvas: (sourceId, targetId, bounds) =>
        dispatch({ type: ActionTypes.COMBINE, sourceId, targetId, bounds, at: Date.now() }),
      dismissResult: () => dispatch({ type: ActionTypes.DISMISS_RESULT }),
      unlockAtom: (symbol) => dispatch({ type: ActionTypes.UNLOCK_ATOM, symbol }),
      setUnlockAll: (value) => dispatch({ type: ActionTypes.SET_UNLOCK_ALL, value }),
      setTemperature: (temperature) => dispatch({ type: ActionTypes.SET_TEMPERATURE, temperature, at: Date.now() }),
      setLight: (light) => dispatch({ type: ActionTypes.SET_LIGHT, light, at: Date.now() }),
      // Začni znova: izbriše shranjen napredek in vrne igro na začetek.
      reset: () => {
        clearState(getStorage())
        dispatch({ type: ActionTypes.RESET })
      },
    }

    return {
      ...state,
      ...actions,
      // Odkrite stabilne snovi s polnimi podatki (id, formula, name ...) za <Sidebar discovered={...} />
      discoveredSubstances: state.discoveries
        .filter((d) => !isFragment(d.id))
        .map((d) => getSubstance(d.id)),
      // Odkriti fragmenti (OH, CH₃ ...) za mini infoboks
      discoveredFragments: state.discoveries
        .filter((d) => isFragment(d.id))
        .map((d) => getSubstance(d.id)),
      progress: {
        discovered: progressOf(state.discoveries, countsInProgress),
        total: TOTAL_SUBSTANCES,
      },
      isUnlocked: (id) => state.inventory.includes(id),
      getSubstance,
      isFragment,
      isCatalyst,
      explainRejection,
      labMechanics,
      reagents,
    }
  }, [state])

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

export default GameProvider
