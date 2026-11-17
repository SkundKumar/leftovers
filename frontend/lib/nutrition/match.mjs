import { ALIASES } from "./aliases.mjs";

export const MIN_SIMILARITY = 0.6;

const QUANTITY_PATTERN = /\b\d+(?:[.,]\d+)?\s*(?:\/\s*\d+)?\b/g;
const UNIT_PATTERN =
  /\b(?:kg|kgs|kilogram(?:s)?|g|gm|grams?|mg|ml|l|lit(?:er|re)s?|cup(?:s)?|tbsp|tablespoons?|tsp|teaspoons?|oz|ounces?|lb|pounds?|pieces?|pc|cloves?|bunch(?:es)?|slices?|pack(?:s|ets)?|cans?|cans?|pinch(?:es)?|handfuls?)\b/gi;
const ADJECTIVE_PATTERN =
  /\b(?:chopped|fresh|large|small|medium|diced|minced|sliced|ground|to taste|optional|peeled|washed|boiled|cooked|canned|dried|roasted)\b/gi;
const PROCESSED_TERMS = [
  "canned",
  "frozen",
  "dehydrated",
  "sweetened",
  "babyfood",
  "breaded",
];
const COOKED_TERMS = ["cooked", "canned", "dried", "roasted"];

export function cleanIngredientText(raw) {
  let text = String(raw || "")
    .toLowerCase()
    .replace(/[()]/g, " ")
    .replace(QUANTITY_PATTERN, " ")
    .replace(UNIT_PATTERN, " ")
    .replace(ADJECTIVE_PATTERN, " ")
    .replace(/[,:;/-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  for (const [alias, replacement] of Object.entries(ALIASES)) {
    text = text.replace(new RegExp(`\\b${alias}\\b`, "g"), replacement);
  }
  return text.replace(/\s+/g, " ").trim();
}

function candidateFood(candidate) {
  return candidate.food || candidate;
}

function candidateSimilarity(candidate) {
  return Number(candidate.similarity ?? candidate.score ?? 0);
}

export function pickBest(candidates, ingredientText, options = {}) {
  const original = String(ingredientText || "").toLowerCase();
  const cleaned = cleanIngredientText(ingredientText);
  const words = cleaned.split(" ").filter(Boolean);
  const askedForProcessed = COOKED_TERMS.some((term) => original.includes(term));
  const ranked = candidates
    .slice(0, 5)
    .map((candidate, index) => {
      const food = candidateFood(candidate);
      const description = String(food.description || "").toLowerCase();
      const startsWithIngredient = words.length > 0 &&
        words.every((word, wordIndex) => {
          if (wordIndex === 0) return description.startsWith(word);
          return description.includes(` ${word}`);
        });
      let score = candidateSimilarity(candidate);
      if (startsWithIngredient) score += 0.2;
      if (!askedForProcessed && PROCESSED_TERMS.some((term) => description.includes(term))) {
        score -= 0.15;
      }
      if (!askedForProcessed && description.includes("raw")) score += 0.03;
      return { candidate, food, score, index };
    })
    .sort((left, right) => right.score - left.score || left.index - right.index);

  const best = ranked[0];
  if (!best || candidateSimilarity(best.candidate) < MIN_SIMILARITY) {
    return { status: "unmatched" };
  }
  return {
    status: "matched",
    food: best.food,
    similarity: candidateSimilarity(best.candidate),
  };
}
