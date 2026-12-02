"use client";

import Link from "next/link";
import { useShop } from "@/context/ShopContext";
import { getImageObjectPosition } from "@/lib/imagePosition";

// Matches Prisma Product model roughly, specifically what we need for the grid
type Product = {
  id: string;
  name: string;
  price: number;
  slug: string;
  images: string[];
  description?: string | null;
  sizes?: string[];
  isOutOfStock?: boolean;
  collection?: { name: string } | null;
};

export default function ProductGrid({
  products,
  showWishlist = false
}: {
  products: Product[];
  showWishlist?: boolean;
}) {
  const { toggleSaved, isSaved } = useShop();

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3 md:gap-x-8 gap-y-8 md:gap-y-16">
      {products.map((product) => {
        const shopProduct = {
          productId: product.id,
          name: product.name,
          price: product.price,
          image: product.images && product.images.length > 0 ? product.images[0] : "",
          category: product.collection?.name || "Uncategorized"
        };

        const isLandscapeOrContain = (product as any).imageFit === "contain" || (product as any).imageFit === "landscape";
        const objPos = getImageObjectPosition((product as any).imagePositions, shopProduct.image);

        return (
          <Link
            key={product.id}
            href={`/product/${product.slug}`}
            className="group flex flex-col cursor-pointer"
          >
            {/* Image Container */}
            <div className="relative aspect-[3/4] bg-gray-100 overflow-hidden mb-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={shopProduct.image || "https://images.unsplash.com/photo-1571513722275-4b41940f54b8?q=80&w=1974&auto=format&fit=crop"}
                alt={product.name}
                style={objPos ? { objectPosition: objPos } : undefined}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?q=80&w=2070&auto=format&fit=crop";
                }}
                className={`w-full h-full transition-transform duration-700 group-hover:scale-105 ${isLandscapeOrContain ? "object-contain bg-[#FBFBFA]" : "object-cover"
                  } ${product.isOutOfStock ? "opacity-75" : ""}`}
              />

              {/* Out of Stock Badge */}
              {product.isOutOfStock && (
                <span className="absolute top-2 md:top-3.5 left-2 md:left-3.5 z-10 px-2.5 py-1 bg-white/95 backdrop-blur-xs text-gray-800 border border-gray-200/80 text-[9px] md:text-[10px] tracking-[0.16em] uppercase font-medium shadow-2xs">
                  Out of Stock
                </span>
              )}

              {/* Wishlist Button (if enabled) */}
              {showWishlist && (
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleSaved(shopProduct);
                  }}
                  className={`absolute top-2 md:top-4 right-2 md:right-4 z-10 w-7 h-7 md:w-8 md:h-8 flex items-center justify-center rounded-full bg-white/80 backdrop-blur-sm transition-all duration-300 ${isSaved(product.id) ? 'text-red-500 opacity-100' : 'text-gray-400 opacity-100 md:opacity-0 md:group-hover:opacity-100 hover:text-gray-900 hover:scale-110'}`}
                >
                  {isSaved(product.id) ? '♥' : '♡'}
                </button>
              )}
            </div>

            {/* Product Info */}
            <div className="flex justify-between items-start gap-2 px-0.5 mt-2">
              <div className="min-w-0 flex-1">
                <h3 className="font-garamond text-[15px] md:text-[17px] text-gray-900 group-hover:text-gray-600 transition-colors truncate font-normal leading-tight">
                  {product.name}
                </h3>
                <p className="text-[12px] md:text-[14px] text-gray-500 truncate font-garamond italic leading-tight mt-0.5">
                  {shopProduct.category}
                </p>
              </div>
              <p suppressHydrationWarning className="font-garamond font-medium text-[14px] md:text-[16px] text-gray-900 whitespace-nowrap shrink-0 pt-0.5">
                ₹{product.price.toLocaleString("en-IN")}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
