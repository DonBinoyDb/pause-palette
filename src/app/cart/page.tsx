"use client";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackButton from "@/components/BackButton";
import { useShop } from "@/context/ShopContext";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Minus, Plus, X, ArrowRight, ShoppingBag } from "lucide-react";
import Link from "next/link";

export default function CartPage() {
  const { cart, removeFromCart, updateQuantity, cartTotal } = useShop();
  const { status } = useSession();
  const router = useRouter();
  const [whatsappNumber, setWhatsappNumber] = useState("917907629021");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  useEffect(() => {
    fetch("/api/settings/contact")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.whatsappNumber) {
          const digits = data.whatsappNumber.replace(/\D/g, "");
          if (digits) setWhatsappNumber(digits);
        }
      })
      .catch(() => {});
  }, []);

  const handleWhatsAppCheckout = () => {
    const phoneNumber = whatsappNumber || "917907629021"; 
    const orderId = `PP-${Math.floor(100000 + Math.random() * 900000)}`;

    let message = "Hello Pause Palette!\n\n";
    message += "A new order has been placed through the website.\n\n";
    message += "ORDER DETAILS\n";
    message += `Order ID: ${orderId}\n\n`;

    cart.forEach((item, index) => {
      const code = item.curatedDetails?.isCurated
        ? (item.curatedDetails.mode ? `PP-CUR-${item.curatedDetails.mode.toUpperCase()}` : "PP-CURATED")
        : (item.productId ? `PP-${item.productId.slice(-6).toUpperCase()}` : "PP-PIECE");

      const technique = item.curatedDetails?.technique 
        || (item.curatedDetails?.mode === "embroidery" ? "Theme Embroidery" : item.curatedDetails?.mode === "illustration" ? "Original Print" : item.curatedDetails?.mode === "solid" ? "Pure Solid Linen" : "Handcrafted");

      const silhouette = item.curatedDetails?.silhouetteName 
        || (item.silhouette ? item.silhouette.replace(/-/g, " ") : "Signature Fit");

      const colour = item.curatedDetails?.colorName 
        || item.color 
        || "Standard";

      if (cart.length > 1) {
        message += `[Item ${index + 1}]\n`;
      }
      message += `Product Code : ${code}\n`;
      message += `Product: ${item.name}\n`;
      message += `Technique: ${technique}\n`;
      message += `Silhouette: ${silhouette}\n`;
      message += `Size: ${item.size}\n`;
      message += `Linen Colour: ${colour}\n`;
      message += `Quantity: ${item.quantity}\n\n`;
    });

    message += `ORDER TOTAL: ₹${cartTotal.toLocaleString("en-IN")}\n\n`;
    message += "Payment pending.\n\n";
    message += "Please share the payment instructions with the customer.";

    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/${phoneNumber}?text=${encodedMessage}`, '_blank');
  };

  const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <main className="flex min-h-screen flex-col bg-white">
      <Navbar variant="dark" />

      {/* Centered Editorial Hero Header (matching Saved & Shop pages) */}
      <div className="pt-28 md:pt-36 pb-8 md:pb-12 px-6 bg-white border-b border-gray-100">
        <div className="container mx-auto w-full max-w-[1200px]">
          <div className="mb-4">
            <BackButton fallbackHref="/shop/all" />
          </div>
          <div className="text-center">
            <h1 className="font-garamond text-[16px] md:text-[18px] text-gray-500 font-semibold tracking-[0.2em] uppercase mb-2">
              Your Bag
            </h1>
            <p className="font-garamond text-[14px] md:text-[15px] italic text-gray-400">
              {totalQuantity === 0
                ? "Your shopping bag is empty."
                : `${totalQuantity} ${totalQuantity === 1 ? "piece" : "pieces"} carefully selected for slow living.`}
            </p>
          </div>
        </div>
      </div>

      <div className="py-12 md:py-16 px-4 md:px-8 lg:px-16 container mx-auto w-full max-w-[1200px] flex-1">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center max-w-lg mx-auto">
            <div className="w-14 h-14 rounded-full bg-[#F4F8FB] border border-[#79A7D3]/20 flex items-center justify-center text-[#79A7D3] mb-5 shadow-2xs">
              <ShoppingBag size={22} strokeWidth={1.5} />
            </div>
            <h2 className="font-garamond text-2xl md:text-3xl text-gray-800 font-normal mb-3">
              Your bag is empty
            </h2>
            <p className="font-garamond text-[14.5px] md:text-[15.5px] italic text-gray-500 leading-relaxed max-w-md mb-8">
              Discover our latest pieces and timeless essentials to begin curating your wardrobe.
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <Link
                href="/shop/new-in"
                className="w-full sm:w-auto bg-[#79A7D3] hover:bg-[#6895C2] text-white font-garamond uppercase tracking-widest text-[13px] md:text-[13.5px] py-3.5 px-8 rounded-none sm:rounded-xs shadow-xs transition-colors flex items-center justify-center gap-2 font-medium cursor-pointer"
              >
                <span>Discover New In</span>
                <ArrowRight size={14} />
              </Link>
              <Link
                href="/collections"
                className="w-full sm:w-auto border border-[#79A7D3] bg-white hover:bg-[#F4F8FB] text-[#79A7D3] font-garamond uppercase tracking-widest text-[13px] md:text-[13.5px] py-3.5 px-8 rounded-none sm:rounded-xs transition-colors flex items-center justify-center font-medium cursor-pointer"
              >
                Explore Collections
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-10 lg:gap-14 items-start">
            
            {/* Cart Items List */}
            <div className="flex-1 w-full flex flex-col divide-y divide-gray-100">
              {cart.map((item) => {
                const isCurated = Boolean(
                  item.curatedDetails?.isCurated ||
                  item.productId.startsWith('curated-') ||
                  item.name.toLowerCase().includes('curated')
                );
                const itemHref = isCurated ? '/curate-your-piece' : `/product/${item.productId}`;

                return (
                  <div 
                    key={item.id} 
                    className="group flex gap-4 sm:gap-6 py-6 first:pt-0 items-start relative"
                  >
                    {/* Product Thumbnail */}
                    <Link 
                      href={itemHref}
                      className="w-22 sm:w-28 aspect-[3/4] bg-[#F7F6F4] shrink-0 overflow-hidden relative block border border-gray-100"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img 
                        src={item.image} 
                        alt={item.name} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out" 
                      />
                    </Link>
                    
                    {/* Product Details */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                      <div className="flex justify-between items-start gap-3">
                        <div className="min-w-0 pr-1 w-full">
                          {isCurated && (
                            <div className="flex items-center gap-2 mb-1.5">
                              <span className="text-[10px] uppercase tracking-[0.16em] font-medium text-[#4A7DAF] bg-[#F4F8FB] border border-[#DCE8F3] px-2 py-0.5">
                                Curated Piece
                              </span>
                              {item.curatedDetails?.modeTitle && (
                                <span className="text-[11px] font-garamond italic text-gray-400">
                                  {item.curatedDetails.modeTitle}
                                </span>
                              )}
                            </div>
                          )}

                          <div className="flex items-center gap-2.5 flex-wrap">
                            <Link 
                              href={itemHref} 
                              className="font-garamond text-lg sm:text-xl text-gray-900 hover:text-[#79A7D3] transition-colors block font-normal leading-snug"
                            >
                              {item.name}
                            </Link>
                            {item.isOutOfStock && (
                              <span className="text-[9.5px] uppercase tracking-[0.15em] font-medium text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5">
                                Out of Stock
                              </span>
                            )}
                          </div>
                          
                          {/* Rich Specs for Curated Piece */}
                          {item.curatedDetails ? (
                            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-gray-500 font-garamond">
                              <span>Fit: <span className="text-gray-800">{item.curatedDetails.audience}</span></span>
                              {item.curatedDetails.technique && (
                                <>
                                  <span className="text-gray-300">•</span>
                                  <span>Technique: <span className="text-gray-800">{item.curatedDetails.technique}</span></span>
                                </>
                              )}
                              {item.curatedDetails.pieceName && (
                                <>
                                  <span className="text-gray-300">•</span>
                                  <span>Piece: <span className="text-gray-800">{item.curatedDetails.pieceName}</span></span>
                                </>
                              )}
                              <span className="text-gray-300">•</span>
                              <span>Silhouette: <span className="text-gray-800">{item.curatedDetails.silhouetteName}</span></span>
                              <span className="text-gray-300">•</span>
                              <span>Size: <span className="text-gray-800">{item.size}</span></span>
                              {item.curatedDetails.colorName && (
                                <>
                                  <span className="text-gray-300">•</span>
                                  <span className="inline-flex items-center gap-1.5">
                                    Linen:{" "}
                                    {item.curatedDetails.colorImage ? (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img
                                        src={item.curatedDetails.colorImage}
                                        alt={item.curatedDetails.colorName}
                                        className="w-3.5 h-3.5 rounded-full object-cover border border-gray-300 inline-block"
                                      />
                                    ) : item.curatedDetails.colorHex ? (
                                      <span
                                        className="w-3.5 h-3.5 rounded-full border border-gray-300 inline-block"
                                        style={{ backgroundColor: item.curatedDetails.colorHex }}
                                      />
                                    ) : null}
                                    <span className="text-gray-800">{item.curatedDetails.colorName}</span>
                                  </span>
                                </>
                              )}
                              {item.curatedDetails.theme && (
                                <div className="w-full mt-1 text-[12px] italic text-[#4A7DAF]">
                                  Theme: &ldquo;{item.curatedDetails.theme}&rdquo;
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-gray-500 font-garamond mt-1.5">
                              <span>Size: <span className="text-gray-900 font-medium">{item.size}</span></span>
                              <span className="text-gray-300">•</span>
                              <span>Silhouette: <span className="text-gray-900 font-medium">{item.silhouette.replace(/-/g, ' ')}</span></span>
                              {item.color && (
                                <>
                                  <span className="text-gray-300">•</span>
                                  <span>Variant: <span className="text-gray-900 font-medium">{item.color}</span></span>
                                </>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Remove Button */}
                        <button 
                          onClick={() => removeFromCart(item.id)}
                          className="text-gray-400 hover:text-red-500 p-1.5 transition-colors shrink-0 cursor-pointer"
                          aria-label={`Remove ${item.name}`}
                          title="Remove item"
                        >
                          <X size={16} strokeWidth={1.5} />
                        </button>
                      </div>
                    
                      {/* Quantity & Price Row */}
                      <div className="flex items-center justify-between mt-4 pt-2">
                        {/* Minimalist Quantity Stepper */}
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-gray-400 font-garamond">Qty:</span>
                          <div className="flex items-center border border-gray-200 bg-white">
                            <button 
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)} 
                              className="px-2.5 py-1.5 text-gray-500 hover:text-gray-900 transition-colors cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus size={11} />
                            </button>
                            <span className="w-7 text-center text-sm font-garamond text-gray-900">
                              {item.quantity}
                            </span>
                            <button 
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)} 
                              className="px-2.5 py-1.5 text-gray-500 hover:text-gray-900 transition-colors cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus size={11} />
                            </button>
                          </div>
                        </div>
                        
                        {/* Line Item Total */}
                        <div className="text-right">
                          <div className="font-garamond text-lg sm:text-xl text-gray-900 font-medium">
                            ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                          </div>
                          {item.quantity > 1 && (
                            <div className="text-xs text-gray-400 font-garamond italic">
                              ₹{item.price.toLocaleString("en-IN")} each
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Clean Editorial Order Summary */}
            <div className="w-full lg:w-[380px] shrink-0 sticky top-28 md:top-36">
              <div className="bg-white p-6 sm:p-8 border border-[#DCE8F3] shadow-xs">
                <h2 className="font-garamond text-xs tracking-[0.2em] uppercase font-semibold text-gray-500 mb-6 pb-3 border-b border-gray-100">
                  Order Summary
                </h2>
                
                <div className="flex flex-col gap-3.5 text-sm text-gray-600 font-garamond mb-6 border-b border-gray-100 pb-6">
                  <div className="flex justify-between items-center">
                    <span>Subtotal ({totalQuantity} {totalQuantity === 1 ? 'item' : 'items'})</span>
                    <span className="text-base text-gray-900 font-medium">
                      ₹{cartTotal.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Shipping</span>
                    <span className="text-xs italic text-gray-400">Calculated at checkout</span>
                  </div>
                </div>
                
                <div className="flex justify-between items-baseline mb-7">
                  <span className="font-garamond text-xs tracking-[0.18em] uppercase font-semibold text-gray-700">
                    Estimated Total
                  </span>
                  <span className="font-garamond text-2xl md:text-3xl text-gray-900 font-medium">
                    ₹{cartTotal.toLocaleString("en-IN")}
                  </span>
                </div>
                
                <div className="flex flex-col gap-2.5">
                  {cart.some((i) => i.isOutOfStock) ? (
                    <div className="space-y-2">
                      <button
                        type="button"
                        disabled
                        className="w-full bg-gray-100 border border-gray-200 text-gray-400 py-4 px-6 flex items-center justify-center font-garamond text-xs tracking-[0.18em] uppercase font-medium cursor-not-allowed"
                      >
                        Out of Stock Item in Bag
                      </button>
                      <p className="text-xs text-rose-600 text-center font-garamond">
                        Please remove out-of-stock items before checking out.
                      </p>
                    </div>
                  ) : (
                    <Link 
                      href="/checkout"
                      className="w-full group border border-[#79A7D3] bg-[#79A7D3] hover:bg-[#6894BE] text-white py-4 px-6 flex items-center justify-center gap-2 transition-all duration-200 font-garamond text-xs sm:text-[13px] tracking-[0.18em] uppercase font-medium shadow-xs"
                    >
                      <span>Proceed to Checkout</span>
                      <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                    </Link>
                  )}

                  <Link
                    href="/collections"
                    className="w-full border border-[#79A7D3] bg-white hover:bg-[#F4F8FB] text-[#79A7D3] py-3.5 px-6 flex items-center justify-center transition-all duration-200 font-garamond text-xs sm:text-[13px] tracking-[0.18em] uppercase font-medium"
                  >
                    Continue Browsing
                  </Link>
                </div>
                
                <p className="mt-5 text-center text-xs text-gray-400 italic font-garamond">
                  Orders are personally coordinated and verified via WhatsApp.
                </p>
              </div>
            </div>
            
          </div>
        )}
      </div>
      
      <Footer />
    </main>
  );
}
