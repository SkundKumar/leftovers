import { promises as fs } from "node:fs";
import { join } from "node:path";
import { embedQuery } from "../lib/rag/embed.mjs";
import { loadFoodIndex } from "../lib/nutrition/foodIndex.mjs";
import { cleanIngredientText, pickBest } from "../lib/nutrition/match.mjs";
import { computeRecipeNutrition } from "../lib/nutrition/compute.mjs";

const strapiUrl = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";
const token = process.env.STRAPI_API_TOKEN;
if (!token) throw new Error("STRAPI_API_TOKEN is missing");

const response = await fetch(
  `${strapiUrl}/api/recipes?pagination[pageSize]=30&populate=*`,
  { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }
);
if (!response.ok) {
  throw new Error(`Strapi recipes request failed (${response.status})`);
}

const payload = await response.json();
const recipes = Array.isArray(payload.data) ? payload.data : [];
const embeddingCache = new Map();
const rows = [];

async function matchIngredient(name) {
  const cleaned = cleanIngredientText(name);
  if (!embeddingCache.has(cleaned)) {
    embeddingCache.set(cleaned, embedQuery(cleaned));
  }
  const vector = await embeddingCache.get(cleaned);
  return pickBest(loadFoodIndex(vector), name);
}

for (const rawRecipe of recipes) {
  const recipe = rawRecipe.attributes || rawRecipe;
  const ingredients = Array.isArray(recipe.ingredients)
    ? recipe.ingredients
    : [];
  if (!ingredients.some((item) => typeof item?.grams === "number")) continue;

  const items = [];
  for (const ingredient of ingredients) {
    const name = ingredient.item || ingredient.ingredient || "";
    items.push({
      ingredient: name,
      grams: ingredient.grams,
      match: await matchIngredient(name),
    });
  }
  const calculation = computeRecipeNutrition(items, Number(recipe.servings));
  const calculatedKcal = calculation.perServing?.kcal ?? null;
  const aiEstimate = Number(recipe.nutrition?.calories);
  const percentageDifference =
    calculatedKcal !== null && Number.isFinite(aiEstimate) && aiEstimate > 0
      ? Math.abs(calculatedKcal - aiEstimate) / aiEstimate * 100
      : null;
  rows.push({
    title: recipe.title || "",
    calculatedKcal,
    aiEstimate: Number.isFinite(aiEstimate) ? aiEstimate : null,
    percentageDifference,
    coverage: calculation.coverage,
  });
}

const columns = ["title", "calculatedKcal", "aiEstimate", "percentageDifference", "coverage"];
const csv = [
  columns.join(","),
  ...rows.map((row) =>
    columns
      .map((column) => {
        const value = row[column] ?? "";
        return `"${String(value).replaceAll('"', '""')}"`;
      })
      .join(",")
  ),
].join("\n");
const outputPath = join(process.cwd(), "eval", "nutrition-results.csv");
await fs.mkdir(join(process.cwd(), "eval"), { recursive: true });
await fs.writeFile(outputPath, `${csv}\n`);

console.log("title | calculated kcal/serving | AI kcal/serving | abs % difference | coverage");
rows.forEach((row) => {
  console.log(
    `${row.title} | ${row.calculatedKcal ?? "—"} | ${row.aiEstimate ?? "—"} | ${
      row.percentageDifference?.toFixed(1) ?? "—"
    }% | ${(row.coverage * 100).toFixed(1)}%`
  );
});

if (rows.length < 5) {
  console.log("Fewer than 5 recipes have numeric ingredient grams; generate more dishes in the app first.");
} else {
  const averageCoverage =
    rows.reduce((sum, row) => sum + row.coverage, 0) / rows.length;
  const differences = rows
    .map((row) => row.percentageDifference)
    .filter((value) => value !== null)
    .sort((left, right) => left - right);
  const middle = Math.floor(differences.length / 2);
  const medianDifference =
    differences.length % 2
      ? differences[middle]
      : (differences[middle - 1] + differences[middle]) / 2;
  console.log(`average coverage=${(averageCoverage * 100).toFixed(1)}%`);
  console.log(`median absolute percentage difference=${medianDifference?.toFixed(1) ?? "—"}%`);
}
console.log(`wrote ${outputPath}`);
