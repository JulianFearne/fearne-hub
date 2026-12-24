# Recipe import format

This is the JSON format the "Import" page (`/import`, `ImportRecipes.jsx`)
accepts for bulk-adding recipes, handy for asking Claude (or anyone else) to
write up a batch of recipes and dropping the resulting file straight into the
cookbook. `ImportRecipes.jsx` validates every recipe client-side before
anything is saved; this document describes what it checks.

## Shape

The file must be a **JSON array** at the top level, even for a single
recipe:

```json
[
  {
    "title": "Spaghetti and Meatballs",
    "category": "main",
    "emoji": "🍝",
    "serves": 4,
    "time": "45 min",
    "difficulty": "Medium",
    "tags": ["Comfort Food", "Kid-Friendly"],
    "ingredients": [
      { "group": "Meatballs" },
      { "name": "Minced beef", "amount": "500g" },
      { "name": "Garlic cloves, minced", "amount": "2" },
      { "group": "Sauce" },
      { "name": "Tomato passata", "amount": "500g" }
    ],
    "steps": [
      "Brown the meatballs in a hot pan, about 8 minutes.",
      "Add the sauce and simmer for 20 minutes."
    ],
    "notes": "Freezes well before the pasta is added."
  }
]
```

## Fields

| Field | Type | Required | Notes |
|---|---|---|---|
| `title` | string | yes | |
| `category` | string | yes | One of the ids in [Categories](#categories). |
| `emoji` | string | no | Defaults to 🍽️ if missing or blank. |
| `serves` | number | no | Must be a number if present. |
| `time` | string | no | Free text, e.g. `"45 min"`. |
| `difficulty` | string | no | `Easy`, `Medium`, or `Hard` if present. |
| `tags` | array of strings | no | |
| `ingredients` | array | yes | At least one entry. See [Ingredients](#ingredients). |
| `steps` | array of strings | yes | At least one entry, each a plain string describing one step. |
| `notes` | string | no | |

### Categories

| id | Shown as | Use for |
|---|---|---|
| `breakfast` | Breakfast | Breakfast and brunch dishes |
| `starter` | Starters | Starters, soups, small plates |
| `main` | Mains | Main courses |
| `side` | Sides & Salads | Side dishes and salads |
| `bread` | Breads | Breads, rolls, flatbreads, scones |
| `dessert` | Desserts | Puddings, cakes, sweet bakes |
| `snack` | Snacks | Snacks and nibbles |
| `drink` | Drinks | Drinks of any kind |
| `basic` | Sauces & Basics | Sauces, dressings, stocks, spice mixes, doughs and other building blocks |

The list lives in `CATEGORIES` in `src/pages/recipesData.js`; `all` there is a
UI filter, not a valid category. Ids are lower case and must match exactly.

### Ingredients

Each entry is either:

- a **group header**: `{ "group": "Sauce" }`, used to break the ingredient
  list into labelled sections in the UI, or
- an **ingredient**: `{ "name": "Tomato passata", "amount": "500g" }`,
  `amount` is optional.

Every entry needs either `name` or `group`; anything else fails validation.

### Scaling to a different number of servings

The recipe sheet has a "Serves" stepper that rescales the ingredient list for
that visit (nothing is saved). It only appears when `serves` is set, and it
works best when each `amount` **starts with a number**, optionally followed by
a unit: `"500g"`, `"2 tbsp"`, `"1½ tsp"`, `"3 cloves"`, `"2 x 400g tins"`,
`"2-3"`. Amounts without a number (`"to taste"`, `"a handful"`) are left as
they are. Rounding follows `src/lib/scaleRecipe.js`: whole eggs, tins and
cloves, halves for things like onions and lemons, sensible steps for grams,
millilitres and spoons. Quantities written inside the steps are not scaled.

### Cook Mode timers

Steps aren't structured beyond plain text, but `CookMode.jsx` scans each
step's text for a duration (patterns like `"20 minutes"`, `"1 hr 30 mins"`,
`"45 secs"`, or a range like `"10-12 mins"`) and, if found, offers an
automatic countdown timer for that step. Mentioning a time naturally in the
step text is enough, no special syntax needed.

## Writing recipes for this cookbook

Give these rules to whoever (or whichever Claude) converts a cookbook into
this format. Each one comes from damage found in earlier imports.

- **UK English and metric.** Grams, millilitres, cm and °C; no cups, ounces,
  pounds, quarts, sticks of butter or °F. Use UK ingredient names (minced
  beef, double cream, coriander, aubergine, courgette, plain flour).
- **Only change the words that need changing.** "Can" the verb stays "can"
  (only a can of tomatoes becomes a tin). "Pomegranate molasses" stays as it
  is; plain molasses becomes black treacle.
- **One ingredient per line, whole.** Never split a line across two entries
  ("Fennel, cut into slices" + "Mm thick"), and never run two ingredients
  together ("chicken pieces salt and pepper"). Put the amount in `amount`,
  not at the start of `name`, and drop the book's double measures
  ("(170 g/185 g)").
- **Always give `serves`.** "Makes 3 dozen" means 36, not 3; "Makes 2
  loaves" is about 20. Estimate if the book doesn't say.
- **`time` is the total**, including oven or slow-cooker time; put waiting
  time after a comma ("30 min, plus overnight chilling").
- **Only real recipes.** Skip essays, contents pages, shopping lists, tips
  and chapter introductions, and don't paste page references
  ("see page 23") into the text.
- **The right category.** Sweet things are `dessert`, sauces and stocks are
  `basic`, soups are `starter` or `main`.
- **Book name in the notes**, as "Source: Book Title.", not as a tag.

## The import check

After validation, the import page runs every recipe through
`src/lib/recipeImportCheck.js` before showing the preview:

- **Fixed automatically:** "tin" where the book meant "can",
  "pomegranate black treacle", °F temperatures, page references, split
  ingredient lines, "X salt and pepper" run together, missing serves that
  the notes give ("Makes 3 dozen"), and Vegetarian, Vegan or Gluten-Free
  tags where the ingredient list shows it. Tags are only ever added, and
  anything doubtful (stock of an unknown kind, "see recipe", shop-bought
  sauces) is left untagged.
- **Listed as worth a look** (the import can still go ahead): US measures,
  broken-looking ingredient lines, recipes with no amounts at all (often an
  essay rather than a recipe), missing serves and titles in capitals.

## Validation behaviour

On upload, every recipe in the array is checked; if **any** recipe has a
problem, the whole file is rejected with a list of every issue found (nothing
is imported). Once the file passes validation:

- Unknown/extra fields are stripped before saving.
- The tool checks every recipe in the cookbook (paging past Supabase's
  1,000-row limit) and **skips** any recipe whose title and category match
  one already there (trimmed, case-insensitive). Nothing is replaced or
  updated. Two different recipes with the same title and category are only
  both saved if they arrive in the same file on its first import.
- Recipes are saved in batches of 50, with a progress bar. Each batch is one
  insert, so it saves whole or not at all, and a failed batch is retried
  once. If a batch still fails, the import stops and says which recipes did
  not save; uploading the same file again finishes the job, because the
  recipes already saved are skipped.

## Large imports

Files of up to about 500 recipes each work well. Keep the page open until
the import finishes: leaving it stops the import between batches (the
browser asks first). If that happens, upload the same file again.
