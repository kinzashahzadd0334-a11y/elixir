import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_PRODUCTS } from '../data/catalog';
import {
  Audience,
  BottleSize,
  CartItem,
  CollectionSlug,
  FragranceFamily,
  Order,
  OrderCustomer,
  PaymentMethod,
  Product,
} from '../types/elixir';
import { calculateShipping, getSizePrices } from '../utils/currency';

export interface ShopFilterState {
  audience: Audience | 'All';
  family: FragranceFamily | 'All';
  collection: CollectionSlug | 'All';
  badge: 'All' | 'Best Sellers' | 'New Arrivals';
  maxPrice: number;
  searchQuery: string;
  sortBy: 'featured' | 'price-asc' | 'price-desc' | 'newest' | 'best-selling';
}

export interface UserPreferences {
  preferredName: string;
  preferredCity: string;
  preferredAudience: Audience | 'All';
}

interface StoreContextValue {
  route: string;
  navigate: (path: string, filters?: Partial<ShopFilterState>) => void;
  products: Product[];
  setProductsFromServer: (nextProducts: Product[]) => void;
  refreshProducts: () => Promise<void>;
  cart: CartItem[];
  wishlist: string[];
  recentlyViewed: string[];
  orders: Order[];
  preferences: UserPreferences;
  setPreferences: React.Dispatch<React.SetStateAction<UserPreferences>>;
  shopFilters: ShopFilterState;
  setShopFilters: React.Dispatch<React.SetStateAction<ShopFilterState>>;
  resetShopFilters: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  // Cart operations
  addToCart: (productId: string, size?: BottleSize, quantity?: number, openDrawer?: boolean) => void;
  removeFromCart: (cartItemId: string) => void;
  updateCartQuantity: (cartItemId: string, quantity: number) => void;
  changeCartItemSize: (cartItemId: string, newSize: BottleSize) => void;
  clearCart: () => void;
  promoCode: string;
  applyPromoCode: (code: string) => { valid: boolean; message: string };
  clearPromoCode: () => void;
  cartSummary: {
    itemCount: number;
    originalSubtotal: number;
    subtotal: number;
    catalogSavings: number;
    promoDiscount: number;
    shipping: number;
    total: number;
  };
  // Wishlist
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;
  // Recently viewed
  recordProductView: (slug: string) => void;
  // Checkout & Newsletter (server-backed)
  placeOrder: (customer: OrderCustomer, paymentMethod: PaymentMethod) => Promise<Order>;
  subscribeNewsletter: (email: string) => Promise<{ ok: boolean; message: string }>;
}

const DEFAULT_FILTERS: ShopFilterState = {
  audience: 'All',
  family: 'All',
  collection: 'All',
  badge: 'All',
  maxPrice: 40000,
  searchQuery: '',
  sortBy: 'featured',
};

const KEYS = {
  cart: 'elixir_cart_v1',
  wishlist: 'elixir_wishlist_v1',
  recent: 'elixir_recent_v1',
  orders: 'elixir_client_orders_v1',
  preferences: 'elixir_preferences_v1',
  promo: 'elixir_promo_v1',
} as const;

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => {
    const path = window.location.pathname || '/';
    return path === '' ? '/' : path;
  });

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [cart, setCart] = useState<CartItem[]>(() => loadStorage<CartItem[]>(KEYS.cart, []));
  const [wishlist, setWishlist] = useState<string[]>(() =>
    loadStorage<string[]>(KEYS.wishlist, [])
  );
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() =>
    loadStorage<string[]>(KEYS.recent, [])
  );
  const [orders, setOrders] = useState<Order[]>(() => loadStorage<Order[]>(KEYS.orders, []));
  const [preferences, setPreferences] = useState<UserPreferences>(() =>
    loadStorage<UserPreferences>(KEYS.preferences, {
      preferredName: '',
      preferredCity: 'Lahore',
      preferredAudience: 'All',
    })
  );
  const [promoCode, setPromoCode] = useState<string>(() =>
    loadStorage<string>(KEYS.promo, '')
  );

  const [shopFilters, setShopFilters] = useState<ShopFilterState>(DEFAULT_FILTERS);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const setProductsFromServer = useCallback((nextProducts: Product[]) => {
    setProducts(nextProducts);
  }, []);

  const refreshProducts = useCallback(async () => {
    try {
      const res = await fetch('/api/products');
      if (!res.ok) return;
      const data = (await res.json()) as { products?: Product[] };
      if (Array.isArray(data.products)) {
        setProducts(data.products);
      }
    } catch {
      // Keep current catalog if offline
    }
  }, []);

  useEffect(() => {
    void refreshProducts();
  }, [refreshProducts]);

  // Sync shopper local preferences, bag, wishlist, and own order receipts
  useEffect(() => saveStorage(KEYS.cart, cart), [cart]);
  useEffect(() => saveStorage(KEYS.wishlist, wishlist), [wishlist]);
  useEffect(() => saveStorage(KEYS.recent, recentlyViewed), [recentlyViewed]);
  useEffect(() => saveStorage(KEYS.orders, orders), [orders]);
  useEffect(() => saveStorage(KEYS.preferences, preferences), [preferences]);
  useEffect(() => saveStorage(KEYS.promo, promoCode), [promoCode]);

  // Clean cart/wishlist items if products were deleted on server
  useEffect(() => {
    const validIds = new Set(products.map((p) => p.id));
    setCart((prev) => {
      const filtered = prev.filter((item) => validIds.has(item.productId));
      return filtered.length === prev.length ? prev : filtered;
    });
    setWishlist((prev) => {
      const filtered = prev.filter((id) => validIds.has(id));
      return filtered.length === prev.length ? prev : filtered;
    });
  }, [products]);

  // Browser back/forward
  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Dynamic SEO metadata per route
  useEffect(() => {
    let title = 'ÉLIXIR — Haute Parfumerie & Luxury Fragrances';
    let desc =
      'Discover ÉLIXIR luxury perfumes crafted with rare oud, Damask rose, and warm amber. Explore interactive 3D flacons and find your signature scent.';

    if (route === '/shop') {
      title = 'Shop Fragrances — ÉLIXIR Haute Parfumerie';
      desc = 'Filter our signature collection of oud, floral, woody, and fresh extraits de parfum.';
    } else if (route === '/collections') {
      title = 'Collections — ÉLIXIR Haute Parfumerie';
      desc = 'Explore The Signature, Oud, Floral, Woody, Fresh, and Exclusive Editions by ÉLIXIR.';
    } else if (route === '/finder') {
      title = 'Fragrance Finder — ÉLIXIR Haute Parfumerie';
      desc = 'Answer five curated scent questions to discover your tailored ÉLIXIR fragrance.';
    } else if (route === '/about') {
      title = 'Our Atelier & Story — ÉLIXIR Haute Parfumerie';
      desc = 'More than a fragrance, an identity. Learn about ÉLIXIR botanical sourcing and flacon craft.';
    } else if (route === '/wishlist') {
      title = 'Saved Wishlist — ÉLIXIR Haute Parfumerie';
    } else if (route === '/checkout') {
      title = 'Checkout — ÉLIXIR Haute Parfumerie';
    } else if (route === '/account') {
      title = 'Client Atelier Account — ÉLIXIR';
    } else if (route === '/admin') {
      title = 'Atelier Inventory & Orders — ÉLIXIR Admin';
    } else if (route.startsWith('/product/')) {
      const slug = route.replace('/product/', '');
      const found = products.find((p) => p.slug === slug);
      if (found) {
        title = `${found.name} — ${found.subtitle} | ÉLIXIR`;
        desc = found.description;
      }
    }

    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', desc);
  }, [route, products]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const navigate = useCallback(
    (path: string, filters?: Partial<ShopFilterState>) => {
      if (filters) {
        setShopFilters({ ...DEFAULT_FILTERS, ...filters });
      }
      if (path !== route) {
        try {
          window.history.pushState({}, '', path);
        } catch {
          // Ignore pushState restrictions if any
        }
        setRoute(path);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [route]
  );

  const resetShopFilters = useCallback(() => {
    setShopFilters(DEFAULT_FILTERS);
  }, []);

  const addToCart = useCallback(
    (productId: string, size: BottleSize = '50ml', quantity = 1, openDrawer = true) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      if (product.stock <= 0) {
        showToast(`${product.name} is currently out of stock.`);
        return;
      }

      const itemId = `${productId}__${size}`;
      setCart((prev) => {
        const existing = prev.find((i) => i.id === itemId);
        if (existing) {
          return prev.map((i) =>
            i.id === itemId
              ? { ...i, quantity: Math.min(product.stock, i.quantity + quantity) }
              : i
          );
        }
        return [
          ...prev,
          { id: itemId, productId, size, quantity: Math.min(product.stock, quantity) },
        ];
      });

      if (openDrawer) {
        setIsCartOpen(true);
      } else {
        showToast(`Added ${product.name} (${size}) to your bag`);
      }
    },
    [products, showToast]
  );

  const removeFromCart = useCallback((cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== cartItemId));
  }, []);

  const updateCartQuantity = useCallback(
    (cartItemId: string, quantity: number) => {
      if (quantity <= 0) {
        removeFromCart(cartItemId);
        return;
      }
      setCart((prev) =>
        prev.map((item) => {
          if (item.id !== cartItemId) return item;
          const product = products.find((p) => p.id === item.productId);
          const maxStock = product ? product.stock : 20;
          return { ...item, quantity: Math.min(maxStock, quantity) };
        })
      );
    },
    [products, removeFromCart]
  );

  const changeCartItemSize = useCallback((cartItemId: string, newSize: BottleSize) => {
    setCart((prev) => {
      const target = prev.find((i) => i.id === cartItemId);
      if (!target || target.size === newSize) return prev;
      const newId = `${target.productId}__${newSize}`;
      const existingSameSize = prev.find((i) => i.id === newId);
      if (existingSameSize) {
        return prev
          .filter((i) => i.id !== cartItemId)
          .map((i) =>
            i.id === newId ? { ...i, quantity: i.quantity + target.quantity } : i
          );
      }
      return prev.map((i) =>
        i.id === cartItemId ? { ...i, id: newId, size: newSize } : i
      );
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setPromoCode('');
  }, []);

  const applyPromoCode = useCallback((code: string) => {
    const normalized = code.trim().toUpperCase();
    if (normalized === 'ELIXIR10' || normalized === 'ATELIER10') {
      setPromoCode(normalized);
      return { valid: true, message: '10% Atelier courtesy privilege applied.' };
    }
    return { valid: false, message: 'Invalid code. Try ELIXIR10 for 10% courtesy privilege.' };
  }, []);

  const clearPromoCode = useCallback(() => setPromoCode(''), []);

  const cartSummary = useMemo(() => {
    let itemCount = 0;
    let originalSubtotal = 0;
    let subtotal = 0;

    for (const item of cart) {
      const product = products.find((p) => p.id === item.productId);
      if (!product) continue;
      const prices = getSizePrices(product, item.size);
      itemCount += item.quantity;
      originalSubtotal += prices.original * item.quantity;
      subtotal += prices.discounted * item.quantity;
    }

    const catalogSavings = Math.max(0, originalSubtotal - subtotal);
    const promoDiscount =
      promoCode === 'ELIXIR10' || promoCode === 'ATELIER10'
        ? Math.round(subtotal * 0.1)
        : 0;
    const subtotalAfterPromo = Math.max(0, subtotal - promoDiscount);
    const shipping = calculateShipping(subtotalAfterPromo);
    const total = subtotalAfterPromo + shipping;

    return {
      itemCount,
      originalSubtotal,
      subtotal,
      catalogSavings,
      promoDiscount,
      shipping,
      total,
    };
  }, [cart, products, promoCode]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      const prod = products.find((p) => p.id === productId);
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        if (exists) {
          if (prod) showToast(`Removed ${prod.name} from wishlist`);
          return prev.filter((id) => id !== productId);
        }
        if (prod) showToast(`Saved ${prod.name} to wishlist`);
        return [...prev, productId];
      });
    },
    [products, showToast]
  );

  const isInWishlist = useCallback(
    (productId: string) => wishlist.includes(productId),
    [wishlist]
  );

  const recordProductView = useCallback((slug: string) => {
    setRecentlyViewed((prev) => {
      const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, 6);
      return next;
    });
  }, []);

  const placeOrder = useCallback(
    async (customer: OrderCustomer, paymentMethod: PaymentMethod): Promise<Order> => {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer,
          paymentMethod,
          promoCode: promoCode || undefined,
          items: cart.map((item) => ({
            productId: item.productId,
            size: item.size,
            quantity: item.quantity,
          })),
        }),
      });

      const data = (await res.json()) as {
        order?: Order;
        products?: Product[];
        error?: string;
      };

      if (!res.ok || !data.order) {
        throw new Error(data.error || 'Unable to place order right now. Please try again.');
      }

      if (Array.isArray(data.products)) {
        setProducts(data.products);
      }

      setOrders((prev) => [data.order!, ...prev]);
      setPreferences((prev) => ({
        ...prev,
        preferredName: customer.name,
        preferredCity: customer.city,
      }));
      clearCart();
      return data.order;
    },
    [cart, promoCode, clearCart]
  );

  const subscribeNewsletter = useCallback(
    async (email: string): Promise<{ ok: boolean; message: string }> => {
      const cleaned = email.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(cleaned)) {
        return { ok: false, message: 'Please enter a valid email address.' };
      }

      try {
        const res = await fetch('/api/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleaned }),
        });
        const data = (await res.json()) as { ok?: boolean; message?: string };
        return {
          ok: Boolean(res.ok && data.ok),
          message:
            data.message ||
            (res.ok
              ? 'Welcome to ÉLIXIR. Your invitation request has been recorded.'
              : 'Unable to subscribe right now.'),
        };
      } catch {
        return { ok: false, message: 'Network error while subscribing. Please try again.' };
      }
    },
    []
  );

  const value: StoreContextValue = {
    route,
    navigate,
    products,
    setProductsFromServer,
    refreshProducts,
    cart,
    wishlist,
    recentlyViewed,
    orders,
    preferences,
    setPreferences,
    shopFilters,
    setShopFilters,
    resetShopFilters,
    isCartOpen,
    setIsCartOpen,
    isSearchOpen,
    setIsSearchOpen,
    quickViewProduct,
    setQuickViewProduct,
    toastMessage,
    showToast,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    changeCartItemSize,
    clearCart,
    promoCode,
    applyPromoCode,
    clearPromoCode,
    cartSummary,
    toggleWishlist,
    isInWishlist,
    recordProductView,
    placeOrder,
    subscribeNewsletter,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
