// Reactions for stoichiometry tasks: the list "Predlogi eksperimentov" from UN 2025 (p. 62).
// Equations are stored UNBALANCED on purpose: the balancer derives the coefficients, and
// reactions.test.ts pins the expected coefficients, so a typo in a formula fails a test instead of
// silently producing wrong answers.
//
// Reaction enthalpies (kJ per mole of the reaction as balanced) come from standard enthalpies of
// formation (NBS tables; aqueous ions at infinite dilution), rounded to 3 significant figures:
//   Mg + 2 HCl(aq):  ΔfH(MgCl2, aq) − 2·ΔfH(HCl, aq) = −801.2 − 2(−167.2) = −467 kJ/mol
//   Ca + 2 HCl(aq):  −877.1 + 334.3 = −543 kJ/mol
//   Zn + 2 HCl(aq):  −488.2 + 334.3 = −154 kJ/mol
//   Zn + CuSO4(aq):  ΔfH(Zn²⁺, aq) − ΔfH(Cu²⁺, aq) = −153.9 − 64.8 = −219 kJ/mol
// Combustion enthalpies (to liquid water): propane −2220, butane −2878 (per mol butane, so −5756 for
// 2 C4H10 as balanced), ethanol −1367 kJ/mol.

export type TaskKind =
  | 'amount-ratio'
  | 'mass-to-mass'
  | 'mass-to-gas'
  | 'gas-to-mass'
  | 'heat'
  | 'temperature-change'
  | 'solution-temperature-change'
  | 'gas-over-water'

export interface StoichReaction {
  readonly id: string
  /** Short Slovenian title shown in the task picker. */
  readonly title: string
  /** Unbalanced equation in ASCII notation; species formulas must match `names` keys. */
  readonly equation: string
  /** Slovenian names of the species, keyed by formula. */
  readonly names: Readonly<Record<string, string>>
  /** Everyday context: links the task to something the learner knows. */
  readonly context: string
  /** Reaction enthalpy ΔrH in kJ for the equation as balanced (negative = exothermic). */
  readonly enthalpy?: number
  /** Catalyst or conditions written above the arrow. */
  readonly over?: string
  /** Net ionic equation for ionic reactions. */
  readonly ionic?: string
  /** Templates that make sense for this reaction, with the species they use. */
  readonly tasks: readonly TaskSpec[]
}

export interface TaskSpec {
  readonly kind: TaskKind
  /** Species whose amount is given. */
  readonly given: string
  /** Species that is asked for. */
  readonly asked: string
  /** Range for the given value: grams, litres or mL (gas-over-water), mol for amount-ratio. */
  readonly range: readonly [number, number]
}

export const STOICH_REACTIONS: readonly StoichReaction[] = [
  {
    id: 'h2o2-razpad',
    title: 'Razpad vodikovega peroksida',
    equation: 'H2O2 -> H2O + O2',
    over: 'MnO₂',
    names: { H2O2: 'vodikov peroksid', H2O: 'voda', O2: 'kisik' },
    context: 'Vodikov peroksid je v razkužilih za rane; ob stiku s krvjo (encim katalaza) se peni zaradi kisika.',
    tasks: [
      { kind: 'mass-to-gas', given: 'H2O2', asked: 'O2', range: [1, 20] },
      { kind: 'amount-ratio', given: 'H2O2', asked: 'O2', range: [0.1, 4] },
      { kind: 'mass-to-mass', given: 'H2O2', asked: 'H2O', range: [1, 20] },
    ],
  },
  {
    id: 'kclo3-razpad',
    title: 'Razpad kalijevega klorata(V)',
    equation: 'KClO3 -> KCl + O2',
    over: 'MnO₂, segrevanje',
    names: { KClO3: 'kalijev klorat(V)', KCl: 'kalijev klorid', O2: 'kisik' },
    context: 'Kalijev klorat(V) je oksidant v vžigalicah in ognjemetih; v laboratoriju iz njega pripravimo kisik.',
    tasks: [
      { kind: 'mass-to-gas', given: 'KClO3', asked: 'O2', range: [2, 25] },
      { kind: 'mass-to-mass', given: 'KClO3', asked: 'KCl', range: [2, 25] },
      { kind: 'amount-ratio', given: 'KClO3', asked: 'O2', range: [0.2, 3] },
    ],
  },
  {
    id: 'caco3-hcl',
    title: 'Kalcijev karbonat in klorovodikova kislina',
    equation: 'CaCO3 + HCl -> CaCl2 + CO2 + H2O',
    names: { CaCO3: 'kalcijev karbonat', HCl: 'vodikov klorid', CaCl2: 'kalcijev klorid', CO2: 'ogljikov dioksid', H2O: 'voda' },
    context: 'Tako s kislino odstranimo vodni kamen (kotlovec) in ločimo apnenec od dolomita.',
    tasks: [
      { kind: 'mass-to-gas', given: 'CaCO3', asked: 'CO2', range: [1, 50] },
      { kind: 'mass-to-mass', given: 'CaCO3', asked: 'HCl', range: [1, 50] },
      { kind: 'gas-to-mass', given: 'CO2', asked: 'CaCO3', range: [0.2, 5] },
    ],
  },
  {
    id: 'zn-hcl',
    title: 'Cink in klorovodikova kislina',
    equation: 'Zn + HCl -> ZnCl2 + H2',
    names: { Zn: 'cink', HCl: 'vodikov klorid', ZnCl2: 'cinkov klorid', H2: 'vodik' },
    context: 'Klasična laboratorijska priprava vodika (Kippov aparat).',
    tasks: [
      { kind: 'mass-to-gas', given: 'Zn', asked: 'H2', range: [0.5, 20] },
      { kind: 'gas-to-mass', given: 'H2', asked: 'Zn', range: [0.1, 5] },
      { kind: 'mass-to-mass', given: 'Zn', asked: 'ZnCl2', range: [0.5, 20] },
    ],
  },
  {
    id: 'nahco3-ocetna',
    title: 'Natrijev hidrogenkarbonat in ocetna kislina',
    equation: 'NaHCO3 + CH3COOH -> CH3COONa + CO2 + H2O',
    names: {
      NaHCO3: 'natrijev hidrogenkarbonat',
      CH3COOH: 'etanojska (ocetna) kislina',
      CH3COONa: 'natrijev etanoat (acetat)',
      CO2: 'ogljikov dioksid',
      H2O: 'voda',
    },
    context: 'Soda bikarbona in kis: tako »vzhaja« testo s pecilnim praškom in deluje šolski »vulkan«.',
    tasks: [
      { kind: 'mass-to-gas', given: 'NaHCO3', asked: 'CO2', range: [1, 20] },
      { kind: 'mass-to-mass', given: 'NaHCO3', asked: 'CH3COOH', range: [1, 20] },
    ],
  },
  {
    id: 'nahco3-hcl',
    title: 'Natrijev hidrogenkarbonat in klorovodikova kislina',
    equation: 'NaHCO3 + HCl -> NaCl + CO2 + H2O',
    names: { NaHCO3: 'natrijev hidrogenkarbonat', HCl: 'vodikov klorid', NaCl: 'natrijev klorid', CO2: 'ogljikov dioksid', H2O: 'voda' },
    context: 'Zdravila proti zgagi (antacidi) nevtralizirajo odvečno želodčno (klorovodikovo) kislino.',
    tasks: [
      { kind: 'mass-to-mass', given: 'HCl', asked: 'NaHCO3', range: [0.2, 5] },
      { kind: 'mass-to-gas', given: 'NaHCO3', asked: 'CO2', range: [0.5, 10] },
    ],
  },
  {
    id: 'mg-zrak',
    title: 'Gorenje magnezija na zraku',
    equation: 'Mg + O2 -> MgO',
    names: { Mg: 'magnezij', O2: 'kisik', MgO: 'magnezijev oksid' },
    context: 'Magnezij gori z bleščečo belo svetlobo (stare bliskavice, ognjemeti). Na zraku nastane tudi nekaj Mg₃N₂.',
    tasks: [
      { kind: 'mass-to-mass', given: 'Mg', asked: 'MgO', range: [0.2, 10] },
      { kind: 'mass-to-gas', given: 'Mg', asked: 'O2', range: [0.2, 10] },
    ],
  },
  {
    id: 's-zrak',
    title: 'Gorenje žvepla na zraku',
    equation: 'S + O2 -> SO2',
    names: { S: 'žveplo', O2: 'kisik', SO2: 'žveplov dioksid' },
    context: 'Žveplov dioksid nastaja pri gorenju fosilnih goriv z žveplom in povzroča kisli dež; z njim žveplajo vino.',
    tasks: [
      { kind: 'mass-to-gas', given: 'S', asked: 'SO2', range: [0.5, 30] },
      { kind: 'mass-to-mass', given: 'S', asked: 'SO2', range: [0.5, 30] },
    ],
  },
  {
    id: 'ionska-agcl',
    title: 'Ionska reakcija: obarjanje srebrovega klorida',
    equation: 'AgNO3 + NaCl -> AgCl + NaNO3',
    ionic: 'Ag+ + Cl- -> AgCl',
    names: { AgNO3: 'srebrov nitrat', NaCl: 'natrijev klorid', AgCl: 'srebrov klorid', NaNO3: 'natrijev nitrat' },
    context: 'Z raztopino AgNO₃ dokazujemo kloridne ione, npr. v vodi iz pipe ali v morski vodi.',
    tasks: [{ kind: 'mass-to-mass', given: 'NaCl', asked: 'AgCl', range: [0.1, 5] }],
  },
  {
    id: 'ionska-pbi2',
    title: 'Ionska reakcija: obarjanje svinčevega(II) jodida',
    equation: 'Pb(NO3)2 + KI -> PbI2 + KNO3',
    ionic: 'Pb^2+ + I- -> PbI2',
    names: { 'Pb(NO3)2': 'svinčev(II) nitrat', KI: 'kalijev jodid', PbI2: 'svinčev(II) jodid', KNO3: 'kalijev nitrat' },
    context: 'Rumena oborina »zlatega dežja« je znan šolski poskus; svinčeve spojine so strupene.',
    tasks: [
      { kind: 'mass-to-mass', given: 'KI', asked: 'PbI2', range: [0.5, 10] },
      { kind: 'mass-to-mass', given: 'Pb(NO3)2', asked: 'KI', range: [0.5, 10] },
    ],
  },
  {
    id: 'ionska-baso4',
    title: 'Ionska reakcija: obarjanje barijevega sulfata',
    equation: 'BaCl2 + Na2SO4 -> BaSO4 + NaCl',
    ionic: 'Ba^2+ + SO4^2- -> BaSO4',
    names: { BaCl2: 'barijev klorid', Na2SO4: 'natrijev sulfat', BaSO4: 'barijev sulfat', NaCl: 'natrijev klorid' },
    context: 'Netopni BaSO₄ pacienti popijejo kot kontrastno sredstvo za rentgensko slikanje prebavil.',
    tasks: [{ kind: 'mass-to-mass', given: 'Na2SO4', asked: 'BaSO4', range: [0.5, 10] }],
  },
  {
    id: 'propan',
    title: 'Gorenje propana',
    equation: 'C3H8 + O2 -> CO2 + H2O',
    enthalpy: -2220,
    names: { C3H8: 'propan', O2: 'kisik', CO2: 'ogljikov dioksid', H2O: 'voda' },
    context: 'Utekočinjeni naftni plin (UNP) v jeklenkah za žar in kampiranje je zmes propana in butana.',
    tasks: [
      { kind: 'heat', given: 'C3H8', asked: 'C3H8', range: [10, 500] },
      { kind: 'mass-to-gas', given: 'C3H8', asked: 'CO2', range: [10, 500] },
      { kind: 'mass-to-gas', given: 'C3H8', asked: 'O2', range: [10, 200] },
    ],
  },
  {
    id: 'butan',
    title: 'Gorenje butana',
    equation: 'C4H10 + O2 -> CO2 + H2O',
    enthalpy: -5756,
    names: { C4H10: 'butan', O2: 'kisik', CO2: 'ogljikov dioksid', H2O: 'voda' },
    context: 'Butan je gorivo v vžigalnikih in plinskih kartušah.',
    tasks: [
      { kind: 'heat', given: 'C4H10', asked: 'C4H10', range: [1, 300] },
      { kind: 'mass-to-mass', given: 'C4H10', asked: 'H2O', range: [1, 300] },
    ],
  },
  {
    id: 'etanol',
    title: 'Gorenje etanola',
    equation: 'C2H5OH + O2 -> CO2 + H2O',
    enthalpy: -1367,
    names: { C2H5OH: 'etanol', O2: 'kisik', CO2: 'ogljikov dioksid', H2O: 'voda' },
    context: 'Etanol je bioetanol v bencinu (E10) in gorivo v špiritnih gorilnikih.',
    tasks: [
      { kind: 'heat', given: 'C2H5OH', asked: 'C2H5OH', range: [1, 100] },
      { kind: 'mass-to-gas', given: 'C2H5OH', asked: 'CO2', range: [1, 100] },
    ],
  },
  {
    id: 'zn-cuso4',
    title: 'Cink in raztopina bakrovega(II) sulfata',
    equation: 'Zn + CuSO4 -> ZnSO4 + Cu',
    ionic: 'Zn + Cu^2+ -> Zn^2+ + Cu',
    enthalpy: -219,
    names: { Zn: 'cink', CuSO4: 'bakrov(II) sulfat', ZnSO4: 'cinkov sulfat', Cu: 'baker' },
    context: 'Bolj reaktivna kovina izpodrine manj reaktivno iz raztopine; na cinku se izloča rdečkast baker.',
    tasks: [
      { kind: 'solution-temperature-change', given: 'CuSO4', asked: 'CuSO4', range: [25, 100] },
      { kind: 'mass-to-mass', given: 'Zn', asked: 'Cu', range: [0.5, 10] },
    ],
  },
  {
    id: 'mg-hcl-toplota',
    title: 'Magnezij in klorovodikova kislina (temperaturna sprememba)',
    equation: 'Mg + HCl -> MgCl2 + H2',
    enthalpy: -467,
    names: { Mg: 'magnezij', HCl: 'vodikov klorid', MgCl2: 'magnezijev klorid', H2: 'vodik' },
    context: 'Reakcija je izrazito eksotermna: epruveta se med raztapljanjem magnezija opazno segreje.',
    tasks: [
      { kind: 'temperature-change', given: 'Mg', asked: 'Mg', range: [0.05, 0.25] },
      { kind: 'heat', given: 'Mg', asked: 'Mg', range: [0.1, 5] },
    ],
  },
  {
    id: 'ca-hcl-toplota',
    title: 'Kalcij in klorovodikova kislina (temperaturna sprememba)',
    equation: 'Ca + HCl -> CaCl2 + H2',
    enthalpy: -543,
    names: { Ca: 'kalcij', HCl: 'vodikov klorid', CaCl2: 'kalcijev klorid', H2: 'vodik' },
    context: 'Kalcij reagira s kislino še burneje kot magnezij.',
    tasks: [{ kind: 'temperature-change', given: 'Ca', asked: 'Ca', range: [0.05, 0.3] }],
  },
  {
    id: 'zn-hcl-toplota',
    title: 'Cink in klorovodikova kislina (temperaturna sprememba)',
    equation: 'Zn + HCl -> ZnCl2 + H2',
    enthalpy: -154,
    names: { Zn: 'cink', HCl: 'vodikov klorid', ZnCl2: 'cinkov klorid', H2: 'vodik' },
    context: 'Primerjaj z magnezijem: pri enaki množini kovine se sprosti precej manj toplote.',
    tasks: [{ kind: 'temperature-change', given: 'Zn', asked: 'Zn', range: [0.2, 2] }],
  },
  {
    id: 'baoh2-nh4cl',
    title: 'Barijev hidroksid in amonijev klorid (endotermna reakcija)',
    equation: 'Ba(OH)2·8H2O + NH4Cl -> BaCl2 + NH3 + H2O',
    names: {
      'Ba(OH)2·8H2O': 'barijev hidroksid oktahidrat',
      NH4Cl: 'amonijev klorid',
      BaCl2: 'barijev klorid',
      NH3: 'amonijak',
      H2O: 'voda',
    },
    context: 'Zmes trdnih snovi se tako ohladi, da čaša primrzne na mokro desko: reakcija toploto veže (ΔrH > 0).',
    tasks: [
      { kind: 'mass-to-mass', given: 'Ba(OH)2·8H2O', asked: 'NH4Cl', range: [5, 40] },
      { kind: 'mass-to-gas', given: 'NH4Cl', asked: 'NH3', range: [1, 20] },
    ],
  },
  {
    id: 'vodik-nad-vodo',
    title: 'Masa kovine iz prostornine vodika, zbranega nad vodo',
    equation: 'Mg + HCl -> MgCl2 + H2',
    names: { Mg: 'magnezij', HCl: 'vodikov klorid', MgCl2: 'magnezijev klorid', H2: 'vodik' },
    context: 'Vodik lovimo v merilnem valju, napolnjenem z vodo; zbrani plin je nasičen z vodno paro.',
    tasks: [{ kind: 'gas-over-water', given: 'H2', asked: 'Mg', range: [20, 100] }],
  },
  {
    id: 'vodik-nad-vodo-zn',
    title: 'Masa cinka iz prostornine vodika, zbranega nad vodo',
    equation: 'Zn + HCl -> ZnCl2 + H2',
    names: { Zn: 'cink', HCl: 'vodikov klorid', ZnCl2: 'cinkov klorid', H2: 'vodik' },
    context: 'Enak poskus s cinkom: pri enaki prostornini vodika je masa kovine večja, ker ima Zn večjo molsko maso.',
    tasks: [{ kind: 'gas-over-water', given: 'H2', asked: 'Zn', range: [20, 100] }],
  },
]

export const getStoichReaction = (id: string): StoichReaction | undefined =>
  STOICH_REACTIONS.find((r) => r.id === id)
