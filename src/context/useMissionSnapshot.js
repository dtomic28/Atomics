import { useGame } from './useGame.js'
import { useLearning } from './LearningProvider.jsx'

/** Everything missions look at, gathered from both providers. */
export function useMissionSnapshot() {
  const { discoveries } = useGame()
  const { counters, isomersFound } = useLearning()
  return { discoveries: discoveries.map((d) => d.id), counters, isomersFound }
}
