import { useEffect, useState } from 'react'
import { useLearning } from '../context/LearningProvider.jsx'
import { useMissionSnapshot } from '../context/useMissionSnapshot.js'
import { newlyCompleted } from '../learning/missions.ts'
import './MissionTracker.css'

const TOAST_MS = 4500

/**
 * Always mounted (in App): in challenge mode it rewards missions as soon as their goal is reached,
 * on any page, and shows a short toast. Free mode shows progress but gives no points.
 */
function MissionTracker() {
  const snapshot = useMissionSnapshot()
  const { mode, completedMissions, completeMissions } = useLearning()
  const [toasts, setToasts] = useState([])

  const fresh = mode === 'challenge' ? newlyCompleted(snapshot, completedMissions) : []
  const freshKey = fresh.map((m) => m.id).join()

  useEffect(() => {
    if (!freshKey) return
    completeMissions(fresh.map((m) => ({ id: m.id, points: m.points })))
    setToasts((prev) => [...prev, ...fresh.map((m) => ({ id: m.id, title: m.title, points: m.points }))])
    // Only the set of fresh missions matters; `fresh` is recomputed every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [freshKey])

  useEffect(() => {
    if (toasts.length === 0) return
    const timer = setTimeout(() => setToasts((prev) => prev.slice(1)), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toasts])

  if (toasts.length === 0) return null
  return (
    <div className="mission-toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="mission-toast">
          <span className="mission-toast__star" aria-hidden="true">
            ★
          </span>
          <div>
            <strong>Misija opravljena!</strong>
            <div>
              {t.title} · +{t.points} točk
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default MissionTracker
