import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function value(value) {
  return value == null ? "—" : value;
}

export function NutritionCalc({ nutritionCalc, aiNutrition }) {
  if (!nutritionCalc) return null;

  return (
    <Card className="mt-6 border-orange-200">
      <CardHeader>
        <CardTitle>Nutrition (calculated from ingredient weights)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {[
            ["kcal", nutritionCalc.perServing?.kcal],
            ["Protein", nutritionCalc.perServing?.protein],
            ["Carbs", nutritionCalc.perServing?.carbs],
            ["Fat", nutritionCalc.perServing?.fat],
          ].map(([label, amount]) => (
            <div key={label} className="rounded-md bg-stone-50 p-3 text-center">
              <div className="text-xl font-bold text-stone-900">
                {value(amount)}
              </div>
              <div className="text-xs font-bold uppercase tracking-wide text-stone-500">
                {label}
              </div>
            </div>
          ))}
        </div>

        <p className="text-sm text-stone-600">
          Source: USDA FoodData Central. {nutritionCalc.counted} of{" "}
          {nutritionCalc.items?.length || 0} ingredients counted.
        </p>

        <details className="group">
          <summary className="cursor-pointer text-sm font-semibold text-stone-800">
            How we matched each ingredient
          </summary>
          <div className="mt-3 space-y-2">
            {(nutritionCalc.items || []).map((item) => (
              <div
                key={`${item.ingredient}-${item.fdcId || "unmatched"}`}
                className="flex items-start justify-between gap-3 border-b border-stone-100 pb-2 text-sm"
              >
                <div>
                  <div className="font-medium text-stone-800">
                    {item.ingredient} ({value(item.grams)} g)
                  </div>
                  {item.matchedFood ? (
                    <div className="text-stone-500">
                      {item.matchedFood} ({item.similarity?.toFixed(3)})
                    </div>
                  ) : (
                    <div className="text-red-600">not matched, not counted</div>
                  )}
                </div>
                <Badge variant={item.status === "matched" ? "secondary" : "destructive"}>
                  {item.status}
                </Badge>
              </div>
            ))}
          </div>
        </details>

        {aiNutrition?.calories != null && (
          <p className="text-sm text-stone-600">
            The AI&apos;s own estimate for this recipe: {aiNutrition.calories} kcal
          </p>
        )}
        <p className="text-xs text-stone-500">
          Matches come from a search over the USDA food list and can be wrong.
          Not medical advice.
        </p>
      </CardContent>
    </Card>
  );
}
