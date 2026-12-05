/** A silhouette price is its full unit price, not a surcharge. */
export function getSilhouettePrice(basePrice: number, fits: unknown, name?: string | null): number {
  if (!name || !Array.isArray(fits)) return basePrice;
  const fit = fits.find((fit) => typeof fit?.name === "string" && fit.name.trim().toLowerCase() === name.trim().toLowerCase());
  return typeof fit?.price === "number" && Number.isFinite(fit.price) && fit.price >= 0
    ? fit.price
    : basePrice;
}

export function hasInvalidSilhouettePrice(fits: unknown): boolean {
  return Array.isArray(fits) && fits.some((fit) => fit?.price != null &&
    (typeof fit.price !== "number" || !Number.isFinite(fit.price) || fit.price < 0));
}
