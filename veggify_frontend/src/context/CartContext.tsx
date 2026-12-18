import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { effectivePrice } from '@/lib/utils';
import type { CartItem, Product } from '@/types';

const CART_KEY = 'veggify_cart';

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  add: (product: Product, quantity?: number) => void;
  update: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

const load = (): CartItem[] => {
  try { return JSON.parse(localStorage.getItem(CART_KEY) ?? '[]'); } catch { return []; }
};

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(load);
  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const value = useMemo<CartContextValue>(() => ({
    items,
    count: items.reduce((n, i) => n + i.quantity, 0),
    subtotal: items.reduce((s, i) => s + i.price * i.quantity, 0),
    add: (p, quantity = 1) => {
      const inCart = items.find((i) => i.productId === p._id)?.quantity ?? 0;
      if (inCart + quantity > p.stock) { toast.error(`Only ${p.stock} ${p.unit} of ${p.name} available`); return; }
      setItems((prev) => inCart
        ? prev.map((i) => (i.productId === p._id ? { ...i, quantity: i.quantity + quantity, stock: p.stock } : i))
        : [...prev, {
            productId: p._id, name: p.name, image: p.images[0], price: effectivePrice(p), unit: p.unit, stock: p.stock,
            quantity, farmerId: p.farmer._id, farmName: p.farmer.farm.farmName,
          }]);
      toast.success(`${p.name} added to your basket`);
    },
    update: (productId, quantity) =>
      setItems((prev) => prev.map((i) => (i.productId === productId ? { ...i, quantity: Math.max(1, Math.min(quantity, i.stock)) } : i))),
    remove: (productId) => setItems((prev) => prev.filter((i) => i.productId !== productId)),
    clear: () => setItems([]),
  }), [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
