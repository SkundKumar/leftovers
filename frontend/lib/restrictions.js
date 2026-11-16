import {
  ALLOWED_ALLERGENS,
  ALLOWED_DIETS,
} from "./rag/keywordFilter.mjs";

const readableLabel = (value) =>
  value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

export const ALLERGEN_OPTIONS = ALLOWED_ALLERGENS.map((value) => ({
  value,
  label: readableLabel(value),
}));

export const DIET_OPTIONS = ALLOWED_DIETS.map((value) => ({
  value,
  label: readableLabel(value),
}));

export function readRestrictions(clerkUser) {
  try {
    const restrictions = clerkUser?.unsafeMetadata?.restrictions;
    const allergens = Array.isArray(restrictions?.allergens)
      ? restrictions.allergens.filter((value) =>
          ALLOWED_ALLERGENS.includes(value)
        )
      : [];
    const diet = ALLOWED_DIETS.includes(restrictions?.diet)
      ? restrictions.diet
      : "none";

    return { allergens, diet };
  } catch (error) {
    console.error("Error reading dietary restrictions:", error);
    return { allergens: [], diet: "none" };
  }
}
