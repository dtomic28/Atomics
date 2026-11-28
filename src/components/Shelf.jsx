import { useState } from 'react'
import { useDraggable } from '@dnd-kit/core'
import './Shelf.css'

// A draggable substance chip; uses the same drag data shape as the atom chips
// ({ substanceId } without canvasId), so SandboxPage drops it with addToCanvas.
function SubstanceChip({ substance, tag }) {
  const { setNodeRef, listeners, attributes } = useDraggable({
    id: `shelf-${substance.id}`,
    data: { substanceId: substance.id },
  })
  return (
    <button
      type="button"
      ref={setNodeRef}
      className="shelf-chip"
      title={`${substance.name}${tag ? ` – ${tag}` : ''}`}
      aria-label={`${substance.name} (${substance.formula})${tag ? `, ${tag}` : ''}. Povleci na platno.`}
      {...listeners}
      {...attributes}
    >
      <span className="shelf-chip__formula">{substance.formula}</span>
      <span className="shelf-chip__name">{substance.name}</span>
      {tag && <span className="shelf-chip__tag">{tag}</span>}
    </button>
  )
}

/**
 * Inventory of substances (package D): the lab shelf with reagents and catalysts, and every stable
 * substance the learner has discovered, all draggable back onto the canvas (restores US7 reuse).
 */
function Shelf({ reagents, discovered, isCatalyst, locked }) {
  const [tab, setTab] = useState('reagents')
  const [open, setOpen] = useState(true)
  const list = tab === 'reagents' ? reagents : discovered

  return (
    <section className={`island shelf${open ? '' : ' shelf--closed'}`} aria-label="Inventar snovi">
      <header className="shelf__head">
        <div className="seg seg--small" role="tablist" aria-label="Inventar">
          <button type="button" role="tab" aria-selected={tab === 'reagents'} className={`seg__option${tab === 'reagents' ? ' seg__option--active' : ''}`} onClick={() => setTab('reagents')}>
            Polica
          </button>
          <button type="button" role="tab" aria-selected={tab === 'discovered'} className={`seg__option${tab === 'discovered' ? ' seg__option--active' : ''}`} onClick={() => setTab('discovered')}>
            Odkrite ({discovered.length})
          </button>
        </div>
        <button type="button" className="shelf__toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? 'Skrij inventar' : 'Pokaži inventar'}>
          {open ? '−' : '+'}
        </button>
      </header>
      {open && (
        <div className="shelf__list" role="tabpanel">
          {tab === 'reagents' && locked && (
            <p className="shelf__empty">Polica z reagenti se odpre, ko odkriješ vseh 19 snovi (ali v prostem načinu).</p>
          )}
          {list.length === 0 && !(tab === 'reagents' && locked) && (
            <p className="shelf__empty">Še ni odkritih snovi. Ko jih odkriješ, jih lahko od tu znova povlečeš na platno.</p>
          )}
          {list.map((substance) => (
            <SubstanceChip key={substance.id} substance={substance} tag={isCatalyst(substance.id) ? 'katalizator' : null} />
          ))}
        </div>
      )}
    </section>
  )
}

export default Shelf
