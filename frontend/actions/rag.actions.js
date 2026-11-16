"use server";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { currentUser } from "@clerk/nextjs/server";
import { checkUser } from "@/lib/checkUser";
import { getPantryItems } from "@/actions/pantry.actions";
import { readRestrictions } from "@/lib/restrictions";
import { embedQuery } from "@/lib/rag/embed.mjs";
import { coverage } from "@/lib/rag/pantry.mjs";
import { findViolations } from "@/lib/rag/keywordFilter.mjs";
import { rank } from "@/lib/rag/vector.mjs";

let recipeIndex;

const modelName = (value) => String(value || "").replace(/^models\//, "");

async function loadRecipeIndex() {
  if (recipeIndex) return recipeIndex;

  const filePath = path.join(process.cwd(), "data", "recipe-index.json");
  try {
    recipeIndex = JSON.parse(await readFile(filePath, "utf8"));
    return recipeIndex;
  } catch (error) {
    console.error("[rag] unable to load recipe index:", error);
    return null;
  }
}

export async function getRealRecipesForPantry({ k = 6 } = {}) {
  const startedAt = Date.now();
  let itemCount = 0;
  let keptCount = 0;
  let hiddenCount = 0;
  const finish = (result) => {
    console.log(
      `[rag] items=${itemCount} kept=${keptCount} hidden=${hiddenCount} ms=${
        Date.now() - startedAt
      }`
    );
    return result;
  };

  if (process.env.ENABLE_RAG === "false") {
    return finish({ success: false, recipes: [], error: "disabled" });
  }

  try {
    const user = await checkUser();
    if (!user) {
      throw new Error("User not authenticated");
    }

    const pantryResult = await getPantryItems();
    const pantryItems = Array.isArray(pantryResult?.items)
      ? pantryResult.items
          .map((item) => String(item?.name || "").trim())
          .filter(Boolean)
      : [];
    itemCount = pantryItems.length;
    if (pantryItems.length === 0) {
      return finish({ success: true, recipes: [], empty: true });
    }

    let profile = { allergens: [], diet: "none" };
    try {
      profile = readRestrictions(await currentUser());
    } catch (error) {
      console.error("[rag] unable to read restrictions:", error);
    }

    const index = await loadRecipeIndex();
    if (!index) {
      console.error("[rag] recipe index is missing");
      return finish({ success: false, recipes: [], error: "no_index" });
    }

    const expectedModel = modelName(process.env.EMBEDDING_MODEL);
    const indexModel = modelName(index.meta?.model);
    if (expectedModel !== indexModel) {
      console.error(
        `[rag] model mismatch: configured=${expectedModel} index=${indexModel}`
      );
      return finish({ success: false, recipes: [], error: "model_mismatch" });
    }

    const query = `Ingredients available: ${pantryItems.join(", ")}`;
    const queryVector = await embedQuery(query);
    const indexVectorLength = index.items?.[0]?.vector?.length;
    if (queryVector.length !== indexVectorLength) {
      console.error(
        `[rag] dimension mismatch: query=${queryVector.length} index=${indexVectorLength}`
      );
      return finish({ success: false, recipes: [], error: "dimension_mismatch" });
    }

    const limit = Math.max(0, Number(k) || 6);
    const ranked = rank(queryVector, index.items || []);
    const recipes = [];
    const hidden = [];

    for (const recipe of ranked) {
      if (recipes.length >= limit) break;
      const reasons = findViolations(recipe, profile);
      if (reasons.length > 0) {
        hidden.push({ name: recipe.name, reasons });
        continue;
      }

      const recipeCoverage = coverage(recipe, pantryItems);
      recipes.push({
        id: recipe.id,
        name: recipe.name,
        category: recipe.category,
        area: recipe.area,
        thumb: recipe.thumb,
        score: recipe.score,
        coverage: recipeCoverage,
      });
    }

    keptCount = recipes.length;
    hiddenCount = hidden.length;
    return finish({
      success: true,
      recipes,
      hidden,
      profile,
      indexSize: index.items?.length || 0,
    });
  } catch (error) {
    console.error("[rag] failed to retrieve recipes:", error);
    return finish({ success: false, recipes: [], error: "failed" });
  }
}
