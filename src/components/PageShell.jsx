import { NavLink } from 'react-router-dom'
import { useLearning } from '../context/LearningProvider.jsx'
import './PageShell.css'

// One navigation for every gimnazija screen. The sandbox keeps its full-screen layout and links
// here through its own menu island, so only the exercise pages use this shell.
const NAV_ITEMS = [
  { to: '/sandbox', label: 'Laboratorij' },
  { to: '/enacbe', label: 'Urejanje enačb' },
  { to: '/naloge', label: 'Računske naloge' },
  { to: '/zgradba', label: 'Zgradba molekul' },
  { to: '/organska', label: 'Ogljikovodiki' },
  { to: '/imena', label: 'Imena spojin' },
  { to: '/periodni-sistem', label: 'Periodni sistem' },
  { to: '/misije', label: 'Misije' },
]

export function ModeSwitch() {
  const { mode, setMode } = useLearning()
  return (
    <div className="seg" role="radiogroup" aria-label="Način igre">
      {[
        { value: 'free', label: 'Prosti način' },
        { value: 'challenge', label: 'Izzivi' },
      ].map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={mode === option.value}
          className={`seg__option${mode === option.value ? ' seg__option--active' : ''}`}
          onClick={() => setMode(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

function PageShell({ title, intro, curriculum, children }) {
  const { mode, points } = useLearning()
  return (
    <div className="page">
      <header className="page__top">
        <NavLink to="/" className="page__brand">
          Atomics
        </NavLink>
        <nav className="page__nav" aria-label="Glavna navigacija">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `page__link${isActive ? ' page__link--active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="page__status">
          <ModeSwitch />
          {mode === 'challenge' && (
            <span className="page__points" title="Točke iz opravljenih misij">
              ★ {points}
            </span>
          )}
        </div>
      </header>
      <main className="page__main">
        <div className="page__heading">
          <h1>{title}</h1>
          {intro && <p className="page__intro">{intro}</p>}
          {curriculum && <p className="page__curriculum">Učni načrt: {curriculum}</p>}
        </div>
        {children}
      </main>
    </div>
  )
}

export default PageShell
