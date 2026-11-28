import { molarMass, parseFormula, prettyFormula } from '../chem/formula.ts'
import { formatNumber } from '../chem/numberFormat.ts'
import { createRandom } from '../chem/random.ts'
import type { MoleculeAnalysis } from '../chem/structure/analysis.ts'
import { centerGeometry, type ShapeName } from '../chem/structure/vsepr.ts'

// One short question after a discovery (UN 2025, p. 45–48 and 54): bond type, polarity, shape,
// lone pairs or molar mass, generated from the computed structure so it is always consistent with
// what the electron view shows. Wrong options are typical mistakes, not random noise.

export interface QuizQuestion {
  readonly prompt: string
  readonly options: readonly string[]
  readonly answer: number
  readonly explanation: string
}

export interface QuizSubject {
  readonly id: string
  readonly name: string
  readonly kind?: string
}

const SHAPES: readonly ShapeName[] = ['linearna', 'kotna', 'trikotna planarna', 'trikotna piramidalna', 'tetraedrična']

function shuffle<T>(items: readonly T[], seed: number): T[] {
  const random = createRandom(seed)
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy
}

function question(prompt: string, correct: string, wrong: readonly string[], explanation: string, seed: number): QuizQuestion {
  const options = shuffle([correct, ...wrong.filter((w) => w !== correct)], seed)
  return { prompt, options, answer: options.indexOf(correct), explanation }
}

const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

/** A question about the substance, or null for fragments and substances without a structure. */
export function quizFor(subject: QuizSubject, analysis: MoleculeAnalysis | null, seed = hash(subject.id)): QuizQuestion | null {
  // Fragments are intermediates; in solutions the ions are separated (no ionic bond any more),
  // so neither gets a structure question.
  if (!analysis || subject.kind === 'fragment' || subject.kind === 'indicator' || subject.kind === 'solution') return null
  const formula = prettyFormula(subject.id.replace(/\(aq\)$/, ''))
  const candidates: (() => QuizQuestion | null)[] = []

  const bondTypes = new Set(analysis.bonds.map((b) => b.polarity.type))
  if (analysis.polarity.kind === 'ionska') {
    candidates.push(() =>
      question(
        `Kakšna vez povezuje gradnike v snovi ${subject.name}?`,
        'ionska vez',
        ['polarna kovalentna vez', 'nepolarna kovalentna vez'],
        'Kovina odda elektrone nekovini; nastale ione drži skupaj ionska vez.',
        seed,
      ),
    )
  } else if (bondTypes.size === 1) {
    const type = [...bondTypes][0]!
    candidates.push(() =>
      question(
        `Kakšne vezi so v molekuli ${formula}?`,
        `${type} vez`,
        ['ionska vez', 'polarna kovalentna vez', 'nepolarna kovalentna vez'],
        `Razlika elektronegativnosti je ${analysis.bonds[0]!.polarity.deltaEN.toFixed(2).replace('.', ',')}.`,
        seed,
      ),
    )
  }

  if (analysis.polarity.kind !== 'ionska' && analysis.graph.atoms.length > 1) {
    candidates.push(() =>
      question(`Ali je molekula ${formula} polarna?`, analysis.polarity.kind === 'polarna' ? 'da, polarna' : 'ne, nepolarna', ['da, polarna', 'ne, nepolarna'], analysis.polarity.reason, seed),
    )
  }

  const centres = analysis.centres
  if (centres.length === 1 && analysis.polarity.kind !== 'ionska') {
    const shape = centerGeometry(analysis.graph, analysis.lewis, centres[0]!.atom)!.shape
    const wrong = SHAPES.filter((s) => s !== shape).slice(0, 3)
    candidates.push(() => question(`Kakšne oblike je molekula ${formula}?`, shape, wrong, centres[0]!.explanation, seed))
  }

  if (analysis.polarity.kind !== 'ionska' && analysis.lewis.lonePairs >= 0 && analysis.graph.atoms.length > 1) {
    const n = analysis.lewis.lonePairs
    candidates.push(() =>
      question(
        `Koliko neveznih elektronskih parov je v molekuli ${formula}?`,
        String(n),
        [String(n + 1), String(n + 2), String(Math.max(0, n - 1))],
        `Valenčnih elektronov je ${analysis.lewis.totalValenceElectrons}; ${analysis.lewis.bondingPairs} parov je veznih, ostali so nevezni.`,
        seed,
      ),
    )
  }

  // Molar mass with the two classic mistakes: ignoring indices, or counting each element once.
  try {
    const ascii = subject.id.replace(/\(aq\)$/, '')
    const parsed = parseFormula(ascii)
    const mass = molarMass(parsed)
    const elements = Object.keys(parsed.counts)
    if (elements.length > 1 || Object.values(parsed.counts).some((n) => n > 1)) {
      const once = elements.reduce((sum, e) => sum + molarMass(e), 0)
      const fmt = (x: number) => `${formatNumber(x, 4)} g/mol`
      const wrong = [once, mass * 2, mass / 2].filter((x) => Math.abs(x - mass) > 0.5).map(fmt)
      candidates.push(() => question(`Kolikšna je molska masa ${formula}?`, fmt(mass), wrong.slice(0, 2), `M = vsota relativnih atomskih mas vseh atomov v formuli (upoštevaj indekse).`, seed))
    }
  } catch {
    // formulas the parser does not know (none in the data) simply give no molar-mass question
  }

  if (candidates.length === 0) return null
  return candidates[seed % candidates.length]!()
}
