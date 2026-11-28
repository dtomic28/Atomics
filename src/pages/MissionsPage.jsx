import { Link } from 'react-router-dom'
import PageShell from '../components/PageShell.jsx'
import { useMissionSnapshot } from '../context/useMissionSnapshot.js'
import { useLearning } from '../context/LearningProvider.jsx'
import { AREA_LABELS, missionProgress, MISSIONS } from '../learning/missions.ts'

function MissionsPage() {
  const snapshot = useMissionSnapshot()
  const { mode, points, completedMissions, resetLearning } = useLearning()
  const areas = [...new Set(MISSIONS.map((m) => m.area))]
  const total = MISSIONS.reduce((sum, m) => sum + m.points, 0)

  return (
    <PageShell
      title="Misije"
      intro="V načinu izzivov misije vodijo skozi učni načrt: od ponovitve osnovne šole do laboratorijskih poskusov, računanja, izomerov in poimenovanja. Vsaka opravljena misija prinese točke."
      curriculum="Povezava ciljev UN 2025 z misijami je v poročilu docs/POROCILO_CILJNA_SKUPINA.md"
    >
      <section className="card">
        <p>
          {mode === 'challenge' ? (
            <>
              Točke: <strong>★ {points}</strong> / {total} · opravljenih misij: <strong>{completedMissions.length}</strong> / {MISSIONS.length}
            </>
          ) : (
            'V prostem načinu misije niso točkovane. Za točke preklopi na način »Izzivi« (zgoraj desno).'
          )}
        </p>
      </section>
      {areas.map((area) => (
        <section key={area} className="card">
          <h2>{AREA_LABELS[area]}</h2>
          <ul className="mission-list">
            {MISSIONS.filter((m) => m.area === area).map((m) => {
              const p = missionProgress(m, snapshot)
              const done = completedMissions.includes(m.id) || p.done
              return (
                <li key={m.id} className={`mission${done ? ' mission--done' : ''}`}>
                  <div className="mission__head">
                    <strong>
                      {done ? '✓ ' : ''}
                      {m.title}
                    </strong>
                    <span className="tag">+{m.points} ★</span>
                  </div>
                  <p className="small">{m.description}</p>
                  <div className="mission-bar" role="progressbar" aria-valuemin={0} aria-valuemax={p.target} aria-valuenow={p.current} aria-label={m.title}>
                    <div className="mission-bar__fill" style={{ width: `${(100 * p.current) / p.target}%` }} />
                  </div>
                  <p className="small muted">
                    {p.current} / {p.target} · {m.curriculum} · <Link to={m.link}>Pojdi</Link>
                  </p>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <section className="card">
        <button
          type="button"
          className="btn"
          onClick={() => {
            if (window.confirm('Res želiš izbrisati točke, misije in števce nalog? Odkritja v laboratoriju ostanejo.')) resetLearning()
          }}
        >
          Ponastavi napredek misij
        </button>
      </section>
    </PageShell>
  )
}

export default MissionsPage
