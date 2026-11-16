// TEMPORARY keyword filter. It can miss hidden allergens. It will be replaced by a reviewed ingredient table.
// In the integrated app this is replaced by the hand-reviewed ingredient table
// (allergen and diet tags per ingredient). Keyword matching can MISS hidden
// allergens (for example worcestershire sauce contains fish), which is exactly
// why the real design uses a reviewed table. No imports.

export const ALLERGEN_KEYWORDS = {
  peanut: ["peanut", "groundnut"],
  tree_nut: ["almond", "cashew", "walnut", "pecan", "pistachio", "hazelnut", "macadamia", "pine nut"],
  dairy: ["milk", "butter", "cheese", "cream", "yogurt", "yoghurt", "ghee", "paneer", "custard", "mozzarella", "parmesan", "cheddar", "feta", "ricotta", "mascarpone", "creme fraiche", "double cream", "gruyere", "halloumi"],
  egg: ["egg", "mayonnaise"],
  gluten: ["flour", "bread", "pasta", "spaghetti", "noodle", "couscous", "breadcrumb", "pastry", "tortilla", "naan", "bulgur", "barley", "lasagne", "macaroni", "pita", "bun", "wrap", "biscuit", "cracker", "oats", "semolina"],
  soy: ["soy", "tofu", "miso", "edamame", "tempeh"],
  fish: ["fish", "salmon", "tuna", "cod", "anchov", "haddock", "mackerel", "sardine", "trout", "herring", "worcestershire"],
  shellfish: ["prawn", "shrimp", "crab", "lobster", "mussel", "clam", "oyster", "scallop", "squid"],
  sesame: ["sesame", "tahini"],
  mustard: ["mustard"],
};

export const ALLOWED_ALLERGENS = Object.keys(ALLERGEN_KEYWORDS);
export const ALLOWED_DIETS = ["none", "vegetarian", "vegan"];

export const MEAT_KEYWORDS = [
  "chicken", "beef", "pork", "lamb", "mutton", "bacon", "ham", "sausage", "turkey", "duck", "veal",
  "mince", "steak", "chorizo", "salami", "prosciutto", "gelatine", "gelatin", "lard", "venison",
  "fish", "salmon", "tuna", "cod", "anchov", "haddock", "mackerel", "sardine", "trout", "herring",
  "prawn", "shrimp", "crab", "lobster", "mussel", "clam", "oyster", "scallop", "squid", "worcestershire",
];

export const ANIMAL_PRODUCT_KEYWORDS = [
  "milk", "butter", "cheese", "cream", "yogurt", "yoghurt", "ghee", "paneer", "egg", "honey",
  "mayonnaise", "custard", "mozzarella", "parmesan", "cheddar", "feta", "ricotta", "mascarpone",
];

function hasKeyword(text, keywords) {
  return keywords.find((k) => text.includes(k)) || null;
}

// profile: { allergens: string[], diet: "none"|"vegetarian"|"vegan" }
// Returns a list of reasons; empty list means "no keyword conflict found".
export function findViolations(meal, profile = {}) {
  const allergens = profile.allergens || [];
  const diet = profile.diet || "none";
  const reasons = [];
  for (const ing of meal.ingredients) {
    const text = ing.name.toLowerCase();
    for (const a of allergens) {
      const kws = ALLERGEN_KEYWORDS[a] || [];
      const hit = hasKeyword(text, kws);
      if (hit) reasons.push({ ingredient: ing.name, reason: `allergen:${a}` });
    }
    if (diet === "vegetarian" || diet === "vegan") {
      if (hasKeyword(text, MEAT_KEYWORDS)) reasons.push({ ingredient: ing.name, reason: "diet:vegetarian" });
    }
    if (diet === "vegan") {
      if (hasKeyword(text, ANIMAL_PRODUCT_KEYWORDS)) reasons.push({ ingredient: ing.name, reason: "diet:vegan" });
    }
  }
  return reasons;
}
