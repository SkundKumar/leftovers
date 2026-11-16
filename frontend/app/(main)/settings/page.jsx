"use client";

import { useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ALLERGEN_OPTIONS,
  DIET_OPTIONS,
  readRestrictions,
} from "@/lib/restrictions";

export default function SettingsPage() {
  const { isLoaded, user } = useUser();
  const [restrictions, setRestrictions] = useState({
    allergens: [],
    diet: "none",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setRestrictions(readRestrictions(user));
    }
  }, [user]);

  if (!isLoaded || !user) return null;

  const toggleAllergen = (value) => {
    setRestrictions((current) => ({
      ...current,
      allergens: current.allergens.includes(value)
        ? current.allergens.filter((item) => item !== value)
        : [...current.allergens, value],
    }));
  };

  const saveRestrictions = async () => {
    setSaving(true);
    try {
      await user.update({
        unsafeMetadata: {
          ...(user.unsafeMetadata || {}),
          restrictions,
        },
      });
      toast.success("Dietary preferences saved");
    } catch (error) {
      console.error("Error saving dietary restrictions:", error);
      toast.error("Unable to save dietary preferences");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-stone-50 px-4 pb-16 pt-24">
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-2 text-4xl font-bold text-stone-900">
          Dietary preferences
        </h1>
        <p className="mb-8 text-stone-600">
          We&apos;ll use these preferences when filtering recipe suggestions.
        </p>

        <Card className="mb-8 rounded-none border-2 border-stone-200 bg-white">
          <CardHeader>
            <CardTitle>Allergens</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2">
            {ALLERGEN_OPTIONS.map((option) => (
              <label
                key={option.value}
                className="flex items-center gap-3 text-stone-700"
              >
                <input
                  type="checkbox"
                  checked={restrictions.allergens.includes(option.value)}
                  onChange={() => toggleAllergen(option.value)}
                />
                {option.label}
              </label>
            ))}
            </div>
          </CardContent>
        </Card>

        <Card className="mb-8 rounded-none border-2 border-stone-200 bg-white">
          <CardHeader>
            <CardTitle>Diet</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
            {DIET_OPTIONS.map((option) => (
              <label
                key={option.value}
                className="flex items-center gap-3 text-stone-700"
              >
                <input
                  type="radio"
                  name="diet"
                  value={option.value}
                  checked={restrictions.diet === option.value}
                  onChange={() =>
                    setRestrictions((current) => ({
                      ...current,
                      diet: option.value,
                    }))
                  }
                />
                {option.label}
              </label>
            ))}
            </div>
          </CardContent>
        </Card>

        <p className="mb-6 text-sm text-stone-500">
          Leftovers reduces risk but is not a medical guarantee.
        </p>

        <Button
          type="button"
          variant="primary"
          onClick={saveRestrictions}
          disabled={saving}
        >
          {saving ? "Saving..." : "Save"}
        </Button>
      </div>
    </main>
  );
}
