# Code map

## Stack

- Next.js 16.1.1 (App Router), React/React DOM 19.2.3.
- `@clerk/nextjs` 6.36.5; toast library: `sonner` 2.0.7.
- No test runner is configured in `frontend/package.json` yet.
- Backend is Strapi; Gemini uses `@google/generative-ai` 0.24.1.

## Frontend environment names

`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`,
`NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`,
`NEXT_PUBLIC_STRAPI_URL`, `STRAPI_API_TOKEN`, `GEMINI_API_KEY`,
`UNSPLASH_ACCESS_KEY`, `ARCJET_KEY`, `EMBEDDING_MODEL`, `EMBED_DIMS`,
`ENABLE_RAG`.

## Server actions and return shapes

- `pantry.actions.js`: `scanPantryImage` -> `{ success, ingredients, scansLimit, message }`;
  `saveToPantry` -> `{ success, savedItems, message }`;
  `addPantryItemManually` -> `{ success, item, message }`;
  `getPantryItems` -> `{ success, items, scansLimit }`;
  `deletePantryItem` -> `{ success, message }`;
  `updatePantryItem` -> `{ success, item, message }`.
- `recipe.actions.js`: `getOrGenerateRecipe` (database) -> `{ success, recipe,
  recipeId, isSaved, fromDatabase, isPro, message }`; generated -> `{ success,
  recipe, recipeId, isSaved, fromDatabase, recommendationsLimit, isPro, message }`.
  `saveRecipeToCollection` (already saved) -> `{ success, alreadySaved, message }`;
  otherwise -> `{ success, alreadySaved, savedRecipe, message }`.
  `removeRecipeFromCollection` -> `{ success, message }`.
  `getRecipesByPantryIngredients` (empty) -> `{ success: false, message }`;
  otherwise -> `{ success, recipes, ingredientsUsed, recommendationsLimit, message }`.
  `getSavedRecipes` -> `{ success, recipes, count }`.
- `mealdb.actions.js`: `getRecipeOfTheDay` -> `{ success, recipe }`;
  `getCategories` -> `{ success, categories }`; `getAreas` -> `{ success, areas }`;
  `getMealsByCategory` -> `{ success, meals, category }`;
  `getMealsByArea` -> `{ success, meals, area }`.
- `checkUser()` returns `null` when unavailable, otherwise the Strapi user object
  with the legacy `subscriptionTier: "free"` compatibility key (there is no
  subscription lookup or billing gate).

## Routes and UI wiring

- Protected routes are `/recipe(.*)`, `/recipes(.*)`, `/pantry(.*)`, and
  `/dashboard(.*)` in `frontend/proxy.js`.
- Protected pages use the `(main)` route group; pantry is
  `app/(main)/pantry/page.jsx`.
- “What Can I Cook Today?” links to `/pantry/recipes`. That page calls
  `getRecipesByPantryIngredients` through `useFetch` on mount, then renders
  `recipesData.recipes` with `RecipeCard` and shows `ingredientsUsed` and limits.
- Recipe cards open `/recipe?cook=${encodeURIComponent(recipe title)}`.
- `UserDropdown` builds Clerk menu items with My Recipes (`/recipes`), My Pantry
  (`/pantry`), and the built-in `manageAccount` action.
