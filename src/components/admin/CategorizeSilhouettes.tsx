import type { Dispatch, SetStateAction } from "react";
import SilhouetteCategoryInput from "@/components/admin/SilhouetteCategoryInput";
import type { ProductSilhouette } from "@/lib/silhouetteLibrary";

export default function CategorizeSilhouettes({ fits, categories, setFits }: {
  fits: ProductSilhouette[];
  categories: string[];
  setFits: Dispatch<SetStateAction<ProductSilhouette[]>>;
}) {
  if (!fits.length) return null;

  return (
    <section className="mb-8 rounded-md border border-gray-200 bg-white p-5">
      <h3 className="mb-3 text-xs font-medium uppercase tracking-widest text-gray-700">Categorize existing silhouettes</h3>
      <div className="divide-y divide-gray-100">
        {fits.map((fit, index) => {
          const name = fit.name || `Silhouette ${index + 1}`;
          return (
            <div key={index} className="grid items-center gap-1 py-2 sm:grid-cols-[1fr_12rem] sm:gap-4">
              <span className="break-words text-sm text-gray-800">{name}</span>
              <SilhouetteCategoryInput
                value={fit.category ?? ""}
                categories={categories}
                silhouetteName={name}
                onChange={(value) => setFits((current) => current.map((item, itemIndex) =>
                  itemIndex === index ? { ...item, category: value || undefined } : item
                ))}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
