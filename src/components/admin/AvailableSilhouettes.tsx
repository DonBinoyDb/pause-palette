"use client";

import { useEffect, useState } from "react";
import { AvailableSilhouette, ProductSilhouette, silhouetteCategoryKey, silhouetteNameKey } from "@/lib/silhouetteLibrary";

export default function AvailableSilhouettes({ selected, onSelect, excludeProductId, categories }: {
  selected: ProductSilhouette[];
  onSelect: (silhouette: ProductSilhouette) => void;
  excludeProductId?: string;
  categories: string[];
}) {
  const [items, setItems] = useState<AvailableSilhouette[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams();
    if (excludeProductId) query.set("excludeProductId", excludeProductId);
    async function load() {
      try {
        const response = await fetch(`/api/silhouettes?${query}`, {
          cache: "no-store", signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load available silhouettes.");
        setItems(data);
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error instanceof Error ? error.message : "Could not load available silhouettes.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [excludeProductId, attempt]);

  const chosenNames = new Set(selected.map((fit) => silhouetteNameKey(fit.name)));
  const categoryOptions = new Map(
    [...categories, ...items.map(({ silhouette }) => silhouette.category?.trim() || "General")]
      .map((name) => [silhouetteCategoryKey(name), name])
  );
  const filtered = items.filter(({ silhouette, sourceProductName }) =>
    (!category || (silhouetteCategoryKey(silhouette.category) || "general") === category) &&
    `${silhouette.name} ${sourceProductName}`.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <section className="mb-8 border border-gray-200 rounded-md bg-white p-5">
      <h3 className="text-xs font-medium tracking-widest text-gray-700 uppercase">Available Silhouettes</h3>
      <p className="text-xs text-gray-500 mt-2 mb-4">Reuse silhouettes from published products. You can adjust their details and price for this product after adding them.</p>
      {loading ? <p role="status" className="text-sm text-gray-500">Loading silhouettes…</p> : error ? (
        <div role="alert" className="text-sm text-red-700">
          <p>{error}</p>
          <button type="button" className="underline mt-2 cursor-pointer" onClick={() => {
            setError(""); setLoading(true); setAttempt((value) => value + 1);
          }}>Retry</button>
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm text-gray-500">Publish a product with silhouettes to make them available here.</p>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-2 mb-4">
            <input aria-label="Search available silhouettes" placeholder="Search silhouettes or products" value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full min-w-0 border border-gray-200 rounded px-3 py-2 text-sm text-gray-800" />
            <select aria-label="Filter silhouettes by category" value={category} onChange={(event) => setCategory(event.target.value)}
              className="border border-gray-200 rounded px-3 py-2 text-sm text-gray-800">
              <option value="">All categories</option>
              {[...categoryOptions].map(([key, name]) => <option key={key} value={key}>{name}</option>)}
            </select>
          </div>
          <div className="max-h-80 overflow-y-auto space-y-3">
            {filtered.map(({ key, sourceProductName, silhouette }) => {
              const isSelected = chosenNames.has(silhouetteNameKey(silhouette.name));
              const preview = silhouette.image || silhouette.iconUrl || silhouette.fitGuideImage;
              return (
                <div key={key} className="flex items-start gap-3 rounded border border-gray-100 p-3">
                  {preview && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview} alt={silhouette.name} className="w-14 h-16 object-contain bg-gray-50 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-gray-900 font-medium break-words">{silhouette.name}</p>
                    <p className="text-xs text-gray-500 mt-1">{[silhouette.category, silhouette.price != null ? `₹${silhouette.price.toLocaleString("en-IN")}` : "Uses product price"].filter(Boolean).join(" · ")}</p>
                    <p className="text-[11px] text-gray-400 mt-1 break-words">From {sourceProductName}</p>
                    <button type="button" disabled={isSelected} onClick={() => onSelect({ ...silhouette })}
                      className="mt-2 text-xs font-medium text-blue-700 cursor-pointer disabled:text-gray-400 disabled:cursor-default">
                      {isSelected ? "Already added" : "Add to this product"}
                    </button>
                  </div>
                </div>
              );
            })}
            {filtered.length === 0 && <p className="text-sm text-gray-500">No matching silhouettes.</p>}
          </div>
        </>
      )}
    </section>
  );
}
