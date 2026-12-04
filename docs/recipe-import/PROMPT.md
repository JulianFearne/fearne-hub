# Prompt for converting cookbooks (paste into Claude Code on your PC)

Convert the cookbooks in this folder into Fearne Hub recipe import files.

- Follow `schema.json` exactly; `template.json` is a worked example.
- One output file per book: `<book-name>.json`, a JSON array of recipes.
- `category` must be one of: starter, main, dessert, snack, drink.
- `difficulty`, if given, must be Easy, Medium or Hard. `serves` must be a number.
- Keep ingredient section headings as `{ "group": "..." }` entries.
- Put timings in the step text (e.g. "simmer for 20 minutes") so Cook Mode offers a timer.
- UK spelling, metric amounts where the book gives them.
- Pick a fitting single emoji per recipe.
- Skip anything that is not a recipe (intros, glossaries, indexes).
- Start with one book and show me a sample before doing the rest.
- Validate every file against `schema.json` before finishing, and list any recipes you were unsure about.
