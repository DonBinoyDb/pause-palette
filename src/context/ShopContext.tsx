"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

export interface CuratedDetails {
  isCurated: boolean;
  mode: "illustration" | "embroidery" | "solid" | string;
  modeTitle: string;
  audience: "Men" | "Women" | string;
  technique?: "Printed" | "Embroidered" | string;
  pieceName?: string;
  silhouetteName: string;
  silhouetteId?: string;
  size: string;
  colorId?: string;
  colorName?: string;
  colorHex?: string;
  colorImage?: string | null;
  colorAdjustment?: number;
  theme?: string;
}

export interface CartItem {
  id: string; // Unique ID for the cart item (product ID + size + silhouette + color)
  productId: string;
  productCode?: string;
  name: string;
  price: number;
  image: string;
  size: string;
  silhouette: string;
  color?: string;
  quantity: number;
  isOutOfStock?: boolean;
  curatedDetails?: CuratedDetails;
}

export interface SavedItem {
  productId: string;
  productCode?: string;
  slug?: string;
  name: string;
  price: number;
  image: string;
  isOutOfStock?: boolean;
}

interface ShopContextType {
  cart: CartItem[];
  saved: SavedItem[];
  addToCart: (item: Omit<CartItem, 'id' | 'quantity'>) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  toggleSaved: (item: SavedItem) => void;
  isSaved: (productId: string) => boolean;
  clearCart: () => void;
  clearData: () => void;
  cartTotal: number;
}

const ShopContext = createContext<ShopContextType | undefined>(undefined);

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [saved, setSaved] = useState<SavedItem[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  
  const { data: session, status } = useSession();
  const router = useRouter();

  // Load from local storage initially
  useEffect(() => {
    const savedCart = localStorage.getItem('pause_palette_cart');
    const savedWishlist = localStorage.getItem('pause_palette_saved');
    
    if (savedCart) setCart(JSON.parse(savedCart));
    if (savedWishlist) setSaved(JSON.parse(savedWishlist));
    
    setIsInitialized(true);
  }, []);

  // Sync with DB if logged in
  useEffect(() => {
    if (status === 'authenticated' && isInitialized) {
      const syncWithDb = async () => {
        try {
          // Execute any pending actions (like adding to cart post-login)
          const pendingActionStr = localStorage.getItem('pending_action');
          if (pendingActionStr) {
            const pendingAction = JSON.parse(pendingActionStr);
            if (pendingAction.type === 'add_to_cart') {
              await fetch('/api/cart', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  productId: pendingAction.item.productId,
                  size: pendingAction.item.size,
                  silhouette: pendingAction.item.silhouette,
                  color: pendingAction.item.color,
                  quantity: 1
                })
              });
              localStorage.removeItem('pending_action');
              router.push('/cart');
            } else if (pendingAction.type === 'add_to_wishlist') {
              await fetch('/api/wishlist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ productId: pendingAction.item.productId })
              });
              localStorage.removeItem('pending_action');
              router.push('/saved');
            }
          }

          // 1. If we have local items, push them to DB first (Merge)
          if (cart.length > 0) {
            await fetch('/api/cart', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ items: cart })
            });
          }
          if (saved.length > 0) {
            await fetch('/api/wishlist', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ items: saved })
            });
          }

          // 2. Fetch the combined true state from DB
          const cartRes = await fetch('/api/cart');
          if (cartRes.ok) {
            const dbCart: CartItem[] = await cartRes.json();
            setCart(prevCart => {
              const localCurated = prevCart.filter(item => 
                item.curatedDetails || 
                item.productId.startsWith('curated-') || 
                item.name.toLowerCase().includes('curated')
              );
              const combined = [...dbCart];
              localCurated.forEach(cItem => {
                if (!combined.some(i => i.id === cItem.id)) {
                  combined.push(cItem);
                }
              });
              localStorage.setItem('pause_palette_cart', JSON.stringify(combined));
              return combined;
            });
          }

          const savedRes = await fetch('/api/wishlist');
          if (savedRes.ok) {
            const dbSaved = await savedRes.json();
            setSaved(dbSaved);
            localStorage.setItem('pause_palette_saved', JSON.stringify(dbSaved));
          }
        } catch (error) {
          console.error("Failed to sync with DB", error);
        }
      };
      
      syncWithDb();
    }
  }, [status, isInitialized]); // We run this once when auth status becomes known

  // Save to local storage on changes (always keeping local up to date)
  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem('pause_palette_cart', JSON.stringify(cart));
    }
  }, [cart, isInitialized]);

  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem('pause_palette_saved', JSON.stringify(saved));
    }
  }, [saved, isInitialized]);

  const addToCart = async (newItem: Omit<CartItem, 'id' | 'quantity'>) => {
    if (status === 'unauthenticated') {
      localStorage.setItem('pending_action', JSON.stringify({
        type: 'add_to_cart',
        item: newItem
      }));
      router.push('/login');
      return;
    }

    const colorKey = newItem.color ? `-${newItem.color}` : "";
    const cartItemId = `${newItem.productId}-${newItem.size}-${newItem.silhouette}${colorKey}`;
    
    let newQuantity = 1;
    
    setCart(prevCart => {
      const existingItemIndex = prevCart.findIndex(item => item.id === cartItemId);
      if (existingItemIndex >= 0) {
        const newCart = [...prevCart];
        newQuantity = newCart[existingItemIndex].quantity + 1;
        newCart[existingItemIndex] = { ...newCart[existingItemIndex], ...newItem, quantity: newQuantity };
        return newCart;
      } else {
        return [...prevCart, { ...newItem, id: cartItemId, quantity: 1 }];
      }
    });

    if (status === 'authenticated') {
      try {
        await fetch('/api/cart', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productId: newItem.productId,
            size: newItem.size,
            silhouette: newItem.silhouette,
            color: newItem.color,
            quantity: newQuantity
          })
        });
      } catch (error) {
        console.error("Failed to update cart in DB", error);
      }
    }
  };

  const removeFromCart = async (id: string) => {
    const itemToRemove = cart.find(item => item.id === id);
    setCart(prevCart => prevCart.filter(item => item.id !== id));

    if (status === 'authenticated' && itemToRemove) {
      try {
        const colorParam = itemToRemove.color ? `&color=${encodeURIComponent(itemToRemove.color)}` : "";
        await fetch(`/api/cart?productId=${itemToRemove.productId}&size=${itemToRemove.size}&silhouette=${encodeURIComponent(itemToRemove.silhouette)}${colorParam}`, {
          method: 'DELETE'
        });
      } catch (error) {
        console.error("Failed to delete cart item in DB", error);
      }
    }
  };

  const updateQuantity = async (id: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(id);
      return;
    }
    
    setCart(prevCart => 
      prevCart.map(item => item.id === id ? { ...item, quantity } : item)
    );

    if (status === 'authenticated') {
      const itemToUpdate = cart.find(item => item.id === id);
      if (itemToUpdate) {
        try {
          await fetch('/api/cart', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              productId: itemToUpdate.productId,
              size: itemToUpdate.size,
              silhouette: itemToUpdate.silhouette,
              color: itemToUpdate.color,
              quantity: quantity
            })
          });
        } catch (error) {
          console.error("Failed to update cart quantity in DB", error);
        }
      }
    }
  };

  const toggleSaved = async (item: SavedItem) => {
    if (status === 'unauthenticated') {
      localStorage.setItem('pending_action', JSON.stringify({
        type: 'add_to_wishlist',
        item: item
      }));
      router.push('/login');
      return;
    }

    setSaved(prevSaved => {
      const exists = prevSaved.some(i => i.productId === item.productId);
      if (exists) {
        return prevSaved.filter(i => i.productId !== item.productId);
      } else {
        return [...prevSaved, item];
      }
    });

    if (status === 'authenticated') {
      try {
        await fetch('/api/wishlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId: item.productId })
        });
      } catch (error) {
        console.error("Failed to toggle wishlist item in DB", error);
      }
    }
  };

  const isSaved = (productId: string) => {
    return saved.some(item => item.productId === productId);
  };

  const clearCart = async () => {
    setCart([]);
    localStorage.removeItem('pause_palette_cart');
    if (status === 'authenticated') {
      try {
        await fetch('/api/cart?clearAll=true', { method: 'DELETE' });
      } catch (err) {
        console.error("Failed to clear DB cart", err);
      }
    }
  };

  const clearData = () => {
    setCart([]);
    setSaved([]);
    localStorage.removeItem('pause_palette_cart');
    localStorage.removeItem('pause_palette_saved');
  };

  const cartTotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);

  return (
    <ShopContext.Provider value={{ 
      cart, 
      saved, 
      addToCart, 
      removeFromCart, 
      updateQuantity, 
      toggleSaved, 
      isSaved,
      clearCart,
      clearData,
      cartTotal
    }}>
      {children}
    </ShopContext.Provider>
  );
}

export function useShop() {
  const context = useContext(ShopContext);
  if (context === undefined) {
    throw new Error('useShop must be used within a ShopProvider');
  }
  return context;
}
