import { readFile } from "node:fs/promises";
import { embedQuery } from "../lib/rag/embed.mjs";
import { coverage } from "../lib/rag/pantry.mjs";
import { findViolations } from "../lib/rag/keywordFilter.mjs";
import { rank } from "../lib/rag/vector.mjs";

const index = JSON.parse(
  await readFile(new URL("../data/recipe-index.json", import.meta.url), "utf8")
);
const pantryItems = ["spinach", "paneer", "onion"];
const profile = { allergens: ["dairy"], diet: "none" };
const vector = await embedQuery(`Ingredients available: ${pantryItems.join(", ")}`);
const ranked = rank(vector, index.items);
const kept = [];
const hidden = [];

for (const recipe of ranked) {
  if (kept.length >= 6) break;
  const reasons = findViolations(recipe, profile);
  if (reasons.length > 0) {
    hidden.push({ name: recipe.name, reasons });
  } else {
    kept.push({
      name: recipe.name,
      score: recipe.score,
      coverage: coverage(recipe, pantryItems),
    });
  }
}

if (!hidden.some(({ reasons }) =>
  reasons.some(({ reason }) => reason === "allergen:dairy")
)) {
  throw new Error("Expected at least one dairy recipe to be hidden");
}

console.log("Kept recipes:", kept);
console.log("Hidden recipes:", hidden);
