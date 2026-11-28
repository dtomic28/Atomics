import { ICE_BATH_TEMPERATURE, ROOM_TEMPERATURE, heatLabel } from '../chem/conditions.ts'
import './LabControls.css'

const BURNER_STEP = 10

// Thermometer fill colour from cold (blue) to hot (red), for a quick visual reading.
function temperatureColour(t, [min, max]) {
  const ratio = Math.min(1, Math.max(0, (t - min) / (max - min)))
  const hue = 220 - ratio * 220
  return `hsl(${hue} 70% 48%)`
}

/**
 * Lab conditions island. Every control comes from the recipes' `conditions` (labMechanics):
 * the temperature scale covers the hottest condition, the lamp only exists if a recipe needs light,
 * and the catalysts are listed because some recipe names them.
 */
function LabControls({ lab, mechanics, pendingCount, lastEvent, onTemperature, onLight, getSubstance }) {
  const [min, max] = mechanics.temperatureRange
  const t = lab.temperature
  const clamp = (value) => Math.min(max, Math.max(min, value))

  return (
    <section className="island lab-controls" aria-label="Laboratorijski pogoji">
      <div className="lab-controls__head">
        <span className="lab-controls__title">Pogoji</span>
        <output className="lab-controls__temp" style={{ color: temperatureColour(t, [min, max]) }} aria-live="polite">
          {t} °C
        </output>
      </div>

      <input
        className="lab-controls__slider"
        type="range"
        min={min}
        max={max}
        step={5}
        value={t}
        onChange={(event) => onTemperature(Number(event.target.value))}
        aria-label="Temperatura v °C"
        style={{ '--fill': temperatureColour(t, [min, max]) }}
      />

      <div className="lab-controls__buttons">
        <button type="button" className="lab-btn lab-btn--burner" onClick={() => onTemperature(clamp(t + BURNER_STEP))} title="Segrej za 10 °C">
          <span aria-hidden="true">🔥</span> Gorilnik +{BURNER_STEP}
        </button>
        <button type="button" className="lab-btn lab-btn--ice" onClick={() => onTemperature(ICE_BATH_TEMPERATURE)} title="Ohladi na 0 °C">
          <span aria-hidden="true">🧊</span> Ledena kopel
        </button>
        <button type="button" className="lab-btn" onClick={() => onTemperature(ROOM_TEMPERATURE)} title="Sobna temperatura">
          20 °C
        </button>
        {mechanics.needsLight && (
          <button
            type="button"
            className={`lab-btn${lab.light ? ' lab-btn--on' : ''}`}
            aria-pressed={lab.light}
            onClick={() => onLight(!lab.light)}
          >
            <span aria-hidden="true">💡</span> Svetilka {lab.light ? 'vklopljena' : 'izklopljena'}
          </button>
        )}
      </div>

      <p className="lab-controls__note">
        Katalizatorji: {mechanics.catalysts.map((id) => getSubstance(id)?.formula ?? id).join(', ')}{' '}
        <span className="lab-controls__muted">(postavi na platno, ne porabijo se)</span>
      </p>
      {pendingCount > 0 && (
        <p className="lab-controls__pending" role="status">
          ⏳ {pendingCount === 1 ? '1 par čaka' : `${pendingCount} pari čakajo`} na prave pogoje
        </p>
      )}
      {lastEvent && (
        <p className={`lab-controls__event lab-controls__event--${lastEvent.heat > 0 ? 'hot' : lastEvent.heat < 0 ? 'cold' : 'info'}`} role="status">
          {lastEvent.heat ? `${heatLabel(lastEvent.heat)} reakcija: ${lastEvent.heat > 0 ? '+' : ''}${lastEvent.heat} °C. ` : ''}
          {lastEvent.followUps > 0 && `Sprožila se je nadaljnja reakcija (${lastEvent.followUps}).`}
        </p>
      )}
    </section>
  )
}

export default LabControls
