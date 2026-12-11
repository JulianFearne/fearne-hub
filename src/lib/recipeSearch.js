// Searching, filtering and sorting the recipe list in the browser. The list
// holds summary rows (see fetchRecipes in recipesData.js), including
// ingredient_names once the search migration has been run.

export const TIME_LIMITS = [
  { id: 20, label: 'Under 20 min' },
  { id: 30, label: 'Under 30 min' },
  { id: 60, label: 'Under 1 hour' },
]

export const DIFFICULTIES = ['Easy', 'Medium', 'Hard']

export const SORTS = [
  { id: 'best', label: 'Best match' },
  { id: 'newest', label: 'Newest' },
  { id: 'az', label: 'A to Z' },
  { id: 'quickest', label: 'Quickest' },
  { id: 'fewest', label: 'Fewest ingredients' },
]

export const EMPTY_FILTERS = {
  category: 'all',
  query: '',
  have: [],
  avoid: [],
  time: null,
  difficulty: null,
  tags: [],
  favouritesOnly: false,
  searchMethod: false,
  sort: 'best',
}

// How many filters (besides category and the search box) are switched on.
export function activeFilterCount(f) {
  return (
    (f.have.length ? 1 : 0) +
    (f.avoid.length ? 1 : 0) +
    (f.time ? 1 : 0) +
    (f.difficulty ? 1 : 0) +
    f.tags.length +
    (f.favouritesOnly ? 1 : 0) +
    (f.searchMethod ? 1 : 0)
  )
}

// ---------- reading times ----------

// Total minutes from free text like "45 min", "1 hr 30 mins", "1½ hours",
// "Prep 15 min, cook 30 min" (added up) or "20-25 minutes" (the longer end).
// null when there's no time in it ("Overnight", blank).
export function parseMinutes(text) {
  if (text == null) return null
  const s = String(text)
    .toLowerCase()
    .replace(/(\d)\s*½/g, '$1.5')
    .replace(/½/g, '0.5')
    .replace(/(\d)\s*¼/g, '$1.25')
    .replace(/¼/g, '0.25')
    .replace(/(\d)\s*¾/g, '$1.75')
    .replace(/¾/g, '0.75')
  const re = /(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?\s*(hours?|hrs?|h|minutes?|mins?|m)(?![a-z])/g
  let total = 0
  let found = false
  let m
  while ((m = re.exec(s))) {
    const value = m[2] != null ? +m[2] : +m[1]
    total += m[3].startsWith('h') ? value * 60 : value
    found = true
  }
  if (found) return Math.round(total)
  const bare = s.match(/^\s*(\d+)\s*$/)
  return bare ? +bare[1] : null
}

// ---------- the search index ----------

// Words of a search, lower case. Quotes keep a phrase together:
// "slow cooker" beef.
export function splitWords(query) {
  const words = []
  const re = /"([^"]+)"|(\S+)/g
  let m
  while ((m = re.exec(query.toLowerCase()))) {
    const w = (m[1] ?? m[2]).trim()
    if (w) words.push(w)
  }
  return words
}

// Works out, once per load, what each recipe needs for searching.
export function buildIndex(recipes, categoryLabel) {
  const index = new Map()
  for (const r of recipes) {
    const names = typeof r.ingredient_names === 'string' ? r.ingredient_names : null
    const tags = (r.tags || []).map((t) => String(t).toLowerCase().trim())
    index.set(r.id, {
      title: (r.title || '').toLowerCase(),
      text: [r.title, ...(r.tags || []), categoryLabel(r.category), names || ''].join('\n').toLowerCase(),
      names,
      ingredientCount: names ? names.split('\n').filter(Boolean).length : null,
      tags,
      minutes: parseMinutes(r.time),
      created: r.created_at || '',
    })
  }
  return index
}

// The most used tags, most common first, written the way they're most
// often written.
export function topTags(recipes) {
  const counts = new Map()
  for (const r of recipes) {
    for (const t of r.tags || []) {
      const key = String(t).toLowerCase().trim()
      if (!key) continue
      const entry = counts.get(key) || { key, count: 0, spellings: new Map() }
      entry.count += 1
      entry.spellings.set(t.trim(), (entry.spellings.get(t.trim()) || 0) + 1)
      counts.set(key, entry)
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
    .map((e) => ({
      key: e.key,
      count: e.count,
      label: [...e.spellings.entries()].sort((a, b) => b[1] - a[1])[0][0],
    }))
}

// ---------- filtering ----------

// Applies every filter except category. Returns [{ recipe, haveMatched }]
// and per-category counts, so the category chips can show how many each
// would give with the other filters as they are.
//   methodIds: Set of ids whose method matched the search words (or null)
//   favourites: Set of starred ids (or null)
export function filterRecipes(recipes, index, f, { methodIds = null, favourites = null } = {}) {
  const words = splitWords(f.query)
  const have = f.have
  const avoid = f.avoid
  const tags = f.tags
  // With several "have" ingredients, recipes missing one still show (below
  // the ones that use them all); with one, it must be there.
  const haveNeeded = have.length ? Math.max(1, have.length - 1) : 0

  const matched = []
  for (const r of recipes) {
    const x = index.get(r.id)
    if (!x) continue
    if (f.favouritesOnly && !(favourites && favourites.has(r.id))) continue
    if (f.difficulty && r.difficulty !== f.difficulty) continue
    if (f.time && (x.minutes == null || x.minutes > f.time)) continue
    if (tags.length && !tags.every((t) => x.tags.includes(t))) continue
    if (words.length && !words.every((w) => x.text.includes(w)) && !(methodIds && methodIds.has(r.id))) continue

    let haveMatched = 0
    if (have.length || avoid.length) {
      // No ingredient names (the search migration not run yet): the
      // ingredient filters can't apply, so they're ignored.
      if (x.names != null) {
        if (avoid.some((a) => x.names.includes(a))) continue
        haveMatched = have.filter((h) => x.names.includes(h)).length
        if (haveMatched < haveNeeded) continue
      }
    }
    matched.push({ recipe: r, haveMatched })
  }
  return { matched, words }
}

// ---------- sorting ----------

function relevance(item, x, words, query) {
  let score = item.haveMatched * 100
  if (words.length) {
    const q = query.trim().toLowerCase()
    if (q && x.title.includes(q)) score += 30
    if (words.every((w) => x.title.includes(w))) score += 20
    else score += words.filter((w) => x.title.includes(w)).length * 5
  }
  return score
}

const byNewest = (xa, xb) => (xb.created > xa.created ? 1 : xb.created < xa.created ? -1 : 0)

export function sortRecipes(items, index, sort, { words, query }) {
  const list = [...items]
  const x = (it) => index.get(it.recipe.id)
  switch (sort) {
    case 'az':
      list.sort((a, b) => x(a).title.localeCompare(x(b).title))
      break
    case 'quickest':
      list.sort((a, b) => (x(a).minutes ?? Infinity) - (x(b).minutes ?? Infinity) || byNewest(x(a), x(b)))
      break
    case 'fewest':
      list.sort(
        (a, b) => (x(a).ingredientCount ?? Infinity) - (x(b).ingredientCount ?? Infinity) || byNewest(x(a), x(b))
      )
      break
    case 'best':
      list.sort(
        (a, b) => relevance(b, x(b), words, query) - relevance(a, x(a), words, query) || byNewest(x(a), x(b))
      )
      break
    default:
      list.sort((a, b) => byNewest(x(a), x(b)))
  }
  return list
}
