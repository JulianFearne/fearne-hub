// Tidies recipes on their way into the cookbook and flags anything that
// looks damaged. The fixes cover mistakes found in earlier imports:
// "can" (the verb) turned into "tin", "pomegranate molasses" turned into
// "pomegranate black treacle", ingredient lines split in two, Fahrenheit
// oven temperatures, page references and "Makes 3 dozen" read as serves 3.
// Fixes are safe to apply automatically; warnings are for a person to check.

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------

// Words that follow "can" the verb. "tin" before one of these, without a
// size or article in front ("a 400 g tin"), was almost certainly "can".
const CAN_VERBS = new Set(
  `be also easily still often usually always never only really just even fully help last vary become quickly
  get have make use substitute find add cover serve do bake see cook cut store skip roast leave eat go stand fill
  buy adjust place keep take try freeze reheat prepare replace mix swap double halve`.split(/\s+/)
)
const NOT_CAN_BEFORE = new Set(
  'the a an each one per your same baking loaf cake roasting muffin pie tart sandwich springform square round prepared lined greased small large medium big whole tray pudding bundt flan'.split(
    ' '
  )
)

function fixCanAsTin(text) {
  return text.replace(/(\b[\w'’-]+\s+|^)(tin|Tin) ([A-Za-z]+)\b/g, (whole, before, tin, next) => {
    const prev = before.trim().toLowerCase()
    if (NOT_CAN_BEFORE.has(prev) || /\d|^(g|ml|kg|l|cm|x)$/.test(prev)) return whole
    if (!CAN_VERBS.has(next.toLowerCase())) return whole
    return `${before}${tin === 'Tin' ? 'Can' : 'can'} ${next}`
  })
}

function fahrenheitToC(f) {
  return Math.round(((f - 32) * 5) / 9 / 10) * 10
}

export function tidyText(text) {
  if (typeof text !== 'string') return text
  let t = text
  t = fixCanAsTin(t)
  t = t.replace(/\b([Pp])omegranate [Bb]lack [Tt]reacle\b/g, '$1omegranate molasses')
  // "180°C (350°F)" and "350°F (180°C)": keep only Celsius.
  t = t.replace(/\s*\(\s*\d{3}\s*°?\s*F\s*\)/g, '')
  t = t.replace(/(\d{3})\s*°?\s*F\s*\((\d{2,3})\s*°?\s*C\)/g, '$2°C')
  t = t.replace(/\b(\d{3})\s*°\s*F\b|\b(\d{3})\s*degrees F(?:ahrenheit)?\b/g, (_, a, b) => `${fahrenheitToC(Number(a || b))}°C`)
  // Page references from the printed book.
  t = t.replace(/\s*\((?:see )?(?:page|p\.)\s*\d+\)/gi, '')
  t = t.replace(/\s*\(see (?:facing|previous|following) page\)/gi, '')
  return t
}

// ---------------------------------------------------------------------------
// Ingredients
// ---------------------------------------------------------------------------

const FRAGMENT = /^(Cm|Mm) (thick|pieces?|slices?|cubes?|wide|long|lengths?|chunks?|dice|rounds?|strips?|squares?)\b/

// Joins lines an import split in two:
//   "Fennel bulb, cut into slices" + "Mm thick" (6)  -> "... slices 6 mm thick"
//   "Loaf challah, cut into" + "Cm cubes" (2.5)      -> "... cut into 2.5 cm cubes"
//   "Jewish rye cocktail" + "/ party bread"          -> "Jewish rye cocktail/party bread"
function joinSplitLines(ings, fixes) {
  const out = []
  for (const ing of ings) {
    const prev = out[out.length - 1]
    const name = typeof ing.name === 'string' ? ing.name.trim() : null
    if (prev && prev.name && name && !ing.group) {
      if (FRAGMENT.test(name) && /^[\d.½–-]+$/.test(String(ing.amount ?? '').trim())) {
        prev.name = `${prev.name} ${String(ing.amount).trim()} ${name[0].toLowerCase()}${name.slice(1)}`
        fixes.push(`joined a split ingredient line ("${prev.name}")`)
        continue
      }
      if (name.startsWith('/ ') && !ing.amount) {
        prev.name = `${prev.name}/${name.slice(2)}`
        fixes.push(`joined a split ingredient line ("${prev.name}")`)
        continue
      }
      if (/\s(into|in|with|about|of|to)$/.test(prev.name)) {
        const tail = (ing.amount ? `${ing.amount} ` : '') + name[0].toLowerCase() + name.slice(1)
        prev.name = `${prev.name} ${tail}`
        fixes.push(`joined a split ingredient line ("${prev.name}")`)
        continue
      }
    }
    out.push({ ...ing })
  }
  return out
}

// "Chicken pieces, skin on and bone in salt and freshly ground pepper" -> two lines.
function splitSaltAndPepper(ings, fixes) {
  const out = []
  for (const ing of ings) {
    const m =
      typeof ing.name === 'string' &&
      ing.name.match(/^(.{6,}?\b(?:bone in|skin on|trimmed|halved|chopped|sliced|diced|minced|peeled))\s+(salt and (?:freshly )?(?:ground )?(?:black )?pepper)$/i)
    if (m) {
      out.push({ ...ing, name: m[1] }, { name: 'Salt and freshly ground pepper', amount: 'to taste' })
      fixes.push(`split "${m[1]}" from the salt and pepper`)
    } else out.push(ing)
  }
  return out
}

// ---------------------------------------------------------------------------
// Serves
// ---------------------------------------------------------------------------

const NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 }

// "Makes about 3 dozen" -> 36, "Makes 2 loaves" -> 20, when no serves is given.
export function servesFromNotes(notes) {
  if (typeof notes !== 'string') return null
  let m = notes.match(/\bMakes (?:about )?(\d+|½|1½|one|two|three|four)(?: to \d+)? dozen\b/i)
  if (m) {
    const n = { '½': 0.5, '1½': 1.5 }[m[1]] ?? NUMBER_WORDS[m[1].toLowerCase()] ?? Number(m[1])
    return Math.min(Math.round(n * 12), 60)
  }
  m = notes.match(/\bMakes (?:about )?(two|three|four|2|3|4) (?:[\w-]+ )?(loaves|cakes|pies|tarts|quiches)\b/i)
  if (m) {
    const n = NUMBER_WORDS[m[1].toLowerCase()] ?? Number(m[1])
    return n * (/loaves|cakes/i.test(m[2]) ? 10 : 8)
  }
  m = notes.match(/\b(?:Serves|Makes) (?:about )?(\d{1,2})\b(?![.,]\d)(?!\s*(?:cm|mm|ml|l|g|kg|litres?)\b)/)
  if (m && Number(m[1]) > 1) return Number(m[1])
  return null
}

// ---------------------------------------------------------------------------
// Dietary tags
// ---------------------------------------------------------------------------

// These patterns are the ones used to tag the existing cookbook, so new
// imports are judged the same way. They run on lower-cased text.
const MEAT = /\b(?:tins? (?:\(\d+ g\) )?(?:of )?chilli(?! (?:beans|peppers|powder|flakes|sauce))|chilli (?:with|without) beans|chilli con carne|bologna|wieners?|hamburger(?! buns?)|jelly crystals|jelly cubes|pastrami|corned|jerky|spam\b|biltong|haggis|pork rinds|chicharr|chicken|beef|pork|lamb|mutton|veal|venison|duck|goose|turkey|bacon|pancetta|guanciale|lardons?|ham\b|hams\b|prosciutto|chorizo|salami|pepperoni|sausages?|kielbasa|andouille|bratwurst|hot dogs?|frankfurters?|mince\b|minced (?:beef|pork|lamb|meat)|steak|brisket|ribs?\b|oxtail|liver|kidneys?\b|bone marrow|lard\b|suet|dripping|gelatine|gelatin|isinglass|fish|salmon|tuna|cod\b|haddock|halibut|trout|mackerel|sardines?|anchov|prawns?|shrimp|crab|lobster|scallops?|clams?|mussels?|oysters?|squid|calamari|octopus|caviar|roe\b|bonito|dashi|fish sauce|oyster sauce|worcestershire|shrimp paste|nam pla|meat|bone broth|pâté|foie|confit|carnitas|bresaola|speck|soppressata|mortadella|morcilla|black pudding|rabbit|pheasant|quail|pigeon|boar|goat\b(?!['’]?s? cheese| cheese|['’]s milk)|bison|buffalo\b(?! sauce)|snapper|sea bass|branzino|sole\b|tilapia|catfish|swordfish|mahi|monkfish|pollock|eel\b|smoked salmon|whitebait|kipper|herring|cured beef|niurou|marshmallows?|chicken stock|beef stock|fish stock)/
const NOT_MEAT = /vegetarian|vegan|veggie|plant-based|meat-free|meatless|mushrooms?|aubergine|vegetable stock|vegetable broth|oyster mushrooms?|king oyster|(?:cauliflower|tofu|celeriac|cabbage|aubergine|squash|portobello)[^|]{0,30}steaks?|cut into [^|]{0,20}steaks|beef ?(?:steak )?tomato(?:es)?|buffalo (?:mozzarella|sauce|wings? sauce|cauliflower|blue cheese|style)|kidney beans?|ribs? (?:and seeds )?removed|ribs and seeds|walnut meat|made without bacon|quail eggs?|or (?:low-sodium |reduced-sodium )?(?:chicken|beef|fish) (?:stock|broth|sauce)|(?:chicken|beef) or (?=[a-z ]*(?:stock|broth))|fish-free|no fish|coconut meat|mince pies?|mincemeat|nut mince|veggie mince|meat substitute|seitan|tempeh|jackfruit/g
const ANIMAL = /\b(?:margarine|butter(?!nut| beans?| lettuce|milk biscuits)|buttermilk|ghee|milk(?! chocolate substitute)|cream|cr[eè]me|cheese|yoghurt|yogurt|kefir|labneh|ricotta|mascarpone|mozzarella|feta|halloumi|paneer|burrata|quark|fromage|curd(?! cheese)|eggs?\b|egg yolks?|egg whites?|yolks?\b|meringue|mayonnaise|mayo\b|aioli|honey|whey|casein|custard|ice cream|chocolate(?! chips? \(vegan| \(dairy-free)|caramel|toffee|fudge|dulce de leche|condensed|evaporated|brioche|naan|pesto|tzatziki|ranch|caesar|hollandaise|béchamel|bechamel|gelato|lemon curd|nutella)/
const NOT_ANIMAL = /honey or (?:agave|maple)|(?:agave|maple)[^|]{0,15} or honey|cream of buckwheat|creaminess|coconut whipped cream|mock sour cream|macadamia cream|nut cheese|cheese-style|mozzarella-style|vegan cheese|nut milk|nutritional yeast|butterhead|almond milk|oat milk|soy milk|soya milk|rice milk|coconut milk|coconut cream|cashew milk|hemp milk|plant milk|non-dairy|dairy-free|vegan|coconut yoghurt|coconut yogurt|plant-based|cacao butter|cocoa butter|peanut butter|almond butter|nut butter|cashew butter|seed butter|sunflower butter|apple butter|vegan butter|coconut butter|cashew cream|cream of tartar|dark chocolate \(dairy-free|egg replacer|flax egg|chia egg|aquafaba|cr[eè]me fraîche substitute|butternut|butter beans?|butter lettuce|buttercup squash/g
const GLUTEN = /(?:oyster sauce|black bean sauce|(?:stock|gravy) granules|enchilada sauce|curry sauce|worcestershire|malt vinegar|marmite|bovril|farina|kamut|einkorn|triticale|stock powder|flour(?!.*\b(?:gluten-free|rice|almond|coconut|chickpea|gram|tapioca|corn|maize|potato|buckwheat|sorghum|millet|teff|quinoa|cassava|arrowroot|oat|banana|chestnut)\b)|\bwheat|spelt|rye\b|barley|bulgur|bulghur|couscous|semolina|farro|freekeh|seitan|bread|breadcrumbs?|panko|croutons?|crackers?|biscuits?|digestive|cookies?|pastry|filo|phyllo|puff|pasta|spaghetti|linguine|fettuccine|tagliatelle|pappardelle|penne|rigatoni|macaroni|orzo|lasagne|gnocchi|ravioli|tortellini|noodles(?!.*\b(?:rice|glass|cellophane|kelp|courgette|zucchini|sweet potato)\b)|udon|ramen|soba(?!.*100% buckwheat)|wonton|dumpling wrappers?|tortillas?(?!.*\bcorn\b)|pitta|pita|naan|bagels?|brioche|muffins?|scones?|cake|sponge|crumbs?|soy sauce(?!.*\b(?:gluten-free|tamari)\b)|teriyaki|hoisin|miso|malt|beer|stout|ale\b|lager|oats?\b(?!.*gluten-free)|oatmeal|porridge oats|granola|muesli|cereal|cornflakes|rice krispies|pretzels?|wafers?|ice cream cones?|matzo|stuffing|dressing mix|gravy|bouillon|stock cubes?|seasoning mix|taco seasoning|graham|batter|roux|béchamel|bechamel|sausages?|baking mix|bisquick|cake mix|brownie mix|pie crust|pizza dough|dough|wraps?\b|flatbreads?|crostini|croissants?|pancakes?|waffles?|crêpes?|blini|gyoza|spring roll wrappers?|sauce \(see|see recipe|recipe follows|homemade|store-bought|shop-bought|ready-made|prepared)/
const NOT_GLUTEN = /gluten-free|tamari|rice noodles|rice paper|corn tortillas?|cornflour|cornstarch|buckwheat|rice flour|almond flour|coconut flour|chickpea flour|gram flour|tapioca|potato flour|arrowroot|quinoa|polenta|cornmeal|masa|rice cakes|kelp noodles|courgetti|zoodles|cauliflower rice|almond meal|ground almonds|butternut|buttercup/g
const UNKNOWN_SUB = /\bsee recipe|recipe follows|see separate recipe|\(see (?:page|facing page|left|right|sources|healthy basics|favourite)|\(page \d|\bbatch\b/
const STOCK_OK = /vegetable stock|vegetable broth|veggie stock|mushroom stock|vegan stock|chicken or vegetable stock|vegetable or chicken stock|chicken or vegetable stock cubes/g
const GLUTEN_TITLE = /\b(?:bread|cake|pie|tart|pasta|noodles?|pizza|biscuits?|cookies?|muffins?|brownies?|crumble|pastry|dumplings?|sandwich|burger|wrap|toast|pancakes?|waffles?|crêpes?|doughnuts?|scones?|buns?|rolls?|lasagne|gnocchi|ravioli)\b/
const GLUTEN_TITLE_OK = /gluten-free|rice noodles?|rice paper|courgette|zoodle|crustless|cauliflower crust|lettuce wraps?|lettuce cups?|spring rolls?|summer rolls?|sweet potato toast/g
const UNSURE_GLUTEN = /barbecue sauce|bbq sauce|bar-b-q|curry paste|spice blend|seasoning|glaze of your choice|sauce of your choice|stock cubes?|chocolate|sprinkles|vanilla wafers|pudding mix|jelly crystals/

// Returns the tags this recipe can safely be given, judging only from its
// ingredient list. Anything doubtful is left untagged.
export function dietaryTags(recipe) {
  const names = (recipe.ingredients || []).filter((i) => typeof i.name === 'string' && i.name).map((i) => i.name.toLowerCase())
  if (names.length < 2) return []
  const blob = names.join(' | ')
  const title = (recipe.title || '').toLowerCase()
  if (/jelly shots?|jelly parfait|jellied|jelly salad/.test(title)) return []
  const meat = MEAT.test(blob.replace(NOT_MEAT, ' ')) || MEAT.test(title)
  const unknownSub = UNKNOWN_SUB.test(blob)
  const unsureStock = /\b(?:stock|broth|bouillon)\b/.test(blob.replace(STOCK_OK, ' '))
  const tags = []
  if (!meat && !unknownSub && !unsureStock) {
    tags.push('Vegetarian')
    if (!names.some((n) => ANIMAL.test(n.replace(NOT_ANIMAL, ' ')))) tags.push('Vegan')
  }
  const gluten = GLUTEN_TITLE.test(title.replace(GLUTEN_TITLE_OK, ' ')) || names.some((n) => GLUTEN.test(n.replace(NOT_GLUTEN, ' ')))
  if (!gluten && !unknownSub && !names.some((n) => UNSURE_GLUTEN.test(n))) tags.push('Gluten-Free')
  return tags
}

// ---------------------------------------------------------------------------
// The whole check
// ---------------------------------------------------------------------------

const US_UNITS = /\b(cups?|oz|ounces?|lbs?|pounds?|quarts?|pints?|gallons?|sticks? of butter)\b/i

// Returns { recipe, fixes, warnings } for one cleaned recipe.
export function checkRecipe(input) {
  const fixes = []
  const warnings = []
  const r = { ...input }

  const before = JSON.stringify([r.title, r.steps, r.notes, r.ingredients])
  r.title = tidyText(r.title)
  r.steps = (r.steps || []).map(tidyText)
  r.notes = tidyText(r.notes)
  r.ingredients = (r.ingredients || []).map((i) => (i.group ? { group: tidyText(i.group) } : { ...i, name: tidyText(i.name) }))
  if (JSON.stringify([r.title, r.steps, r.notes, r.ingredients]) !== before) fixes.push('tidied wording ("tin" for "can", °F, page references)')

  r.ingredients = splitSaltAndPepper(joinSplitLines(r.ingredients, fixes), fixes)

  if (r.serves == null) {
    const s = servesFromNotes(r.notes)
    if (s) {
      r.serves = s
      fixes.push(`set serves to ${s} from the notes`)
    }
  }

  const tags = Array.isArray(r.tags) ? [...r.tags] : []
  const added = dietaryTags(r).filter((t) => !tags.includes(t))
  if (added.length) {
    r.tags = [...tags, ...added]
    fixes.push(`added ${added.join(', ')}`)
  }

  const ingredients = r.ingredients.filter((i) => i.name)
  if (ingredients.length > 0 && ingredients.every((i) => !i.amount)) warnings.push('no ingredient has an amount: is this really a recipe?')
  for (const i of ingredients) {
    if (US_UNITS.test(`${i.name} ${i.amount ?? ''}`) && !/cupcake|cup-shaped|muffin cups?|lettuce cups?|peanut butter cups?|pound cake/i.test(i.name))
      warnings.push(`US measure in "${i.name}${i.amount ? ` = ${i.amount}` : ''}"`)
    if (/^[(–/-]|^(Cm|Mm) /.test(i.name)) warnings.push(`ingredient looks broken: "${i.name}"`)
  }
  if (r.serves == null) warnings.push('no serves given')
  if (r.title && r.title === r.title.toUpperCase() && /[A-Z]{4}/.test(r.title)) warnings.push('title is in capitals')

  return { recipe: r, fixes, warnings }
}
