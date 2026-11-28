import { isomers, type HydrocarbonFamily } from '../chem/organic/enumerate.ts'
import type { CounterKey, Counters } from './learningState.ts'

// Missions of the challenge mode. Every mission is a goal over a snapshot of the learner's state, so
// evaluation is pure and testable; the React tracker only compares snapshots and hands out points.

export type MissionArea = 'laboratorij' | 'enačbe' | 'računanje' | 'organska' | 'imena' | 'kviz'

export type Goal =
  | { readonly kind: 'discover'; readonly ids: readonly string[] }
  | { readonly kind: 'counter'; readonly counter: CounterKey; readonly target: number }
  | { readonly kind: 'isomers'; readonly family: HydrocarbonFamily; readonly carbons: number }

export interface Mission {
  readonly id: string
  readonly area: MissionArea
  readonly title: string
  readonly description: string
  readonly goal: Goal
  readonly points: number
  /** Route where the mission is played. */
  readonly link: string
  /** Curriculum page(s) the mission practises. */
  readonly curriculum: string
}

export interface MissionSnapshot {
  readonly discoveries: readonly string[]
  readonly counters: Counters
  /** "alkan5" → canonical codes of found isomers. */
  readonly isomersFound: Readonly<Record<string, readonly string[]>>
}

export interface MissionProgress {
  readonly current: number
  readonly target: number
  readonly done: boolean
}

/** Key under which found isomers are stored: family + number of carbons, e.g. "alken4". */
export const isomerKey = (family: HydrocarbonFamily, carbons: number): string => `${family}${carbons}`

// The 19 substances of the original 8th-grade game (stages 1–4).
const PRIMARY_SCHOOL = ['H2', 'O2', 'N2', 'Cl2', 'H2O', 'HCl', 'CH4', 'NH3', 'CO', 'CO2', 'NaCl', 'MgO', 'CaO', 'MgCl2', 'H2O2', 'SO2', 'H2SO4', 'NaOH', 'Ca(OH)2']

export const MISSIONS: readonly Mission[] = [
  {
    id: 'lab-ponovitev',
    area: 'laboratorij',
    title: 'Ponovitev osnovne šole',
    description: 'Odkrij vseh 19 snovi iz osnovne šole. Odpre se polica z reagenti za gimnazijske poskuse.',
    goal: { kind: 'discover', ids: PRIMARY_SCHOOL },
    points: 30,
    link: '/sandbox',
    curriculum: 'UN 2025, str. 45–47',
  },
  {
    id: 'lab-halogeni',
    area: 'laboratorij',
    title: 'Fluor in kalij',
    description: 'Z novima atomoma pripravi vodikov fluorid (HF) in kalijev klorid (KCl). Primerjaj polarnost vezi.',
    goal: { kind: 'discover', ids: ['HF', 'KCl'] },
    points: 15,
    link: '/sandbox',
    curriculum: 'UN 2025, str. 46–47',
  },
  {
    id: 'lab-eter',
    area: 'laboratorij',
    title: 'Dietil eter pri 140 °C',
    description: 'Iz etanola in žveplove kisline pripravi dietil eter. Temperatura mora biti med 130 in 155 °C.',
    goal: { kind: 'discover', ids: ['C2H5OC2H5'] },
    points: 25,
    link: '/sandbox',
    curriculum: 'UN 2025, str. 109 (organske reakcije)',
  },
  {
    id: 'lab-eten',
    area: 'laboratorij',
    title: 'Eten pri 170 °C',
    description: 'Iz istih snovi pripravi eten (alken). Kaj se spremeni, če temperaturo zvišaš nad 165 °C?',
    goal: { kind: 'discover', ids: ['C2H4'] },
    points: 25,
    link: '/sandbox',
    curriculum: 'UN 2025, str. 109 (eliminacija)',
  },
  {
    id: 'lab-endotermna',
    area: 'laboratorij',
    title: 'Mrzla reakcija',
    description: 'Izvedi endotermno reakcijo barijevega hidroksida z amonijevim kloridom in opazuj termometer.',
    goal: { kind: 'discover', ids: ['BaCl2'] },
    points: 15,
    link: '/sandbox',
    curriculum: 'UN 2025, str. 60 (eksotermne in endotermne reakcije)',
  },
  {
    id: 'lab-nadaljnja',
    area: 'laboratorij',
    title: 'Toplota sproži reakcijo',
    description: 'Gašeno apno in amonijev klorid reagirata šele nad 60 °C. Segrej ju s toploto druge (eksotermne) reakcije.',
    goal: { kind: 'discover', ids: ['CaCl2'] },
    points: 25,
    link: '/sandbox',
    curriculum: 'UN 2025, str. 60',
  },
  {
    id: 'enacbe-5',
    area: 'enačbe',
    title: 'Urejevalec enačb',
    description: 'Brez pomoči pravilno uredi 5 enačb.',
    goal: { kind: 'counter', counter: 'balanced', target: 5 },
    points: 15,
    link: '/enacbe',
    curriculum: 'UN 2025, str. 60',
  },
  {
    id: 'enacbe-15',
    area: 'enačbe',
    title: 'Mojster koeficientov',
    description: 'Brez pomoči uredi 15 enačb, tudi na napredni ravni.',
    goal: { kind: 'counter', counter: 'balanced', target: 15 },
    points: 30,
    link: '/enacbe',
    curriculum: 'UN 2025, str. 60',
  },
  {
    id: 'naloge-5',
    area: 'računanje',
    title: 'Množinska razmerja',
    description: 'Pravilno reši 5 računskih nalog brez ogleda rešitve.',
    goal: { kind: 'counter', counter: 'stoich', target: 5 },
    points: 20,
    link: '/naloge',
    curriculum: 'UN 2025, str. 54, 60, 62',
  },
  {
    id: 'naloge-15',
    area: 'računanje',
    title: 'Stehiometrija v praksi',
    description: 'Reši 15 nalog, med njimi tudi temperaturne spremembe in vodik, zbran nad vodo.',
    goal: { kind: 'counter', counter: 'stoich', target: 15 },
    points: 40,
    link: '/naloge',
    curriculum: 'UN 2025, str. 62',
  },
  {
    id: 'izomeri-pentan',
    area: 'organska',
    title: 'Izomeri pentana',
    description: 'Najdi in poimenuj vse strukturne izomere s formulo C₅H₁₂.',
    goal: { kind: 'isomers', family: 'alkan', carbons: 5 },
    points: 20,
    link: '/organska',
    curriculum: 'UN 2025, str. 115',
  },
  {
    id: 'izomeri-heksan',
    area: 'organska',
    title: 'Izomeri heksana',
    description: 'Najdi in poimenuj vseh 5 izomerov s formulo C₆H₁₄.',
    goal: { kind: 'isomers', family: 'alkan', carbons: 6 },
    points: 30,
    link: '/organska',
    curriculum: 'UN 2025, str. 115',
  },
  {
    id: 'izomeri-buten',
    area: 'organska',
    title: 'Izomeri butena',
    description: 'Najdi vse strukturne izomere alkenov C₄H₈ (brez stereoizomerov).',
    goal: { kind: 'isomers', family: 'alken', carbons: 4 },
    points: 20,
    link: '/organska',
    curriculum: 'UN 2025, str. 115',
  },
  {
    id: 'izomeri-pentin',
    area: 'organska',
    title: 'Izomeri pentina',
    description: 'Najdi vse alkine s formulo C₅H₈.',
    goal: { kind: 'isomers', family: 'alkin', carbons: 5 },
    points: 20,
    link: '/organska',
    curriculum: 'UN 2025, str. 115',
  },
  {
    id: 'imena-org-10',
    area: 'organska',
    title: 'Imena po IUPAC',
    description: 'Pravilno poimenuj 10 ogljikovodikov.',
    goal: { kind: 'counter', counter: 'isomerNamed', target: 10 },
    points: 25,
    link: '/organska',
    curriculum: 'UN 2025, str. 114–115',
  },
  {
    id: 'imena-binarne-10',
    area: 'imena',
    title: 'Binarne spojine',
    description: 'Pravilno poimenuj ali zapiši 10 binarnih spojin (množilne predpone in oksidacijska števila).',
    goal: { kind: 'counter', counter: 'named', target: 10 },
    points: 25,
    link: '/imena',
    curriculum: 'UN 2025, str. 47–48',
  },
  {
    id: 'oksidacijska-10',
    area: 'imena',
    title: 'Oksidacijska števila',
    description: 'Pravilno določi oksidacijska števila v 10 spojinah.',
    goal: { kind: 'counter', counter: 'oxidation', target: 10 },
    points: 20,
    link: '/imena',
    curriculum: 'UN 2025, str. 47',
  },
  {
    id: 'kviz-5',
    area: 'kviz',
    title: 'Hitri kviz',
    description: 'Po odkritju snovi pravilno odgovori na 5 kratkih vprašanj.',
    goal: { kind: 'counter', counter: 'quizCorrect', target: 5 },
    points: 15,
    link: '/sandbox',
    curriculum: 'UN 2025, str. 45–48',
  },
]

export function missionProgress(mission: Mission, snapshot: MissionSnapshot): MissionProgress {
  const goal = mission.goal
  let current: number
  let target: number
  switch (goal.kind) {
    case 'discover': {
      const found = new Set(snapshot.discoveries)
      current = goal.ids.filter((id) => found.has(id)).length
      target = goal.ids.length
      break
    }
    case 'counter':
      current = Math.min(snapshot.counters[goal.counter], goal.target)
      target = goal.target
      break
    case 'isomers':
      target = isomers(goal.family, goal.carbons).length
      current = Math.min(snapshot.isomersFound[isomerKey(goal.family, goal.carbons)]?.length ?? 0, target)
      break
  }
  return { current, target, done: current >= target }
}

/** Missions finished in this snapshot that were not rewarded yet. */
export function newlyCompleted(snapshot: MissionSnapshot, completed: readonly string[]): Mission[] {
  return MISSIONS.filter((m) => !completed.includes(m.id) && missionProgress(m, snapshot).done)
}

export const AREA_LABELS: Readonly<Record<MissionArea, string>> = {
  laboratorij: 'Laboratorij',
  enačbe: 'Urejanje enačb',
  računanje: 'Računske naloge',
  organska: 'Ogljikovodiki',
  imena: 'Imena spojin',
  kviz: 'Kviz',
}
