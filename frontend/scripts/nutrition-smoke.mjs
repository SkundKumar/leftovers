import { embedQuery } from "../lib/rag/embed.mjs";
import { loadFoodIndex } from "../lib/nutrition/foodIndex.mjs";
import { cleanIngredientText, pickBest } from "../lib/nutrition/match.mjs";
import { computeRecipeNutrition } from "../lib/nutrition/compute.mjs";

const fixture = {
  servings: 2,
  ingredients: [
    { item: "chickpeas", grams: 200 },
    { item: "onion", grams: 100 },
    { item: "tomato", grams: 150 },
    { item: "vegetable oil", grams: 15 },
    { item: "bhindi", grams: 100 },
  ],
};

const items = [];
for (const ingredient of fixture.ingredients) {
  const cleaned = cleanIngredientText(ingredient.item);
  const vector = await embedQuery(cleaned);
  const match = pickBest(loadFoodIndex(vector), ingredient.item);
  items.push({ ingredient: ingredient.item, grams: ingredient.grams, match });
  console.log(
    `${ingredient.item}: ${match.food?.description || "not matched"} similarity=${
      match.similarity?.toFixed(3) || "—"
    } status=${match.status}`
  );
}

const calculation = computeRecipeNutrition(items, fixture.servings);
console.log(`per-serving=${JSON.stringify(calculation.perServing)}`);
