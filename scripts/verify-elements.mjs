// Cross-checks src/chem/elements.ts against the PubChem periodic table (an independent source next to
// the RSC table the values were taken from). Run with `npm run verify:elements` (needs network).
// Usage with a local copy: node scripts/verify-elements.mjs path/to/pubchem.csv
import { readFileSync } from 'node:fs'
import { ELEMENTS } from '../src/chem/elements.ts'

const URL_CSV = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/CSV'
const csv = process.argv[2] ? readFileSync(process.argv[2], 'utf8') : await (await fetch(URL_CSV)).text()

// The CSV has quoted fields without embedded commas, so a plain split is enough.
const [header, ...lines] = csv.trim().split('\n')
const columns = header.split(',').map((c) => c.replaceAll('"', ''))
const rows = new Map(
  lines.map((line) => {
    const cells = line.split(',').map((c) => c.replaceAll('"', ''))
    const row = Object.fromEntries(columns.map((c, i) => [c, cells[i]]))
    return [row.Symbol, row]
  }),
)

// PubChem rounds a few weights differently (e.g. S 32.07 vs 32.06), hence the mass tolerance.
const MASS_TOLERANCE = 0.011
const EN_TOLERANCE = 0.011
let problems = 0
for (const element of ELEMENTS) {
  const ref = rows.get(element.symbol)
  if (!ref) {
    console.log(`? ${element.symbol}: ni v referenčni tabeli`)
    problems++
    continue
  }
  const mass = Number(ref.AtomicWeight)
  // PubChem gives some weights with fewer digits (Li 7, Zn 65.4), so allow half a unit of its last
  // digit. Rn is radioactive: RSC lists the mass number of its longest-lived isotope, PubChem the
  // isotope mass, so only the integer part is compared.
  const decimals = (ref.AtomicWeight.split('.')[1] ?? '').length
  const tolerance = MASS_TOLERANCE + 0.5 * 10 ** -decimals
  const radioactive = element.symbol === 'Rn'
  const off = radioactive ? Math.round(mass) !== element.atomicMass : Math.abs(mass - element.atomicMass) > tolerance
  if (off) {
    console.log(`✗ ${element.symbol} Ar: ${element.atomicMass} ≠ ${mass}`)
    problems++
  }
  const en = ref.Electronegativity === '' ? null : Number(ref.Electronegativity)
  const same = en === null ? element.electronegativity === null : element.electronegativity !== null && Math.abs(en - element.electronegativity) <= EN_TOLERANCE
  if (!same) console.log(`△ ${element.symbol} EN: ${element.electronegativity} ↔ PubChem ${en ?? '—'}`)
  if (Number(ref.AtomicNumber) !== element.z) {
    console.log(`✗ ${element.symbol} Z: ${element.z} ≠ ${ref.AtomicNumber}`)
    problems++
  }
}
console.log(problems === 0 ? `✓ ${ELEMENTS.length} elementov se ujema (Z, Ar).` : `${problems} neujemanj.`)
process.exitCode = problems === 0 ? 0 : 1
