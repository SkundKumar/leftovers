"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getRealRecipesForPantry } from "@/actions/rag.actions";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function PantryRealRecipes() {
  const [result, setResult] = useState();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadRecipes = async () => {
      try {
        const response = await getRealRecipesForPantry();
        if (active) setResult(response);
      } catch (error) {
        console.error("Error loading real pantry recipes:", error);
        if (active) setResult({ success: false, recipes: [] });
      } finally {
        if (active) setLoading(false);
      }
    };

    loadRecipes();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <p className="mt-10 text-sm text-stone-500">
        Looking through real recipes...
      </p>
    );
  }

  if (!result?.success || !result.recipes?.length) return null;

  const hidden = result.hidden || [];

  return (
    <section className="mt-12">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-stone-900">
          From our recipe database
        </h2>
        <p className="text-stone-600 font-light">
          Real recipes that fit what is in your pantry.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {result.recipes.map((recipe) => {
          const used = recipe.coverage?.used || [];
          const missing = recipe.coverage?.missing || [];
          return (
            <Link
              key={recipe.id}
              href={`/recipe?cook=${encodeURIComponent(recipe.name)}`}
            >
              <Card className="h-full overflow-hidden rounded-none border-stone-200 transition-all hover:-translate-y-1 hover:shadow-xl">
                {recipe.thumb && (
                  <div className="relative aspect-video">
                    <Image
                      src={recipe.thumb}
                      alt={recipe.name}
                      fill
                      unoptimized
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 50vw"
                    />
                  </div>
                )}
                <CardHeader>
                  <div className="mb-2 flex flex-wrap gap-2">
                    <Badge variant="outline" className="capitalize">
                      {recipe.category || "Recipe"}
                    </Badge>
                    <Badge variant="outline">{recipe.area || "Unknown"}</Badge>
                  </div>
                  <CardTitle>{recipe.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-stone-600">
                    You have {used.length} of {used.length + missing.length}{" "}
                    ingredients
                  </p>
                  {missing.length > 0 && (
                    <p className="mt-2 text-xs text-stone-500">
                      Missing: {missing.join(", ")}
                    </p>
                  )}
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {hidden.length > 0 && (
        <div className="mt-6 text-sm text-stone-500">
          <p>
            {hidden.length} recipes hidden because of your allergy or diet
            settings.{" "}
            <Link href="/settings" className="underline hover:text-stone-800">
              Update settings
            </Link>
          </p>
          <details className="mt-2">
            <summary className="cursor-pointer">View hidden recipes</summary>
            <ul className="mt-2 list-disc pl-5">
              {hidden.map((item) => (
                <li key={item.name}>
                  {item.name}: {item.reasons.map((reason) => reason.reason).join(", ")}
                </li>
              ))}
            </ul>
          </details>
        </div>
      )}

      <p className="mt-6 text-xs text-stone-500">
        The allergy filter is a simple keyword check for now, not a guarantee.
      </p>
    </section>
  );
}
