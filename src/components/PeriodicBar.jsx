import { useState } from 'react'
import PeriodicTable, { ElementCard } from './PeriodicTable.jsx'
import './PeriodicBar.css'

/**
 * Periodic table bar of the lab (package D): a button in the top-right corner that opens a compact
 * table above the canvas. Atoms of the lab are underlined; selecting an element shows its data.
 */
function PeriodicBar({ gameAtoms }) {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState('H')
  return (
    <>
      <button type="button" className="island periodic-bar__toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span aria-hidden="true">⌗</span> Periodni sistem
      </button>
      {open && (
        <section className="island periodic-bar" aria-label="Periodni sistem">
          <div className="periodic-bar__table">
            <PeriodicTable selected={selected} onSelect={setSelected} inGame={gameAtoms} />
          </div>
          <div className="periodic-bar__card">
            <ElementCard symbol={selected} inGame={gameAtoms.includes(selected)} />
            <button type="button" className="lab-btn" onClick={() => setOpen(false)}>
              Zapri
            </button>
          </div>
        </section>
      )}
    </>
  )
}

export default PeriodicBar
