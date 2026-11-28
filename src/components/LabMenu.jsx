import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ModeSwitch } from './PageShell.jsx'
import './LabMenu.css'

const LINKS = [
  { to: '/enacbe', label: 'Urejanje enačb' },
  { to: '/naloge', label: 'Računske naloge' },
  { to: '/zgradba', label: 'Zgradba molekul' },
  { to: '/organska', label: 'Ogljikovodiki' },
  { to: '/imena', label: 'Imena spojin' },
  { to: '/periodni-sistem', label: 'Periodni sistem' },
  { to: '/misije', label: 'Misije' },
]

// Top-left island of the full-screen lab: mode switch, tutorial and the way to the exercise pages.
function LabMenu({ onHelp }) {
  const [open, setOpen] = useState(false)
  return (
    <nav className="island lab-menu" aria-label="Meni">
      <div className="lab-menu__row">
        <Link to="/" className="lab-menu__brand">
          Atomics
        </Link>
        <button type="button" className="lab-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          Meni ▾
        </button>
        <button type="button" className="lab-btn" onClick={onHelp} aria-label="Vodič po igri">
          ?
        </button>
      </div>
      <ModeSwitch />
      {open && (
        <ul className="lab-menu__links">
          {LINKS.map((link) => (
            <li key={link.to}>
              <Link to={link.to}>{link.label}</Link>
            </li>
          ))}
        </ul>
      )}
    </nav>
  )
}

export default LabMenu
