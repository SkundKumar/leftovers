import test from "node:test";
import assert from "node:assert/strict";
import { computeRecipeNutrition } from "./compute.mjs";
import { cleanIngredientText } from "./match.mjs";
import { MIN_SIMILARITY, pickBest } from "./match.mjs";

function food(description, kcal = 100) {
  return {
    fdcId: description,
    description,
    per100g: { kcal, protein: 10, carbs: 20, fat: 5 },
  };
}

test("pickBest prefers raw onions over breaded onion rings", () => {
  const result = pickBest(
    [
      { food: food("Onion rings, breaded"), similarity: 0.92 },
      { food: food("Onions, raw"), similarity: 0.88 },
    ],
    "onion"
  );
  assert.equal(result.status, "matched");
  assert.equal(result.food.description, "Onions, raw");
});

test("pickBest prefers butter over beans, butter", () => {
  const result = pickBest(
    [
      { food: food("Beans, butter"), similarity: 0.92 },
      { food: food("Butter, salted"), similarity: 0.88 },
    ],
    "butter"
  );
  assert.equal(result.food.description, "Butter, salted");
});

test("pickBest returns unmatched below the threshold", () => {
  const result = pickBest(
    [{ food: food("An unrelated food"), similarity: MIN_SIMILARITY - 0.01 }],
    "unknown"
  );
  assert.deepEqual(result, { status: "unmatched" });
});

test("cleanIngredientText applies regional aliases", () => {
  assert.equal(cleanIngredientText("2 large bhindi, chopped"), "okra");
});

test("computeRecipeNutrition calculates totals, servings, coverage and reasons", () => {
  const result = computeRecipeNutrition(
    [
      {
        ingredient: "chickpeas",
        grams: 200,
        match: {
          status: "matched",
          food: food("Chickpeas", 364),
        },
      },
      {
        ingredient: "unknown",
        grams: 50,
        match: { status: "unmatched" },
      },
      {
        ingredient: "salt",
        grams: null,
        match: { status: "matched", food: food("Salt", 0) },
      },
    ],
    2
  );
  assert.deepEqual(result.total, { kcal: 728, protein: 20, carbs: 40, fat: 10 });
  assert.deepEqual(result.perServing, { kcal: 364, protein: 10, carbs: 20, fat: 5 });
  assert.equal(result.counted, 1);
  assert.equal(result.coverage, 1 / 3);
  assert.deepEqual(result.uncounted, [
    { ingredient: "unknown", reason: "unmatched" },
    { ingredient: "salt", reason: "no_grams" },
  ]);
});

test("computeRecipeNutrition returns no per-serving values for invalid servings", () => {
  const result = computeRecipeNutrition([], 0);
  assert.equal(result.perServing, null);
  assert.equal(result.coverage, 0);
});
