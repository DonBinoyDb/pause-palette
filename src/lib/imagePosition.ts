export type ImagePosition = { x: number; y: number };
export type ImagePositionsMap = Record<string, ImagePosition>;

/**
 * Resolves CSS object-position ("X% Y%") for a product image URL from stored imagePositions JSON.
 */
export function getImageObjectPosition(
  imagePositions: unknown,
  src: string | undefined | null
): string | undefined {
  if (!src || !imagePositions || typeof imagePositions !== "object") return undefined;
  const pos = (imagePositions as ImagePositionsMap)[src];
  if (!pos || typeof pos.x !== "number" || typeof pos.y !== "number") return undefined;
  const x = Math.min(100, Math.max(0, pos.x));
  const y = Math.min(100, Math.max(0, pos.y));
  return `${x}% ${y}%`;
}

