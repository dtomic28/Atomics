import { prettyFormula } from '../../chem/formula.ts'
import { FORMULA_TYPE_LABELS, isOrganic, molecularFormula, rationalFormula } from '../../chem/structure/formulaTypes.ts'
import { useLearning } from '../../context/LearningProvider.jsx'
import MolDiagram, { SkeletalDiagram } from './MolDiagram.jsx'

const TYPES = ['molecular', 'rational', 'structural', 'skeletal']

const DESCRIPTIONS = {
  molecular: 'Pove le, koliko atomov posameznih elementov je v molekuli.',
  rational: 'Skrajšan zapis, ki pokaže skupine atomov po vrsti, kot so povezane (verigo in razvejitve).',
  structural: 'Pokaže vse atome in vse vezi med njimi; vsaka črta je vezni elektronski par.',
  skeletal: 'Ogljikovi atomi so vrhovi in konci črt, vodikovi atomi na ogljiku niso zapisani.',
}

// Shared switch (B and C): the chosen formula type is a global setting in LearningProvider,
// so a learner who prefers skeletal formulas sees them everywhere.
export function FormulaTypeSwitch() {
  const { formulaType, setFormulaType } = useLearning()
  return (
    <div className="seg" role="radiogroup" aria-label="Vrsta formule">
      {TYPES.map((type) => (
        <button
          key={type}
          type="button"
          role="radio"
          aria-checked={formulaType === type}
          className={`seg__option${formulaType === type ? ' seg__option--active' : ''}`}
          onClick={() => setFormulaType(type)}
        >
          {FORMULA_TYPE_LABELS[type]}
        </button>
      ))}
    </div>
  )
}

/**
 * The molecule in the formula type currently selected.
 * `formula` overrides the molecular formula for inorganic species (e.g. "H2SO4" instead of Hill
 * order "H2O4S"), `rational` overrides the computed condensed formula.
 */
function FormulaView({ analysis, formula, rational, showLonePairs = false, type }) {
  const { formulaType } = useLearning()
  const current = type ?? formulaType
  const organic = isOrganic(analysis.graph)
  const molecular = organic || !formula ? molecularFormula(analysis.graph) : formula

  let body
  if (current === 'molecular') body = <p className="formula formula-view__text">{prettyFormula(molecular)}</p>
  else if (current === 'rational') {
    const text = rational ?? (organic ? rationalFormula(analysis.graph) : null) ?? formula ?? molecular
    body = <p className="formula formula-view__text">{prettyFormula(text)}</p>
  } else if (current === 'structural') body = <MolDiagram analysis={analysis} showLonePairs={showLonePairs} title="Strukturna formula" />
  else body = organic ? <SkeletalDiagram analysis={analysis} title="Skeletna formula" /> : (
    <p className="small muted">Skeletno formulo uporabljamo za organske spojine. Za to snov je prikazana strukturna formula:</p>
  )

  return (
    <div className="formula-view">
      {body}
      {current === 'skeletal' && !organic && <MolDiagram analysis={analysis} showLonePairs={false} title="Strukturna formula" />}
      <p className="small muted">
        <strong>{FORMULA_TYPE_LABELS[current]} formula:</strong> {DESCRIPTIONS[current]}
      </p>
    </div>
  )
}

export default FormulaView
