export type ProductSilhouette = {
  name: string;
  iconUrl: string;
  image?: string;
  description?: string;
  fitGuideDescription?: string;
  fitGuideImage?: string;
  price?: number;
  category?: string;
};

export type AvailableSilhouette = {
  key: string;
  sourceProductName: string;
  silhouette: ProductSilhouette;
};

export function silhouetteNameKey(name: string): string {
  return name.trim().toLowerCase();
}

/** Keep distinct cuts, images, categories and prices even when names match. */
export function collectPublishedSilhouettes(products: {
  name: string;
  fits: unknown;
}[]): AvailableSilhouette[] {
  const seen = new Set<string>();
  const available: AvailableSilhouette[] = [];
  for (const product of products) {
    if (!Array.isArray(product.fits)) continue;
    for (const fit of product.fits) {
      if (!fit || typeof fit.name !== "string" || !fit.name.trim()) continue;
      const text = (value: unknown) => typeof value === "string" ? value : "";
      const silhouette: ProductSilhouette = {
        name: fit.name.trim(),
        iconUrl: text(fit.iconUrl),
        image: text(fit.image),
        description: text(fit.description),
        fitGuideDescription: text(fit.fitGuideDescription),
        fitGuideImage: text(fit.fitGuideImage),
        category: text(fit.category),
        ...(typeof fit.price === "number" && Number.isFinite(fit.price) && fit.price >= 0
          ? { price: fit.price } : {}),
      };
      const key = JSON.stringify({ ...silhouette, name: silhouetteNameKey(silhouette.name) });
      if (seen.has(key)) continue;
      seen.add(key);
      available.push({ key, sourceProductName: product.name, silhouette });
    }
  }
  return available;
}
