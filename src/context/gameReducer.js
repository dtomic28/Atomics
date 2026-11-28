// Čisti reducer globalnega stanja igre (brez Reacta), da ga lahko testiramo.
//
// Stanje:
//   canvas       – elementi na platnu: { id, substanceId, x, y }
//                  (substanceId je simbol atoma, npr. 'H', ali ID snovi, npr. 'H2O')
//   inventory    – ID-ji, ki jih učenec lahko vleče na platno (odklenjeni atomi, reagenti s police
//                  in odkrite snovi; fragmenti, npr. OH, CH₃, sem ne spadajo – obstajajo samo na platnu)
//   discoveries  – odkrite snovi in fragmenti po vrsti: { id, discoveredAt }
//   lab          – laboratorijski pogoji: { temperature (°C), light (svetilka) }
//   pending      – pari, ki čakajo na prave pogoje: { sourceId, targetId }
//   lastResult   – izid zadnjega združevanja za infoboks, animacijo in povratno informacijo:
//                  uspeh:   { type: 'discovery' | 'known', sourceId, targetId, createdIds,
//                             products, newDiscoveries, equation, balanced, recipeType, note,
//                             heat, temperature, followUps }
//                  neuspeh: { type: 'no-recipe', sourceId, targetId, reactants, reason }
//                  pogoji:  { type: 'conditions-unmet', sourceId, targetId, reactants, reason, unmet }
//                  sprememba pogojev sproži čakajočo reakcijo: { type: 'lab-reaction', followUps, ... }
//                  preskus z indikatorjem: { type: 'indicator', sourceId, targetId, tested, pH }
//                  createdIds so ID-ji novih elementov na platnu; prvi je glavni produkt.
import { applyHeat, ROOM_TEMPERATURE } from '../chem/conditions.ts'

export const ActionTypes = {
  ADD_TO_CANVAS: 'ADD_TO_CANVAS',
  MOVE_ON_CANVAS: 'MOVE_ON_CANVAS',
  REMOVE_FROM_CANVAS: 'REMOVE_FROM_CANVAS',
  CLEAR_CANVAS: 'CLEAR_CANVAS',
  COMBINE: 'COMBINE',
  DISMISS_RESULT: 'DISMISS_RESULT',
  UNLOCK_ATOM: 'UNLOCK_ATOM',
  SET_UNLOCK_ALL: 'SET_UNLOCK_ALL',
  SET_TEMPERATURE: 'SET_TEMPERATURE',
  SET_LIGHT: 'SET_LIGHT',
  RESET: 'RESET',
}

// Odmik ostankov od glavnega produkta (npr. H pri H₂ + O → OH + H).
export const PRODUCT_SPACING = 56
// Follow-up chains stop after this many reactions so a data mistake can never loop forever.
const MAX_FOLLOW_UPS = 5

const placeSideBySide = ({ target, productIds }) =>
  productIds.map((_, i) => ({ x: target.x + i * PRODUCT_SPACING, y: target.y }))

export const INITIAL_LAB = Object.freeze({ temperature: ROOM_TEMPERATURE, light: false })

export function createInitialState(atoms) {
  return {
    canvas: [],
    inventory: atoms.filter((atom) => atom.unlocked).map((atom) => atom.symbol),
    discoveries: [],
    lastResult: null,
    allUnlocked: false,
    lab: INITIAL_LAB,
    pending: [],
  }
}

const newId = () => crypto.randomUUID()

// Napredek x/19: šteje samo stabilne snovi (brez fragmentov in dodatnih snovi, kot je SO₃).
export function progressOf(discoveries, countsInProgress) {
  return discoveries.filter((d) => countsInProgress(d.id)).length
}

/**
 * @param {{
 *   combine: Function,
 *   react?: Function,
 *   atoms: object[],
 *   unlockable?: string[],
 *   isFragment?: (id: string) => boolean,
 *   isCatalyst?: (id: string) => boolean,
 *   isIndicator?: (id: string) => boolean,
 *   pHOf?: (id: string) => number | null,
 *   explainRejection?: (a: string, b: string, lab?: object) => string | null,
 *   placeProducts?: (params: object) => { x: number, y: number }[],
 *   maxTemperature?: number,
 *   createId?: () => string,
 * }} deps
 */
export function createGameReducer({
  combine,
  react,
  atoms,
  unlockable = [],
  isFragment = () => false,
  isCatalyst = () => false,
  isIndicator = () => false,
  pHOf = () => null,
  explainRejection = () => null,
  placeProducts = placeSideBySide,
  maxTemperature = 500,
  createId = newId,
}) {
  const atomSymbols = new Set(atoms.map((atom) => atom.symbol))
  const canUnlock = new Set([...atomSymbols, ...unlockable])

  // Older reducer users (and tests) inject only combine; adapt it to the react() outcome shape.
  const outcomeOf =
    react ??
    ((a, b, lab) => {
      const result = combine(a, b, lab)
      return result ? { status: 'ok', ...result } : { status: 'none' }
    })

  // The lab as conditions see it: temperature, lamp and the catalysts lying on the canvas.
  const environmentOf = (state) => {
    const lab = state.lab ?? INITIAL_LAB
    return {
      temperature: lab.temperature,
      light: lab.light,
      catalysts: [...new Set((state.canvas ?? []).map((item) => item.substanceId).filter(isCatalyst))],
    }
  }

  /** Runs a successful reaction between two canvas items and returns the new state and a summary. */
  function performReaction(state, source, target, outcome, { at, bounds }) {
    const productIds = outcome.products.map((product) => product.id)
    const remaining = state.canvas.filter((item) => item.id !== source.id && item.id !== target.id)
    const positions = placeProducts({ source, target, productIds, others: remaining, bounds })
    const newItems = productIds.map((substanceId, i) => ({ id: createId(), substanceId, ...positions[i] }))

    const known = new Set(state.discoveries.map((d) => d.id))
    const newDiscoveries = [...new Set(productIds)].filter((id) => !known.has(id) && !atomSymbols.has(id))
    // Fragmenti so nestabilni, zato ne gredo v inventar (ne moreš jih vleči iz vrstice).
    const newInventory = newDiscoveries.filter((id) => !isFragment(id) && !state.inventory.includes(id))
    const heat = outcome.conditions?.deltaT ?? 0
    const lab = state.lab ?? INITIAL_LAB
    const temperature = applyHeat(lab.temperature, heat, maxTemperature)

    return {
      state: {
        ...state,
        canvas: [...remaining, ...newItems],
        inventory: [...state.inventory, ...newInventory],
        discoveries: [...state.discoveries, ...newDiscoveries.map((id) => ({ id, discoveredAt: at }))],
        lab: temperature === lab.temperature ? lab : { ...lab, temperature },
        // The reacted items can no longer wait for anything.
        pending: (state.pending ?? []).filter(
          (p) => ![p.sourceId, p.targetId].some((id) => id === source.id || id === target.id),
        ),
      },
      summary: {
        sourceId: source.id,
        targetId: target.id,
        createdIds: newItems.map((item) => item.id),
        products: productIds,
        newDiscoveries,
        equation: outcome.equation,
        balanced: outcome.balanced ?? null,
        recipeType: outcome.type ?? null,
        note: outcome.note ?? null,
        heat,
        temperature,
      },
    }
  }

  /**
   * Fires waiting pairs whose conditions are now met (after a temperature change, the lamp, a new
   * catalyst, or the heat of another reaction). Each follow-up can change the temperature again, so
   * this repeats until nothing more happens (at most MAX_FOLLOW_UPS reactions).
   */
  function settle(state, context) {
    let current = state
    const followUps = []
    for (let round = 0; round < MAX_FOLLOW_UPS; round++) {
      const live = (current.pending ?? []).filter(
        (p) => current.canvas.some((i) => i.id === p.sourceId) && current.canvas.some((i) => i.id === p.targetId),
      )
      if (live.length !== (current.pending ?? []).length) current = { ...current, pending: live }
      const lab = environmentOf(current)
      const ready = live
        .map((pair) => {
          const source = current.canvas.find((i) => i.id === pair.sourceId)
          const target = current.canvas.find((i) => i.id === pair.targetId)
          return { source, target, outcome: outcomeOf(source.substanceId, target.substanceId, lab) }
        })
        .find((candidate) => candidate.outcome.status === 'ok')
      if (!ready) break
      const done = performReaction(current, ready.source, ready.target, ready.outcome, context)
      current = done.state
      followUps.push(done.summary)
    }
    return { state: current, followUps }
  }

  // Applies a lab change (temperature, lamp, catalyst) and reports reactions it triggered.
  function afterLabChange(state, at) {
    const { state: settled, followUps } = settle(state, { at })
    if (followUps.length === 0) return settled
    const newDiscoveries = followUps.flatMap((f) => f.newDiscoveries)
    return {
      ...settled,
      lastResult: {
        type: 'lab-reaction',
        followUps,
        newDiscoveries,
        createdIds: followUps.flatMap((f) => f.createdIds),
        products: followUps.at(-1).products,
        temperature: settled.lab.temperature,
      },
    }
  }

  return function gameReducer(state, action) {
    switch (action.type) {
      case ActionTypes.ADD_TO_CANVAS: {
        const { substanceId, x, y } = action
        if (!state.allUnlocked && !state.inventory.includes(substanceId)) return state
        const next = { ...state, canvas: [...state.canvas, { id: createId(), substanceId, x, y }] }
        // A catalyst placed next to a waiting pair can start it.
        return isCatalyst(substanceId) ? afterLabChange(next, action.at ?? Date.now()) : next
      }

      // Premaknjeni element prestavimo na konec seznama, da se izriše na vrhu.
      case ActionTypes.MOVE_ON_CANVAS: {
        const moved = state.canvas.find((item) => item.id === action.id)
        if (!moved) return state
        const others = state.canvas.filter((item) => item.id !== action.id)
        return { ...state, canvas: [...others, { ...moved, x: action.x, y: action.y }] }
      }

      case ActionTypes.REMOVE_FROM_CANVAS:
        return {
          ...state,
          canvas: state.canvas.filter((item) => item.id !== action.id),
          pending: (state.pending ?? []).filter((p) => p.sourceId !== action.id && p.targetId !== action.id),
        }

      case ActionTypes.CLEAR_CANVAS:
        return { ...state, canvas: [], pending: [] }

      // Element sourceId je spuščen na element targetId.
      case ActionTypes.COMBINE: {
        const source = state.canvas.find((item) => item.id === action.sourceId)
        const target = state.canvas.find((item) => item.id === action.targetId)
        if (!source || !target || source.id === target.id) return state

        const reactants = [source.substanceId, target.substanceId]

        // Indicator test: nothing reacts or is consumed, the learner reads the colour (pH).
        const indicator = [source, target].find((item) => isIndicator(item.substanceId))
        if (indicator) {
          const tested = indicator === source ? target : source
          return {
            ...state,
            lastResult: {
              type: 'indicator',
              sourceId: source.id,
              targetId: target.id,
              reactants,
              tested: tested.substanceId,
              pH: isIndicator(tested.substanceId) ? null : pHOf(tested.substanceId),
            },
          }
        }

        const lab = environmentOf(state)
        const outcome = outcomeOf(...reactants, lab)

        if (outcome.status === 'none') {
          return {
            ...state,
            lastResult: {
              type: 'no-recipe',
              sourceId: source.id,
              targetId: target.id,
              reactants,
              reason: explainRejection(...reactants, lab),
            },
          }
        }

        // A recipe exists but the lab is not right: the pair waits on the canvas for the conditions.
        if (outcome.status === 'unmet') {
          const pending = state.pending ?? []
          const already = pending.some(
            (p) => (p.sourceId === source.id && p.targetId === target.id) || (p.sourceId === target.id && p.targetId === source.id),
          )
          return {
            ...state,
            pending: already ? pending : [...pending, { sourceId: source.id, targetId: target.id }],
            lastResult: {
              type: 'conditions-unmet',
              sourceId: source.id,
              targetId: target.id,
              reactants,
              reason: outcome.reason,
              unmet: outcome.unmet,
            },
          }
        }

        const at = action.at ?? Date.now()
        const done = performReaction(state, source, target, outcome, { at, bounds: action.bounds })
        // The reaction's heat may start reactions that were waiting for a higher/lower temperature.
        const { state: settled, followUps } = settle(done.state, { at, bounds: action.bounds })
        const newDiscoveries = [...done.summary.newDiscoveries, ...followUps.flatMap((f) => f.newDiscoveries)]

        return {
          ...settled,
          lastResult: {
            type: newDiscoveries.length > 0 ? 'discovery' : 'known',
            ...done.summary,
            newDiscoveries,
            followUps,
            temperature: settled.lab.temperature,
          },
        }
      }

      case ActionTypes.SET_TEMPERATURE: {
        const temperature = Math.round(Number(action.temperature))
        const lab = state.lab ?? INITIAL_LAB
        if (!Number.isFinite(temperature) || temperature === lab.temperature) return state
        return afterLabChange({ ...state, lab: { ...lab, temperature } }, action.at ?? Date.now())
      }

      case ActionTypes.SET_LIGHT: {
        const lab = state.lab ?? INITIAL_LAB
        if (lab.light === Boolean(action.light)) return state
        return afterLabChange({ ...state, lab: { ...lab, light: Boolean(action.light) } }, action.at ?? Date.now())
      }

      case ActionTypes.DISMISS_RESULT:
        return { ...state, lastResult: null }

      // "odkleni vse": dovoli vse atome
      case ActionTypes.SET_UNLOCK_ALL:
        return { ...state, allUnlocked: action.value }

      // Odklene atom ali reagent s police (npr. etanol na 4. stopnji).
      case ActionTypes.UNLOCK_ATOM: {
        if (!canUnlock.has(action.symbol) || state.inventory.includes(action.symbol)) return state
        return { ...state, inventory: [...state.inventory, action.symbol] }
      }

      case ActionTypes.RESET:
        return createInitialState(atoms)

      default:
        return state
    }
  }
}
