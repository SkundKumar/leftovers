# Changes from the tutorial baseline

- Added `frontend/lib/rag/` retrieval helpers ported from the standalone RAG
  project: vector ranking, pantry coverage, and a temporary keyword restriction
  filter with focused Node tests.
- Added the Gemini embedding client, `ENABLE_RAG` configuration, the copied
  recipe index at `frontend/data/recipe-index.json`, and the RAG smoke test.
- Added dietary settings at `/settings`, including Clerk unsafe metadata
  persistence, allergen/diet controls, protected-route handling, and a
  dietary-settings user menu link.
- Added `getRealRecipesForPantry` server action with cached vector retrieval,
  pantry coverage, profile filtering, model/dimension safety checks, and
  `PantryRealRecipes` below the existing pantry suggestions.
- Added direct retrieval/action-path tests and `test:rag`.
- Removed subscription pricing, checkout, tier-based rate limits, and Pro-only
  UI gates; pantry scans, recommendations, nutrition, tips, and substitutions
  are available to every signed-in user.
- To rebuild the recipe index, run `npm run ingest` in `/rag`, then copy
  `data/index.json` to `frontend/data/recipe-index.json`.

The base application comes from the Roadside Coder tutorial.

## Known limits

- The keyword filter can miss hidden allergens.
- The index contains a few hundred TheMealDB recipes.
- Retrieval quality is not measured yet.
