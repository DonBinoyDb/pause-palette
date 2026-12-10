"use client";

import { getProductCode } from "@/lib/productCode";
import { useState, useEffect } from "react";
import { Package, Plus, Search, Edit, Copy } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

export default function ProductsManager() {
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [togglingStockId, setTogglingStockId] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await fetch("/api/products");
      const data = await res.json();
      setProducts(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to fetch products", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDuplicate = async (id: string, name: string) => {
    try {
      setDuplicatingId(id);
      toast.loading(`Duplicating "${name}"...`, { id: "duplicate" });

      const res = await fetch(`/api/products/${id}/duplicate`, {
        method: "POST",
      });

      const data = await res.json();
      if (data.success && data.product) {
        toast.success(`Duplicated "${name}" as Draft!`, { id: "duplicate" });
        router.push(`/admin/products/${data.product.id}/edit`);
      } else {
        toast.error(data.message || "Failed to duplicate product", { id: "duplicate" });
      }
    } catch (err) {
      console.error("Duplicate error:", err);
      toast.error("Error duplicating product", { id: "duplicate" });
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleToggleStock = async (id: string, name: string, currentlyOutOfStock: boolean) => {
    try {
      setTogglingStockId(id);
      const nextOutOfStock = !currentlyOutOfStock;
      const res = await fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOutOfStock: nextOutOfStock }),
      });

      if (res.ok) {
        setProducts((prev) =>
          prev.map((p) => (p.id === id ? { ...p, isOutOfStock: nextOutOfStock } : p))
        );
        toast.success(`"${name}" marked as ${nextOutOfStock ? "Out of Stock" : "In Stock"}`);
      } else {
        toast.error("Failed to update stock status");
      }
    } catch (err) {
      console.error("Stock toggle error:", err);
      toast.error("Error updating stock status");
    } finally {
      setTogglingStockId(null);
    }
  };

  const query = search.trim().toLowerCase();
  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(query) ||
    getProductCode(product).toLowerCase().includes(query)
  );

  return (
    <div className="w-full font-sans">
      
      {/* Dashboard Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">Inventory</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Manage your collection pieces and products.</p>
        </div>
        <Link 
          href="/admin/products/new"
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 shadow-sm shrink-0 active:scale-95"
        >
          <Plus size={18} />
          <span>New Product</span>
        </Link>
      </div>

      {/* Product List (Full Width) */}
      <div className="w-full">
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
          
          {/* Toolbar */}
          <div className="p-3.5 sm:p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50/30 gap-3">
            <div className="relative w-full max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input 
                suppressHydrationWarning
                type="text" 
                placeholder="Search by product name or code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
              />
            </div>
            <div className="text-xs sm:text-sm text-gray-500 font-medium shrink-0">
              {filteredProducts.length} <span className="hidden sm:inline">Product{filteredProducts.length !== 1 ? 's' : ''}</span>
            </div>
          </div>

          {/* List Content */}
          {loading ? (
            <div className="p-12 text-center text-sm text-gray-500">Loading inventory...</div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-12 sm:p-16 text-center text-sm text-gray-500 flex flex-col items-center">
              <Package className="text-gray-300 mb-3" size={40} />
              <p className="text-base font-medium text-gray-900 mb-1">No products found</p>
              <p className="text-xs sm:text-sm">Try adjusting your search or create a new product.</p>
              <Link 
                href="/admin/products/new"
                className="mt-4 text-blue-600 font-medium hover:underline flex items-center gap-1 text-sm"
              >
                <Plus size={16} /> Create one now
              </Link>
            </div>
          ) : (
            <>
              {/* Mobile Card View (Screens < md) */}
              <div className="divide-y divide-gray-100 md:hidden">
                {filteredProducts.map((product) => (
                  <Link
                    key={product.id}
                    href={`/admin/products/${product.id}/edit`}
                    className="p-3.5 flex items-center gap-3 hover:bg-gray-50 active:bg-gray-100 transition-colors"
                  >
                    <div className="w-14 h-16 bg-gray-100 rounded-md border border-gray-200 overflow-hidden flex items-center justify-center shrink-0">
                      {product.images && product.images[0] ? (
                        <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                      ) : (
                        <Package size={18} className="text-gray-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-semibold ${
                          product.isPublished 
                            ? "bg-green-50 text-green-700 border border-green-200" 
                            : "bg-gray-100 text-gray-600"
                        }`}>
                          {product.isPublished ? "Active" : "Draft"}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleToggleStock(product.id, product.name, Boolean(product.isOutOfStock));
                          }}
                          disabled={togglingStockId === product.id}
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-semibold border transition-colors ${
                            product.isOutOfStock
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200"
                          }`}
                          title="Click to toggle stock status"
                        >
                          {product.isOutOfStock ? "Out of Stock" : "In Stock"}
                        </button>
                        {product.collection?.name && (
                          <span className="text-[11px] text-gray-500 truncate">
                            • {product.collection.name}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-medium text-gray-900 truncate">
                        {product.name}
                      </h3>
                      <p className="text-xs text-gray-500 font-mono mt-1">{getProductCode(product)}</p>
                      <p className="text-xs font-bold text-gray-900 mt-0.5">
                        ₹{product.price.toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleDuplicate(product.id, product.name);
                        }}
                        disabled={duplicatingId === product.id}
                        className="p-2 text-gray-400 hover:text-gray-900 transition-colors disabled:opacity-50"
                        title="Duplicate as Draft"
                      >
                        <Copy size={16} />
                      </button>
                      <div className="p-2 text-gray-400">
                        <Edit size={16} />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Desktop Table View (Screens >= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50/50">
                      <th className="px-6 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider w-[80px]">Image</th>
                      <th className="px-6 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Product Info</th>
                      <th className="px-6 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Collection</th>
                      <th className="px-6 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Price</th>
                      <th className="px-6 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredProducts.map((product) => (
                      <tr 
                        key={product.id} 
                        onClick={() => router.push(`/admin/products/${product.id}/edit`)}
                        className="hover:bg-gray-50/75 transition-colors group cursor-pointer"
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="w-12 h-16 bg-gray-100 rounded-md border border-gray-200 overflow-hidden flex items-center justify-center flex-shrink-0">
                            {product.images && product.images[0] ? (
                              <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                            ) : (
                              <Package size={18} className="text-gray-400" />
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-gray-900 group-hover:text-blue-600 transition-colors">{product.name}</span>
                            <span className="text-xs text-gray-500 mt-1 font-mono">{getProductCode(product)}</span>
                            <span className="text-xs text-gray-500 mt-1 bg-gray-100 px-2 py-0.5 rounded-full self-start font-mono">/{product.slug}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                              product.isPublished 
                                ? "bg-green-50 text-green-700 border-green-200" 
                                : "bg-gray-50 text-gray-600 border-gray-200"
                            }`}>
                              {product.isPublished ? "Active" : "Draft"}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleStock(product.id, product.name, Boolean(product.isOutOfStock));
                              }}
                              disabled={togglingStockId === product.id}
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors cursor-pointer disabled:opacity-50 ${
                                product.isOutOfStock
                                  ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                                  : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                              }`}
                              title="Click to toggle stock status"
                            >
                              {product.isOutOfStock ? "Out of Stock" : "In Stock"}
                            </button>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-600">
                            {product.collection?.name || <span className="italic text-gray-400">Uncategorized</span>}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          ₹{product.price.toLocaleString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDuplicate(product.id, product.name);
                              }}
                              disabled={duplicatingId === product.id}
                              className="p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                              title="Duplicate as Draft"
                            >
                              <Copy size={17} />
                            </button>
                            <Link 
                              href={`/admin/products/${product.id}/edit`} 
                              onClick={(e) => e.stopPropagation()}
                              className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Edit"
                            >
                              <Edit size={18} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
