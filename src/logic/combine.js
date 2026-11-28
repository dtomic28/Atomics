// Logika združevanja snovi. Datoteka ne uvaža JSON-a neposredno, zato jo lahko
// testiramo v Node.js brez Vite. Za uporabo v aplikaciji glej gameData.js.
import { DEFAULT_LAB, explainUnmet, selectVariant } from '../chem/conditions.ts'

// Ključ recepta ne sme biti odvisen od vrstnega reda: H + Cl in Cl + H sta ista kombinacija.
export function recipeKey(a, b) {
  return [a, b].sort().join('+')
}

// Iz ID-ja, atoma ({ symbol }), snovi ({ id }) ali elementa na platnu ({ substanceId })
// naredi ID snovi, da lahko combine kličemo s tistim, kar je pri roki.
export function toSubstanceId(value) {
  if (typeof value === 'string') return value
  return value?.substanceId ?? value?.id ?? value?.symbol ?? null
}

// Zapis reakcije za prikaz, npr. "H₂ + O → H₂O". Brez koeficientov, ker jih igra ne uči.
export function formatEquation(reactants, products) {
  const side = (items) => items.map((item) => item.formula).join(' + ')
  return `${side(reactants)} → ${side(products)}`
}

// Recipes of the same pair may differ only by their conditions (ethanol + H2SO4 at 140 °C vs 170 °C).
// Two variants without conditions, or with identical conditions, would make the outcome ambiguous.
function assertDistinctVariants(key, variants) {
  const conditionKeys = variants.map((v) => JSON.stringify(v.conditions ?? null))
  if (variants.length > 1 && (conditionKeys.includes('null') || new Set(conditionKeys).size !== conditionKeys.length)) {
    throw new Error(`Podvojen recept: ${key}`)
  }
}

/**
 * Sestavi funkcijo combine nad podanimi podatki.
 *
 * @param {{
 *   atoms: object[],
 *   substances: object[],
 *   recipes: { reactants: string[], products: string[], type?: string, note?: string,
 *              balanced?: string, conditions?: import('../chem/conditions.ts').RecipeConditions }[],
 *   rejections?: { reactants: string[], reason: string }[],
 *   rejectionDefaults?: { metals?: string, default?: string },
 * }} data
 */
export function createCombiner({
  atoms,
  substances,
  recipes,
  rejections = [],
  rejectionDefaults = {},
}) {
  const byId = new Map()
  for (const atom of atoms) {
    byId.set(atom.symbol, { ...atom, id: atom.symbol, formula: atom.symbol, type: 'atom' })
  }
  for (const substance of substances) {
    if (byId.has(substance.id)) throw new Error(`Podvojen ID snovi: ${substance.id}`)
    byId.set(substance.id, { ...substance, type: 'substance' })
  }

  const recipesByKey = new Map()
  for (const recipe of recipes) {
    if (recipe.reactants.length !== 2) {
      throw new Error(`Recept mora imeti točno dva reaktanta: ${recipe.reactants.join(' + ')}`)
    }
    for (const id of [...recipe.reactants, ...recipe.products, ...(recipe.conditions?.catalyst ?? [])]) {
      if (!byId.has(id)) throw new Error(`Recept uporablja neznano snov: ${id}`)
    }
    const key = recipeKey(...recipe.reactants)
    const variants = recipesByKey.get(key) ?? []
    variants.push(recipe)
    assertDistinctVariants(key, variants)
    recipesByKey.set(key, variants)
  }

  const rejectionsByKey = new Map()
  for (const { reactants, reason } of rejections) {
    for (const id of reactants) {
      if (!byId.has(id)) throw new Error(`Zavrnitev uporablja neznano snov: ${id}`)
    }
    const key = recipeKey(...reactants)
    if (recipesByKey.has(key)) throw new Error(`Zavrnjena kombinacija je tudi recept: ${key}`)
    rejectionsByKey.set(key, reason)
  }

  const getSubstance = (id) => byId.get(id) ?? null
  const isFragment = (id) => getSubstance(id)?.kind === 'fragment'
  // Fragmenti in dodatne snovi (countsInProgress: false, npr. SO₃) ne štejejo v napredek x/19.
  const countsInProgress = (id) => {
    const substance = getSubstance(id)
    return substance?.type === 'substance' && !isFragment(id) && substance.countsInProgress !== false
  }
  // Catalysts come from the recipes' conditions (single source of truth), not from a separate list.
  const catalystIds = new Set(recipes.flatMap((r) => r.conditions?.catalyst ?? []))
  const isCatalyst = (id) => catalystIds.has(id)
  const nameOf = (id) => getSubstance(id)?.formula ?? id
  // "etil hidrogensulfat (C₂H₅OSO₃H)" – names help more than formulas in hints.
  const labelOf = (id) => {
    const substance = getSubstance(id)
    return substance?.name ? `${substance.name} (${substance.formula})` : id
  }

  function describe(recipe, idA, idB) {
    // Keep the learner's order of reactants for display, as before.
    const reactants = [getSubstance(idA), getSubstance(idB)]
    const products = recipe.products.map(getSubstance)
    return {
      product: products[0],
      products,
      reactants,
      equation: formatEquation(reactants, products),
      balanced: recipe.balanced ?? null,
      type: recipe.type ?? null,
      note: recipe.note ?? null,
      conditions: recipe.conditions ?? null,
    }
  }

  /**
   * Full outcome of bringing a and b together in a lab with the given conditions:
   *   { status: 'ok', ...result }                         – the reaction runs
   *   { status: 'unmet', recipe, unmet, reason, ... }     – a recipe exists but the lab is not right
   *   { status: 'none' }                                  – nothing happens
   */
  function react(a, b, lab = DEFAULT_LAB) {
    const idA = toSubstanceId(a)
    const idB = toSubstanceId(b)
    if (!idA || !idB) return { status: 'none' }
    const variants = recipesByKey.get(recipeKey(idA, idB))
    if (!variants) return { status: 'none' }
    const selection = selectVariant(
      variants.map((recipe) => ({ recipe, conditions: recipe.conditions })),
      lab,
    )
    const result = describe(selection.recipe, idA, idB)
    if (selection.status === 'ok') return { status: 'ok', ...result }
    return {
      status: 'unmet',
      ...result,
      unmet: selection.unmet,
      reason: [explainUnmet(selection.unmet, nameOf), variantsHint(variants)].filter(Boolean).join(' '),
    }
  }

  // When a pair has several temperature windows, list them all: that is the point of the experiment.
  function variantsHint(variants) {
    if (variants.length < 2) return variants[0]?.note ?? ''
    return variants
      .map((v) => {
        const { minTemp, maxTemp } = v.conditions ?? {}
        const range = maxTemp !== undefined ? `Pri ${minTemp ?? '?'}–${maxTemp} °C` : `Nad ${minTemp} °C`
        return `${range}: ${v.products.map(labelOf).join(' + ')}.`
      })
      .join(' ')
  }

  /**
   * Preveri, ali kombinacija a + b ustreza receptu, ki v danem laboratoriju poteče.
   * Vrne null, če recepta ni (ali pogoji niso izpolnjeni), sicer
   * { product, products, reactants, equation, type, note }, kjer je product glavna nova
   * snov, ostali products pa ostanki (npr. H₂ + O → OH + H).
   * type je 'elementary' (dejanski trk delcev), 'net' (šolska reakcija) ali 'lab'
   * (laboratorijska reakcija z urejeno enačbo v polju balanced).
   */
  function combine(a, b, lab = DEFAULT_LAB) {
    const outcome = react(a, b, lab)
    if (outcome.status !== 'ok') return null
    const { status: _status, ...result } = outcome
    return result
  }

  /**
   * Razlaga, zakaj se a in b ne združita (za povratno informacijo, US10).
   * Vrne null, če reakcija v danem laboratoriju poteče; sicer razlago manjkajočih pogojev,
   * posebno razlago za ta par, razlago za katalizator, dve kovini ali splošno besedilo.
   */
  function explainRejection(a, b, lab = DEFAULT_LAB) {
    const idA = toSubstanceId(a)
    const idB = toSubstanceId(b)
    const outcome = react(idA, idB, lab)
    if (outcome.status === 'ok') return null
    if (outcome.status === 'unmet') return outcome.reason
    const key = recipeKey(idA, idB)
    if (rejectionsByKey.has(key)) return rejectionsByKey.get(key)

    const isMetal = (id) => getSubstance(id)?.group === 'kovina'
    if (isMetal(idA) && isMetal(idB) && rejectionDefaults.metals) return rejectionDefaults.metals

    const catalyst = [idA, idB].find(isCatalyst)
    if (catalyst) {
      return `${nameOf(catalyst)} je katalizator: ne reagira sam, ampak pospeši reakcijo drugih snovi. Postavi ga na platno in združi reaktanta.`
    }

    return rejectionDefaults.default ?? 'Ti delci ne tvorijo stabilne snovi.'
  }

  const allSubstances = substances.map((s) => byId.get(s.id))

  return {
    combine,
    react,
    explainRejection,
    getSubstance,
    isFragment,
    isCatalyst,
    countsInProgress,
    allSubstances,
    recipes,
  }
}
