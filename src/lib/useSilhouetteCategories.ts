"use client";

import { useEffect, useState } from "react";
import { DEFAULT_PRODUCT_SILHOUETTE_CATEGORIES } from "@/lib/silhouetteLibrary";

const endpoint = "/api/silhouette-categories";

export function useSilhouetteCategories(active: boolean) {
  const [categories, setCategories] = useState(DEFAULT_PRODUCT_SILHOUETTE_CATEGORIES);
  const [categoryError, setCategoryError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("Could not load custom silhouette categories.");
        const names: string[] = await response.json();
        setCategories((current) => [...new Set([...current, ...names])]);
        setCategoryError("");
      } catch {
        if (!controller.signal.aborted) setCategoryError("Could not load custom silhouette categories.");
      }
    }
    void load();
    return () => controller.abort();
  }, [active, attempt]);

  async function addCategory(name: string) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not save the category.");
    const savedName: string = data.name;
    setCategories((current) => current.includes(savedName) ? current : [...current, savedName]);
    return savedName;
  }

  return {
    categories,
    categoryError,
    retryCategories: () => setAttempt((value) => value + 1),
    addCategory,
  };
}
