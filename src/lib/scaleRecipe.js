// Scales a recipe's ingredient amounts to a different number of servings,
// rounding each one to something you can actually measure out: whole eggs,
// half onions, quarter teaspoons, grams to the nearest 5 or 10, and so on.
//
// Amounts are free text ("500g", "2 x 400g tins", "1½ tbsp", "2-3", "to
// taste"), so this reads a leading quantity and an optional unit, and leaves
// anything it can't read exactly as it was.

// ---------- reading quantities ----------

const UNICODE_FRACTIONS = {
  '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3,
  '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875, '⅕': 0.2,
}
const UF = Object.keys(UNICODE_FRACTIONS).join('')

// One number: "1 1/2", "1½", "1/2", "½", "1.5", "2".
const NUM = `(?:\\d+\\s+\\d+\\/\\d+|\\d+\\s*[${UF}]|\\d+\\/\\d+|[${UF}]|\\d+(?:\\.\\d+)?)`
// A number, or a range of two: "2-3", "2 – 3", "2 to 3".
const QTY_RE = new RegExp(`^(${NUM})(?:\\s*(?:-|–|to)\\s*(${NUM}))?`)

function parseNumber(s) {
  s = s.trim()
  let m
  if ((m = s.match(/^(\d+)\s+(\d+)\/(\d+)$/))) return +m[1] + +m[2] / +m[3]
  if ((m = s.match(new RegExp(`^(\\d+)\\s*([${UF}])$`)))) return +m[1] + UNICODE_FRACTIONS[m[2]]
  if ((m = s.match(/^(\d+)\/(\d+)$/))) return +m[2] ? +m[1] / +m[2] : NaN
  if (UNICODE_FRACTIONS[s] != null) return UNICODE_FRACTIONS[s]
  return parseFloat(s)
}

// ---------- units ----------

// Each unit: its kind, the label to write, and how to round it.
const UNITS = {
  g: { kind: 'g', label: 'g' },
  kg: { kind: 'kg', label: 'kg' },
  ml: { kind: 'ml', label: 'ml' },
  l: { kind: 'l', label: 'l' },
  tsp: { kind: 'tsp', label: 'tsp' },
  tbsp: { kind: 'tbsp', label: 'tbsp' },
  cup: { kind: 'cup', label: 'cup' },
  oz: { kind: 'oz', label: 'oz' },
  lb: { kind: 'lb', label: 'lb' },
}
const UNIT_WORDS = [
  [/^(?:kilograms?|kilos?|kgs?)\b/i, 'kg'],
  [/^(?:grams?|grammes?|gr|g)\b/i, 'g'],
  [/^(?:millilitres?|milliliters?|mls?)\b/i, 'ml'],
  [/^(?:litres?|liters?|ltrs?|l)\b/i, 'l'],
  [/^(?:teaspoons?|tsps?|tsp\.?)(?=\W|$)/i, 'tsp'],
  [/^(?:tablespoons?|tbsps?|tbs|tbsp\.?)(?=\W|$)/i, 'tbsp'],
  [/^cups?\b/i, 'cup'],
  [/^(?:fl\.?\s*oz)\b/i, null], // fluid ounces: leave alone, too rare to round well
  [/^(?:ounces?|oz)\b/i, 'oz'],
  [/^(?:pounds?|lbs?)\b/i, 'lb'],
]

function readUnit(rest) {
  for (const [re, key] of UNIT_WORDS) {
    const m = rest.match(re)
    if (m) return key ? { key, text: m[0] } : { key: 'unknown', text: m[0] }
  }
  return null
}

// ---------- items you count ----------

// Things that only come whole: you can't use half an egg or half a tin.
const WHOLE_ONLY = [
  'egg', 'yolk', 'clove', 'tin', 'tinned', 'can', 'canned', 'jar', 'sheet', 'pack', 'packet',
  'sachet', 'cube', 'slice', 'rasher', 'sausage', 'bay', 'star anise', 'pod',
  'stick', 'sprig', 'tortilla', 'wrap', 'bun', 'roll', 'pitta', 'naan', 'fillet',
  'breast', 'thigh', 'drumstick', 'chop', 'steak', 'biscuit', 'cracker', 'leaf',
  'leaves', 'bag', 'pinch', 'dash', 'splash', 'handful',
]
// Things that halve happily: half an onion or half a lemon is normal.
const HALVES_OK = [
  'onion', 'shallot', 'lemon', 'lime', 'orange', 'pepper', 'chilli', 'chili',
  'avocado', 'cucumber', 'aubergine', 'courgette', 'zucchini', 'tomato', 'apple',
  'pear', 'banana', 'cabbage', 'lettuce', 'cauliflower', 'broccoli', 'squash',
  'potato', 'sweet potato', 'carrot', 'leek', 'celery', 'fennel', 'mango',
  'bunch', 'block', 'bar', 'loaf', 'baguette', 'chicken', 'cucumber',
]

// Whole words only, singular or plural: "tin" matches "tins" but not "tinned".
function mentions(text, words) {
  const t = text.toLowerCase()
  return words.some((w) => new RegExp(`\\b${w}(?:e?s)?\\b`).test(t))
}

// ---------- rounding ----------

function roundTo(v, step) {
  return Math.round(v / step) * step
}

// Grams and millilitres: finer steps for small amounts.
function roundMetric(v) {
  if (v < 2) return Math.max(0.5, roundTo(v, 0.5))
  if (v < 10) return Math.round(v)
  if (v < 250) return roundTo(v, 5)
  if (v < 1000) return roundTo(v, 25)
  return roundTo(v, 50)
}

// Returns { value, unit } in the most sensible unit after rounding.
function roundMeasured(v, key) {
  switch (key) {
    case 'kg':
      if (v < 1) return { value: roundMetric(v * 1000), unit: 'g' }
      return { value: roundTo(v, 0.05), unit: 'kg' }
    case 'l':
      if (v < 1) return { value: roundMetric(v * 1000), unit: 'ml' }
      return { value: roundTo(v, 0.05), unit: 'l' }
    case 'g':
    case 'ml': {
      const r = roundMetric(v)
      if (r >= 1000) return { value: r / 1000, unit: key === 'g' ? 'kg' : 'l' }
      return { value: r, unit: key }
    }
    case 'tbsp': {
      if (v < 0.75) return roundMeasured(v * 3, 'tsp')
      return { value: Math.max(0.5, roundTo(v, 0.5)), unit: 'tbsp' }
    }
    case 'tsp': {
      const r = v < 0.5 ? Math.max(0.125, roundTo(v, 0.125)) : roundTo(v, 0.25)
      // 3 tsp, 6 tsp... read better as tablespoons.
      if (r >= 3 && Number.isInteger(r / 3)) return { value: r / 3, unit: 'tbsp' }
      return { value: r, unit: 'tsp' }
    }
    case 'cup': {
      if (v < 0.25) return roundMeasured(v * 16, 'tbsp')
      return { value: roundTo(v, 0.25), unit: 'cup' }
    }
    case 'oz':
      if (v >= 16) return { value: roundTo(v / 16, 0.25), unit: 'lb' }
      return { value: Math.max(0.5, v < 4 ? roundTo(v, 0.5) : Math.round(v)), unit: 'oz' }
    case 'lb':
      if (v < 1) return roundMeasured(v * 16, 'oz')
      return { value: roundTo(v, 0.25), unit: 'lb' }
    default:
      return { value: v, unit: key }
  }
}

// Counted items: whole ones, or halves where that makes sense. Never zero.
function roundCount(v, { halves }) {
  if (halves) return Math.max(0.5, roundTo(v, 0.5))
  // Round half up, so 1 egg for 4 becomes 1 egg for 2, and 3 eggs for 4
  // becomes 2 eggs for 2, not 1.
  return Math.max(1, Math.floor(v + 0.5))
}

// ---------- writing quantities ----------

const FRACTION_GLYPHS = [
  [0.125, '⅛'], [0.25, '¼'], [1 / 3, '⅓'], [0.375, '⅜'], [0.5, '½'],
  [0.625, '⅝'], [2 / 3, '⅔'], [0.75, '¾'], [0.875, '⅞'],
]

export function formatQuantity(v, unit) {
  if (unit === 'kg' || unit === 'l') {
    return String(Math.round(v * 100) / 100)
  }
  const whole = Math.floor(v + 1e-9)
  const frac = v - whole
  if (frac < 0.01) return String(whole)
  const glyph = FRACTION_GLYPHS.find(([f]) => Math.abs(f - frac) < 0.02)
  if (glyph) return whole ? `${whole}${glyph[1]}` : glyph[1]
  return String(Math.round(v * 10) / 10)
}

// ---------- plurals for counted words ----------

const IRREGULAR = { leaf: 'leaves', loaf: 'loaves', tomato: 'tomatoes', potato: 'potatoes', knife: 'knives' }
const IRREGULAR_BACK = Object.fromEntries(Object.entries(IRREGULAR).map(([a, b]) => [b, a]))
const NO_PLURAL = new Set(['large', 'small', 'medium', 'x', 'of', 'fresh', 'big', 'whole'])

// Puts one word into singular or plural to suit the new count.
function matchWordToCount(word, from, to) {
  const lower = word.toLowerCase()
  const wasMany = from > 1
  const isMany = to > 1
  if (wasMany === isMany) return word
  if (!isMany) {
    if (IRREGULAR_BACK[lower]) return IRREGULAR_BACK[lower]
    if (/(ches|shes|sses|xes)$/i.test(word)) return word.slice(0, -2)
    if (/[^s]s$/i.test(word)) return word.slice(0, -1)
    return word
  }
  if (IRREGULAR[lower]) return IRREGULAR[lower]
  if (/(ch|sh|ss|x)$/i.test(word)) return `${word}es`
  if (!/s$/i.test(word)) return `${word}s`
  return word
}

// Matches the counted word in `rest` (" cloves", " x 400g tins") to the new
// count: 1 clove, 2 cloves. Skips adjectives like "large".
function fixPlural(rest, from, to) {
  // "2 x 400g tins": the word after the size is the one counted.
  const times = rest.match(/^(\s*x\s*\S+)(.*)$/is)
  if (times) return times[1] + fixPlural(times[2], from, to)
  const m = rest.match(/^(\s+)([A-Za-z]+)(.*)$/s)
  if (!m) return rest
  const [, sp, word, tail] = m
  if (NO_PLURAL.has(word.toLowerCase())) return sp + word + fixPlural(tail, from, to)
  if (readUnit(word)) return rest
  return `${sp}${matchWordToCount(word, from, to)}${tail}`
}

// Abbreviated units never take a plural ("2 tbsp", not "2 tbsps").
const SHORT_UNITS = /^(?:g|gr|kg|kgs|ml|mls|l|ltr|ltrs|tsp|tsps|tsp\.|tbsp|tbsps|tbs|tbsp\.|oz|lb|lbs)$/i

// ---------- scaling one amount ----------

// Scales one amount string. `context` is the ingredient name, used to tell
// eggs (whole only) from onions (halves fine).
// Returns { text, changed, rounded, exact }:
//   text     the amount to show
//   changed  whether it differs from the original
//   rounded  whether rounding moved it noticeably from the exact maths
//   exact    the exact scaled quantity, written out, when rounded is true
export function scaleAmount(amount, factor, context = '') {
  const original = { text: amount, changed: false, rounded: false, exact: null }
  if (typeof amount !== 'string' || factor === 1) return original
  // Keep a leading "about" or "approx." as it is.
  const lead = amount.match(/^\s*(?:(?:about|approx\.?|approximately|around|roughly)\s+)?/i)[0]
  const body = amount.slice(lead.length)
  const q = body.match(QTY_RE)
  if (!q) return original

  const lo = parseNumber(q[1])
  const hi = q[2] != null ? parseNumber(q[2]) : null
  if (!Number.isFinite(lo) || (hi != null && !Number.isFinite(hi)) || lo <= 0) return original

  const after = body.slice(q[0].length)
  const sep = after.match(/^\s*/)[0]
  const unitHit = readUnit(after.slice(sep.length))

  // A unit we don't round well (fl oz): leave it as written.
  if (unitHit?.key === 'unknown') return original

  let roundOne
  let unitOut
  let rest
  if (unitHit) {
    rest = after.slice(sep.length + unitHit.text.length)
    roundOne = (v) => roundMeasured(v, unitHit.key)
  } else {
    rest = after
    const words = `${after} ${context}`
    const hadFraction = lo % 1 !== 0 || (hi != null && hi % 1 !== 0)
    // Anything that only comes whole (eggs, tins, cloves) wins over the
    // ingredient being halvable: "Tinned tomatoes, 1" stays a whole tin.
    const halves = mentions(words, WHOLE_ONLY) ? false : hadFraction || mentions(words, HALVES_OK)
    roundOne = (v) => ({ value: roundCount(v, { halves }), unit: null })
  }

  const a = roundOne(lo * factor)
  let b = hi != null ? roundOne(hi * factor) : null
  // Keep both ends of a range in one unit.
  if (b && b.unit !== a.unit && unitHit) {
    b = null
  }
  unitOut = a.unit

  let qtyText = formatQuantity(a.value, unitOut)
  if (b && b.value !== a.value) qtyText += `-${formatQuantity(b.value, unitOut)}`

  let text
  if (unitHit) {
    // Keep the original spelling of the unit if it didn't change ("500 grams"),
    // otherwise write the short label ("1.2kg").
    let unitText = unitOut === unitHit.key ? unitHit.text : UNITS[unitOut].label
    if (unitOut === unitHit.key && !SHORT_UNITS.test(unitText)) {
      unitText = matchWordToCount(unitText, hi ?? lo, b?.value ?? a.value)
    } else if (unitOut === 'cup' && (b?.value ?? a.value) > 1) {
      unitText = 'cups'
    }
    const s = unitOut === unitHit.key ? sep : unitOut === 'g' || unitOut === 'ml' || unitOut === 'kg' || unitOut === 'l' ? '' : ' '
    text = `${lead}${qtyText}${s}${unitText}${rest}`
  } else {
    text = `${lead}${qtyText}${fixPlural(rest, hi ?? lo, b?.value ?? a.value)}`
  }

  // Flag noticeable rounding (more than 15% off the exact maths) so the cook
  // knows it was adjusted on purpose.
  const exactLo = lo * factor
  const outLo = toBase(a.value, unitOut) / toBase(1, unitHit ? unitHit.key : null)
  const rounded = Math.abs(outLo - exactLo) / exactLo > 0.15
  const exact = rounded
    ? `${formatQuantity(Math.round(exactLo * 100) / 100, unitHit?.key)}${unitHit ? `${sep || ' '}${unitHit.text}` : ''}`
    : null

  return { text, changed: text !== amount, rounded, exact }
}

// Converts a quantity to a base unit so a converted result (tbsp to tsp) can
// be compared with the exact maths in the original unit.
const BASE = { g: 1, kg: 1000, ml: 1, l: 1000, tsp: 1, tbsp: 3, cup: 48, oz: 1, lb: 16 }
function toBase(v, unit) {
  return v * (unit ? BASE[unit] ?? 1 : 1)
}

// ---------- scaling a whole ingredient list ----------

// Scales every ingredient from `fromServes` to `toServes`. Group headers pass
// through. An ingredient with no amount but a quantity at the start of its
// name ("2 eggs") has its name scaled instead.
export function scaleIngredients(ingredients, fromServes, toServes) {
  const list = Array.isArray(ingredients) ? ingredients : []
  if (!fromServes || !toServes || fromServes === toServes) {
    return list.map((i) => ({ ...i, scaled: null }))
  }
  const factor = toServes / fromServes
  return list.map((i) => {
    if (i.group) return { ...i, scaled: null }
    if (i.amount) {
      const s = scaleAmount(i.amount, factor, i.name || '')
      return { ...i, amount: s.text, scaled: s }
    }
    if (i.name && QTY_RE.test(i.name.trim())) {
      const s = scaleAmount(i.name, factor, '')
      return { ...i, name: s.text, scaled: s }
    }
    return { ...i, scaled: null }
  })
}
