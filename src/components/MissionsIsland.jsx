import { Link } from 'react-router-dom'
import { useLearning } from '../context/LearningProvider.jsx'
import { missionProgress, MISSIONS } from '../learning/missions.ts'
import { useMissionSnapshot } from '../context/useMissionSnapshot.js'
import './MissionTracker.css'

const SHOWN = 3

// Next unfinished lab missions, shown in the sandbox during challenge mode.
function MissionsIsland() {
  const snapshot = useMissionSnapshot()
  const { completedMissions, points } = useLearning()
  const open = MISSIONS.filter((m) => m.area === 'laboratorij' && !completedMissions.includes(m.id)).slice(0, SHOWN)
  return (
    <aside className="island missions-island" aria-label="Misije v laboratoriju">
      <div className="missions-island__title">
        <span>Misije</span>
        <span>★ {points}</span>
      </div>
      {open.length === 0 ? (
        <p>Vse laboratorijske misije so opravljene!</p>
      ) : (
        <ul>
          {open.map((m) => {
            const p = missionProgress(m, snapshot)
            return (
              <li key={m.id} title={m.description}>
                <strong>{m.title}</strong>
                <div className="mission-bar">
                  <div className="mission-bar__fill" style={{ width: `${(100 * p.current) / p.target}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <Link to="/misije" className="small">
        Vse misije →
      </Link>
    </aside>
  )
}

export default MissionsIsland
