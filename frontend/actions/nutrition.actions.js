"use server";

import { embedQuery } from "@/lib/rag/embed.mjs";
import { loadFoodIndex } from "@/lib/nutrition/foodIndex.mjs";
import { cleanIngredientText, pickBest } from "@/lib/nutrition/match.mjs";
import { computeRecipeNutrition } from "@/lib/nutrition/compute.mjs";

const embeddingCache = new Map();

async function mapWithConcurrency(items, limit, callback) {
  const results = new Array(items.length);
  let nextIndex = 0;
  async function worker() {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await callback(items[index], index);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => worker())
  );
  return results;
}

async function getEmbedding(text) {
  if (!embeddingCache.has(text)) {
    embeddingCache.set(text, embedQuery(text));
  }
  return embeddingCache.get(text);
}

export async function calculateNutritionForRecipe(recipe) {
  if (process.env.ENABLE_NUTRITION_RAG === "false") return null;

  const startedAt = Date.now();
  try {
    const ingredients = Array.isArray(recipe?.ingredients)
      ? recipe.ingredients
      : [];
    if (!ingredients.some((item) => typeof item?.grams === "number")) {
      return null;
    }

    const matchedItems = await mapWithConcurrency(
      ingredients,
      4,
      async (ingredient) => {
        const name = ingredient?.item || ingredient?.ingredient || "";
        const cleaned = cleanIngredientText(name);
        const queryVector = await getEmbedding(cleaned);
        const candidates = loadFoodIndex(queryVector);
        return {
          ingredient: name,
          grams: ingredient?.grams,
          match: pickBest(candidates, name),
        };
      }
    );

    const calculation = computeRecipeNutrition(
      matchedItems,
      Number(recipe?.servings)
    );
    const items = matchedItems.map((item) => ({
      ingredient: item.ingredient,
      grams: item.grams ?? null,
      matchedFood: item.match.status === "matched" ? item.match.food.description : null,
      fdcId: item.match.status === "matched" ? item.match.food.fdcId : null,
      similarity: item.match.status === "matched" ? item.match.similarity : null,
      status: item.match.status,
    }));
    const matched = items.filter((item) => item.status === "matched").length;
    console.log(
      `[nutrition] ingredients=${items.length} matched=${matched} coverage=${calculation.coverage} ms=${Date.now() - startedAt}`
    );

    return {
      source: "USDA FoodData Central",
      perServing: calculation.perServing,
      total: calculation.total,
      counted: calculation.counted,
      coverage: calculation.coverage,
      items,
      uncounted: calculation.uncounted,
    };
  } catch (error) {
    console.error("[nutrition] calculation failed:", error);
    return null;
  }
}
