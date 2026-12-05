export function getProductCode(product: { id: string; productCode?: string | null }): string {
  return product.productCode?.trim() || `PP-${product.id.slice(-6).toUpperCase()}`;
}

export function generateProductCode(): string {
  return `PP-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;
}

export function normalizeProductCode(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string") throw new Error("Product code must be text.");
  const code = value.trim().toUpperCase();
  if (!code) return null;
  if (!/^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(code)) {
    throw new Error("Use up to 64 letters, numbers, hyphens or underscores for the product code.");
  }
  return code;
}
