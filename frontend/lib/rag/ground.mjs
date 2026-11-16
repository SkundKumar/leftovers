import { readFile } from "node:fs/promises";
import path from "node:path";
import { embedQuery } from "./embed.mjs";
import { rank } from "./vector.mjs";

let recipeIndex;

const modelName = (value) => String(value || "").replace(/^models\//, "");

async function loadIndex() {
  if (recipeIndex) return recipeIndex;

  try {
    const filePath = path.join(process.cwd(), "data", "recipe-index.json");
    recipeIndex = JSON.parse(await readFile(filePath, "utf8"));
    return recipeIndex;
  } catch (error) {
    console.error("[rag] grounding index load failed:", error);
    return null;
  }
}

export async function getReferenceRecipes(title, k = 3) {
  try {
    const index = await loadIndex();
    if (!index) return [];

    const configuredModel = modelName(process.env.EMBEDDING_MODEL);
    const indexModel = modelName(index.meta?.model);
    if (!configuredModel || configuredModel !== indexModel) {
      console.error(
        `[rag] grounding model mismatch: configured=${configuredModel} index=${indexModel}`
      );
      return [];
    }

    const vector = await embedQuery(`Dish: ${title}`);
    const indexVectorLength = index.items?.[0]?.vector?.length;
    if (vector.length !== indexVectorLength) {
      console.error(
        `[rag] grounding dimension mismatch: query=${vector.length} index=${indexVectorLength}`
      );
      return [];
    }

    return rank(vector, index.items || [])
      .slice(0, Math.max(0, Number(k) || 3))
      .map((recipe) => ({
        name: recipe.name,
        ingredients: Array.isArray(recipe.ingredients)
          ? recipe.ingredients.map(({ name, measure }) => ({ name, measure }))
          : [],
        method: String(recipe.instructions || "").trim().slice(0, 1200),
      }));
  } catch (error) {
    console.error("[rag] grounding failed:", error);
    return [];
  }
}
