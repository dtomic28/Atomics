import { useEffect } from 'react'
import { prettyFormula } from '../chem/formula.ts'
import { displayBalanced } from '../chem/balance.ts'
import { heatLabel } from '../chem/conditions.ts'
import { INDICATOR_SCALE, readIndicator } from '../chem/indicator.ts'
import { describeRejection } from '../logic/describeSubstance.js'
import './Infobox.css'

const balancedDisplay = (balanced) => displayBalanced(balanced, prettyFormula)

function useEscape(onClose) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
}

/** Lines describing heat and follow-up reactions of a result; shared by all lab infoboxes. */
export function LabNotes({ result }) {
  const followUps = result.followUps ?? []
  const equation = balancedDisplay(result.balanced)
  return (
    <>
      {equation && (
        <p className="infobox-lab-line">
          Urejena enačba: <strong>{equation}</strong>
        </p>
      )}
      {result.heat ? (
        <p className={`infobox-lab-line infobox-lab-line--${result.heat > 0 ? 'hot' : 'cold'}`}>
          Reakcija je {heatLabel(result.heat)}: temperatura se spremeni za {result.heat > 0 ? '+' : ''}
          {result.heat} °C (zdaj {result.temperature} °C).
        </p>
      ) : null}
      {followUps.map((f, i) => (
        <p key={i} className="infobox-lab-line infobox-lab-line--follow">
          Nadaljnja reakcija: <strong>{balancedDisplay(f.balanced) ?? f.equation}</strong>
          {f.note ? ` – ${f.note}` : ''}
        </p>
      ))}
    </>
  )
}

/**
 * 'conditions-unmet': a recipe exists, but temperature, light or catalyst are wrong. The pair stays
 * on the canvas and reacts on its own as soon as the conditions are right.
 * 'lab-reaction': a change of conditions started a waiting reaction.
 */
function IndicatorResult({ result, tested }) {
  if (result.pH === null || result.pH === undefined) {
    return <p className="infobox-reject-text">Te snovi z indikatorjem ne moremo preskusiti (ni raztopina v vodi ali je sama indikator).</p>
  }
  const reading = readIndicator(result.pH)
  return (
    <>
      <p className="infobox-reject-title infobox-lab-title">
        {tested?.name ?? result.tested}: indikator se obarva {reading.colourName}
      </p>
      <div className="indicator-scale" aria-hidden="true">
        {INDICATOR_SCALE.map((step) => (
          <span key={step.max} style={{ background: step.colour }} className={step.colour === reading.colour ? 'indicator-scale__on' : ''} />
        ))}
      </div>
      <p className="infobox-lab-line">
        pH ≈ {result.pH} – raztopina je <strong>{reading.kind}</strong>.
        {reading.kind !== 'nevtralna' && ' Z nevtralizacijo (kislina + baza → sol + voda) dosežeš pH 7.'}
      </p>
    </>
  )
}

function LabResultInfobox({ result, reactants, onClose }) {
  useEscape(onClose)
  if (result.type === 'indicator') {
    const tested = reactants?.find((r) => r?.kind !== 'indicator')
    return (
      <div className="infobox-anchor">
        <section className="infobox infobox--discovery" role="status" aria-live="polite" aria-label="Preskus z indikatorjem">
          <header className="infobox-head">
            <span className="infobox-eyebrow">🧪 Indikator</span>
            <button type="button" className="infobox-close" onClick={onClose} aria-label="Zapri">
              ×
            </button>
          </header>
          <IndicatorResult result={result} tested={tested} />
        </section>
      </div>
    )
  }
  const unmet = result.type === 'conditions-unmet'
  const attempt = unmet ? describeRejection(reactants) : null

  return (
    <div className="infobox-anchor">
      <section
        className={`infobox ${unmet ? 'infobox--conditions' : 'infobox--discovery'}`}
        role="status"
        aria-live="polite"
        aria-label={unmet ? 'Pogoji niso izpolnjeni' : 'Reakcija je stekla'}
      >
        <header className="infobox-head">
          <span className="infobox-eyebrow">{unmet ? '⏳ Pogoji' : '⚗ Reakcija je stekla'}</span>
          <button type="button" className="infobox-close" onClick={onClose} aria-label="Zapri">
            ×
          </button>
        </header>
        {unmet ? (
          <>
            <p className="infobox-reject-title infobox-lab-title infobox-lab-title--wait">Snovi reagirata, a ne pri teh pogojih</p>
            {attempt && <p className="infobox-reject-formula">{attempt.formula}</p>}
            <p className="infobox-reject-text">{result.reason}</p>
            <p className="infobox-lab-line">Snovi počakata na platnu. Ko nastaviš prave pogoje, reakcija steče sama.</p>
          </>
        ) : (
          <>
            <p className="infobox-reject-title infobox-lab-title">Sprememba pogojev je sprožila reakcijo</p>
            <LabNotes result={result} />
          </>
        )}
      </section>
    </div>
  )
}

export default LabResultInfobox
