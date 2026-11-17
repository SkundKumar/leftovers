function round(value) {
  return Math.round(value * 10) / 10;
}

export function computeRecipeNutrition(items, servings) {
  const total = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  const uncounted = [];
  let counted = 0;

  for (const item of items) {
    if (typeof item.grams !== "number" || !Number.isFinite(item.grams)) {
      uncounted.push({ ingredient: item.ingredient, reason: "no_grams" });
      continue;
    }
    if (item.match?.status !== "matched" || !item.match.food?.per100g) {
      uncounted.push({ ingredient: item.ingredient, reason: "unmatched" });
      continue;
    }

    counted += 1;
    const factor = item.grams / 100;
    for (const nutrient of Object.keys(total)) {
      total[nutrient] += Number(item.match.food.per100g[nutrient] || 0) * factor;
    }
  }

  const roundedTotal = Object.fromEntries(
    Object.entries(total).map(([key, value]) => [key, round(value)])
  );
  const perServing =
    typeof servings === "number" && Number.isFinite(servings) && servings > 0
      ? Object.fromEntries(
          Object.entries(total).map(([key, value]) => [key, round(value / servings)])
        )
      : null;

  return {
    total: roundedTotal,
    perServing,
    counted,
    uncounted,
    coverage: items.length ? counted / items.length : 0,
  };
}
