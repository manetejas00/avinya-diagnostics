import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'avinya_cart_v1';
const CartContext = createContext(null);

function readStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && (item.type === 'test' || item.type === 'package') && Number(item.id) > 0)
      .map(normalizeItem);
  } catch {
    return [];
  }
}

export function normalizeItem(item) {
  const type = item.type === 'package' ? 'package' : 'test';
  const standard = item.standard_amount;
  return {
    type,
    id: Number(item.id),
    name: item.name || '',
    code: item.code || null,
    sample_type: item.sample_type || null,
    category_name: item.category_name || null,
    report_turnaround_hours: Number(item.report_turnaround_hours || 24),
    home_collection_available: Number(item.home_collection_available ?? 1),
    price: Number(item.price ?? item.selling_amount ?? 0),
    standard_amount: standard != null && standard !== '' ? Number(standard) : null,
    discount_amount: item.discount_amount != null ? Number(item.discount_amount) : null,
    discount_percent: item.discount_percent != null ? Number(item.discount_percent) : null,
    discount_available: Boolean(item.discount_available),
  };
}

function sameItem(a, b) {
  return a.type === b.type && Number(a.id) === Number(b.id);
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStored);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable — cart stays in memory for this session */
    }
  }, [items]);

  const addItem = (item) => {
    const next = normalizeItem(item);
    setItems((prev) => {
      const exists = prev.some((entry) => sameItem(entry, next));
      if (exists) {
        return prev.map((entry) => (sameItem(entry, next) ? { ...entry, ...next } : entry));
      }
      return [...prev, next];
    });
  };

  const removeItem = (type, id) => {
    setItems((prev) => prev.filter((entry) => !(entry.type === type && Number(entry.id) === Number(id))));
  };

  const clearCart = () => setItems([]);

  const replaceItems = (list) => {
    setItems((list || []).map(normalizeItem));
  };

  const hasItem = (type, id) => items.some((entry) => entry.type === type && Number(entry.id) === Number(id));

  const value = useMemo(() => {
    const testIds = items.filter((i) => i.type === 'test').map((i) => i.id);
    const packageIds = items.filter((i) => i.type === 'package').map((i) => i.id);
    const subtotal = items.reduce((sum, item) => sum + Number(item.price || 0), 0);
    const standardTotal = items.reduce((sum, item) => {
      const std = item.standard_amount != null ? Number(item.standard_amount) : Number(item.price || 0);
      return sum + Math.max(std, Number(item.price || 0));
    }, 0);
    return {
      items,
      count: items.length,
      subtotal: Math.round(subtotal * 100) / 100,
      standardTotal: Math.round(standardTotal * 100) / 100,
      testIds,
      packageIds,
      addItem,
      removeItem,
      clearCart,
      replaceItems,
      hasItem,
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
