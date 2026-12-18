import React, { useCallback, useEffect, useState } from 'react';
import {
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { IMAGES } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import {
  Audience,
  CollectionSlug,
  FragranceFamily,
  NewsletterEntry,
  Order,
  OrderStatus,
  Product,
} from '../types/elixir';
import { formatPKR } from '../utils/currency';
import { SmartImage } from '../components/SmartImage';

function createBlankProduct(): Product {
  const id = `elx-${Date.now().toString(36)}`;
  return {
    id,
    slug: `creation-${Date.now().toString(36)}`,
    name: '',
    subtitle: 'Extrait de Parfum · Bespoke Edition',
    audience: 'Unisex',
    family: 'Oud',
    collection: 'signature',
    originalPrice: 22000,
    discountedPrice: 19500,
    sizes: ['30ml', '50ml', '100ml'],
    images: [IMAGES.royalOud],
    notes: {
      top: {
        ingredients: ['Calabrian Bergamot', 'Pink Pepper'],
        description: 'Bright citrus-spiced opening.',
        botanicalOrigin: 'Calabria',
        accentHex: '#C6A46C',
      },
      heart: {
        ingredients: ['Damask Rose', 'Aged Oud'],
        description: 'Rich resinous floral heart.',
        botanicalOrigin: 'Grasse & Assam',
        accentHex: '#7A4B2A',
      },
      base: {
        ingredients: ['Sandalwood', 'Golden Amber'],
        description: 'Warm long-lasting drydown.',
        botanicalOrigin: 'Mysore',
        accentHex: '#123B32',
      },
    },
    description: '',
    craftStory: 'Aged in darkened vessels for seamless olfactive depth.',
    rating: 4.9,
    reviewCount: 1,
    stock: 15,
    isBestSeller: false,
    isNewArrival: true,
    concentration: '24% Extrait de Parfum',
    longevityHours: '10–12 Hours',
    sillage: 'Strong',
    scentProfiles: ['Woody', 'Spicy'],
    occasion: 'Versatile',
    intensity: 'Balanced',
    bottle3D: {
      liquidColor: '#9D6234',
      glassTint: '#FFF6E8',
      capStyle: 'cylinder',
      capMetal: 'champagne',
      silhouette: 'architectural',
      labelTone: 'obsidian',
    },
    createdAt: new Date().toISOString().slice(0, 10),
  };
}

interface AdminStatusResponse {
  envConfigured: boolean;
  needsSetup: boolean;
}

export function AdminPage() {
  const { setProductsFromServer, showToast } = useStore();

  // Session token stays strictly in JS memory — never stored in localStorage/sessionStorage
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AdminStatusResponse | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [passInput, setPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  // Server-backed admin datasets (loaded only after verified authentication)
  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [adminSubscribers, setAdminSubscribers] = useState<NewsletterEntry[]>([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<'catalog' | 'orders' | 'subscribers'>('catalog');
  const [editing, setEditing] = useState<Product | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [formError, setFormError] = useState('');

  const loadStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError(null);
    try {
      const res = await fetch('/api/admin/status');
      if (!res.ok) {
        throw new Error('Unable to verify admin status with the server.');
      }
      const data = (await res.json()) as AdminStatusResponse;
      setAuthStatus(data);
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'Unable to reach the authentication server.'
      );
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleUnauthorized = useCallback(() => {
    setAdminToken(null);
    setAdminOrders([]);
    setAdminSubscribers([]);
    setEditing(null);
    setIsNew(false);
    setAuthError('Your admin session has expired or been signed out. Please enter your password.');
    void loadStatus();
  }, [loadStatus]);

  const fetchAdminOverview = useCallback(
    async (token: string): Promise<boolean> => {
      setDashboardLoading(true);
      try {
        const res = await fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          handleUnauthorized();
          return false;
        }
        if (!res.ok) {
          throw new Error('Failed to load admin console data.');
        }
        const data = (await res.json()) as {
          products: Product[];
          orders: Order[];
          newsletterList: NewsletterEntry[];
        };
        setAdminProducts(data.products);
        setProductsFromServer(data.products);
        setAdminOrders(data.orders);
        setAdminSubscribers(data.newsletterList);
        return true;
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to load authenticated console data.'
        );
        return false;
      } finally {
        setDashboardLoading(false);
      }
    },
    [handleUnauthorized, setProductsFromServer]
  );

  const handleFirstRunSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (passInput.length < 8) {
      setAuthError('Please choose an admin password of at least 8 characters.');
      return;
    }
    if (passInput !== confirmPassInput) {
      setAuthError('Passwords do not match.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: passInput,
          confirmPassword: confirmPassInput,
        }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not configure admin password.');
        await loadStatus();
        return;
      }

      const loaded = await fetchAdminOverview(data.token);
      if (loaded) {
        setAdminToken(data.token);
        setAuthStatus((prev) => (prev ? { ...prev, needsSetup: false } : { envConfigured: false, needsSetup: false }));
        setPassInput('');
        setConfirmPassInput('');
        showToast('Admin password configured and console unlocked');
      }
    } catch {
      setAuthError('Network error while saving admin password.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!passInput) {
      setAuthError('Please enter your admin password.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passInput }),
      });
      const data = (await res.json()) as {
        token?: string;
        error?: string;
        needsSetup?: boolean;
      };

      if (data.needsSetup) {
        await loadStatus();
        setAuthError(data.error || 'Complete initial admin setup first.');
        return;
      }

      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Incorrect admin password.');
        return;
      }

      const loaded = await fetchAdminOverview(data.token);
      if (loaded) {
        setAdminToken(data.token);
        setPassInput('');
        setAuthError('');
      }
    } catch {
      setAuthError('Unable to reach authentication server.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    const token = adminToken;
    setAdminToken(null);
    setAdminOrders([]);
    setAdminSubscribers([]);
    setEditing(null);
    setIsNew(false);
    setPassInput('');
    setConfirmPassInput('');
    setAuthError('');

    if (token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Token already cleared from memory
      }
    }
    showToast('Signed out of Atelier Admin');
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setFormError('Please select a PNG, JPEG, or WebP image file.');
      return;
    }
    if (file.size > 2_500_000) {
      setFormError('Uploaded image must be smaller than 2.5 MB.');
      return;
    }
    setFormError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditing({ ...editing, images: [reader.result, ...editing.images.slice(1)] });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !adminToken || actionBusy) return;
    if (!editing.name.trim()) {
      setFormError('Please enter a fragrance name.');
      return;
    }

    setFormError('');
    setActionBusy(true);
    try {
      const slug = editing.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const payload: Product = {
        ...editing,
        slug: slug || editing.slug,
        discountedPrice: Math.min(editing.discountedPrice, editing.originalPrice),
      };

      const url = isNew
        ? '/api/admin/products'
        : `/api/admin/products/${encodeURIComponent(editing.id)}`;
      const method = isNew ? 'POST' : 'PUT';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = (await res.json()) as { products?: Product[]; error?: string };
      if (!res.ok || !Array.isArray(data.products)) {
        setFormError(data.error || 'Could not save fragrance.');
        return;
      }

      setAdminProducts(data.products);
      setProductsFromServer(data.products);
      showToast(isNew ? `Added ${payload.name} to catalog` : `Updated ${payload.name}`);
      setEditing(null);
      setIsNew(false);
    } catch {
      setFormError('Network error while saving fragrance.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!adminToken || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      const data = (await res.json()) as { products?: Product[]; error?: string };
      if (!res.ok || !Array.isArray(data.products)) {
        showToast(data.error || 'Could not remove fragrance.');
        return;
      }
      setAdminProducts(data.products);
      setProductsFromServer(data.products);
      showToast('Fragrance removed from catalog');
    } catch {
      showToast('Network error while deleting fragrance.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    if (!adminToken || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      const data = (await res.json()) as { orders?: Order[]; error?: string };
      if (!res.ok || !Array.isArray(data.orders)) {
        showToast(data.error || 'Could not update order status.');
        return;
      }
      setAdminOrders(data.orders);
      showToast(`Order ${orderId} marked as ${status}`);
    } catch {
      showToast('Network error while updating order status.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleResetCatalog = async () => {
    if (!adminToken || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await fetch('/api/admin/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      const data = (await res.json()) as {
        products?: Product[];
        orders?: Order[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.products) || !Array.isArray(data.orders)) {
        showToast(data.error || 'Could not restore defaults.');
        return;
      }
      setAdminProducts(data.products);
      setProductsFromServer(data.products);
      setAdminOrders(data.orders);
      showToast('Catalog and sample orders restored to defaults');
    } catch {
      showToast('Network error while restoring defaults.');
    } finally {
      setActionBusy(false);
    }
  };

  // Loading initial server auth status
  if (statusLoading) {
    return (
      <div className="mx-auto max-w-md px-4 pt-32 pb-24">
        <div className="border border-[#171916]/15 bg-[#FAF7F2] p-8 text-center">
          <Lock className="mx-auto h-5 w-5 text-[#123B32]" />
          <p className="mt-3 text-xs tracking-[0.18em] text-[#171916]/70 uppercase">
            Verifying Atelier Security...
          </p>
        </div>
      </div>
    );
  }

  // Server connection error
  if (statusError || !authStatus) {
    return (
      <div className="mx-auto max-w-md px-4 pt-32 pb-24">
        <div className="border border-[#171916]/15 bg-[#FAF7F2] p-8">
          <div className="flex items-center gap-2 text-[#123B32]">
            <Lock className="h-5 w-5" />
            <span className="text-xs font-semibold tracking-[0.18em] uppercase">
              Restricted Access
            </span>
          </div>
          <h1 className="mt-3 font-serif-display text-3xl font-semibold text-[#171916]">
            Atelier Console
          </h1>
          <p className="mt-3 text-xs leading-relaxed text-red-700">
            {statusError || 'Authentication service is currently unavailable.'}
          </p>
          <button
            type="button"
            onClick={() => void loadStatus()}
            className="mt-6 w-full bg-[#123B32] py-3 text-xs font-semibold tracking-[0.16em] text-[#F7F3EB] uppercase hover:bg-[#0C2923]"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  // Gate 1: First-run password creation (only if ADMIN_PASSWORD env var is unset and no password has been claimed yet)
  if (!adminToken && authStatus.needsSetup) {
    return (
      <div className="mx-auto max-w-md px-4 pt-32 pb-24">
        <div className="border border-[#171916]/15 bg-[#FAF7F2] p-8">
          <div className="flex items-center gap-2 text-[#123B32]">
            <KeyRound className="h-5 w-5" />
            <span className="text-xs font-semibold tracking-[0.18em] uppercase">
              Initial Admin Setup
            </span>
          </div>
          <h1 className="mt-3 font-serif-display text-3xl font-semibold text-[#171916]">
            Claim Atelier Console
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#171916]/75">
            Set the administrator password to protect ÉLIXIR catalog management, orders, and
            subscriber records. Once claimed, the console opens only when this password is entered.
          </p>

          <form onSubmit={handleFirstRunSetup} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs tracking-wider text-[#171916]/70 uppercase">
                New Admin Password (min. 8 characters)
              </label>
              <div className="relative mt-1.5">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full border border-[#171916]/20 bg-[#F7F3EB] px-3.5 py-2.5 pr-10 text-sm focus:border-[#123B32] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-[#171916]/55 hover:text-[#171916]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs tracking-wider text-[#171916]/70 uppercase">
                Confirm Admin Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                value={confirmPassInput}
                onChange={(e) => setConfirmPassInput(e.target.value)}
                placeholder="Re-enter password"
                className="mt-1.5 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3.5 py-2.5 text-sm focus:border-[#123B32] focus:outline-none"
              />
            </div>

            {authError && <p className="text-xs text-red-700">{authError}</p>}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full bg-[#123B32] py-3 text-xs font-semibold tracking-[0.16em] text-[#F7F3EB] uppercase hover:bg-[#0C2923] disabled:opacity-60"
            >
              {authSubmitting ? 'Securing Console...' : 'Set Password & Open Console'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Gate 2: Password Login Gate (default state whenever unauthenticated)
  if (!adminToken) {
    return (
      <div className="mx-auto max-w-md px-4 pt-32 pb-24">
        <div className="border border-[#171916]/15 bg-[#FAF7F2] p-8">
          <div className="flex items-center gap-2 text-[#123B32]">
            <Lock className="h-5 w-5" />
            <span className="text-xs font-semibold tracking-[0.18em] uppercase">
              Protected Access
            </span>
          </div>
          <h1 className="mt-3 font-serif-display text-3xl font-semibold text-[#171916]">
            Atelier Console
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#171916]/75">
            Enter your administrator password to unlock inventory, order fulfillment, and client
            dispatch records.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs tracking-wider text-[#171916]/70 uppercase">
                Administrator Password
              </label>
              <div className="relative mt-1.5">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full border border-[#171916]/20 bg-[#F7F3EB] px-3.5 py-2.5 pr-10 text-sm focus:border-[#123B32] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-[#171916]/55 hover:text-[#171916]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {authError && <p className="mt-1.5 text-xs text-red-700">{authError}</p>}
            </div>

            <button
              type="submit"
              disabled={authSubmitting || dashboardLoading}
              className="w-full bg-[#123B32] py-3 text-xs font-semibold tracking-[0.16em] text-[#F7F3EB] uppercase hover:bg-[#0C2923] disabled:opacity-60"
            >
              {authSubmitting || dashboardLoading ? 'Verifying...' : 'Unlock Admin Panel'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Authenticated Dashboard (rendered strictly after server authentication + data load)
  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 pb-24 sm:px-6 lg:px-8">
      <div className="border-b border-[#171916]/12 pb-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-xs tracking-[0.22em] text-[#123B32] uppercase">
              <ShieldCheck className="h-4 w-4" />
              <span>Authenticated Maison Management</span>
            </div>
            <h1 className="mt-1 font-serif-display text-4xl font-semibold text-[#171916]">
              Atelier Admin Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={actionBusy}
              onClick={() => void handleResetCatalog()}
              className="flex items-center gap-1.5 border border-[#171916]/20 px-4 py-2 text-xs font-medium hover:bg-[#E8DFD1] disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Defaults
            </button>
            <button
              type="button"
              disabled={actionBusy}
              onClick={() => {
                setIsNew(true);
                setFormError('');
                setEditing(createBlankProduct());
              }}
              className="flex items-center gap-1.5 bg-[#123B32] px-4 py-2 text-xs font-semibold tracking-wider text-[#F7F3EB] uppercase hover:bg-[#0C2923] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Fragrance
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex items-center gap-1.5 border border-[#171916]/20 px-4 py-2 text-xs font-medium text-[#171916] hover:border-red-700 hover:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`border px-4 py-2 text-xs font-medium ${
              activeTab === 'catalog'
                ? 'border-[#123B32] bg-[#123B32] text-[#F7F3EB]'
                : 'border-[#171916]/15 bg-[#FAF7F2]'
            }`}
          >
            Catalog & Inventory ({adminProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`border px-4 py-2 text-xs font-medium ${
              activeTab === 'orders'
                ? 'border-[#123B32] bg-[#123B32] text-[#F7F3EB]'
                : 'border-[#171916]/15 bg-[#FAF7F2]'
            }`}
          >
            Orders ({adminOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('subscribers')}
            className={`border px-4 py-2 text-xs font-medium ${
              activeTab === 'subscribers'
                ? 'border-[#123B32] bg-[#123B32] text-[#F7F3EB]'
                : 'border-[#171916]/15 bg-[#FAF7F2]'
            }`}
          >
            Newsletter Subscribers ({adminSubscribers.length})
          </button>
        </div>
      </div>

      {/* Product Editor Form Panel */}
      {editing && (
        <form
          onSubmit={handleSaveProduct}
          className="mt-8 border border-[#123B32]/30 bg-[#FAF7F2] p-6 sm:p-8"
        >
          <div className="flex items-center justify-between border-b border-[#171916]/10 pb-4">
            <h2 className="font-serif-display text-2xl font-semibold">
              {isNew ? 'Create New Fragrance' : `Edit ${editing.name}`}
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setIsNew(false);
                setFormError('');
              }}
              className="text-xs underline"
            >
              Cancel
            </button>
          </div>

          {formError && (
            <p className="mt-4 border border-red-300 bg-red-50 px-3.5 py-2 text-xs text-red-800">
              {formError}
            </p>
          )}

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs text-[#171916]/70 uppercase">Name *</label>
              <input
                required
                type="text"
                maxLength={120}
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="mt-1 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-[#171916]/70 uppercase">Subtitle</label>
              <input
                type="text"
                maxLength={160}
                value={editing.subtitle}
                onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                className="mt-1 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-[#171916]/70 uppercase">Audience</label>
              <select
                value={editing.audience}
                onChange={(e) =>
                  setEditing({ ...editing, audience: e.target.value as Audience })
                }
                className="mt-1 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3 py-2 text-sm"
              >
                <option value="Unisex">Unisex</option>
                <option value="Women">Women</option>
                <option value="Men">Men</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#171916]/70 uppercase">Family</label>
              <select
                value={editing.family}
                onChange={(e) =>
                  setEditing({ ...editing, family: e.target.value as FragranceFamily })
                }
                className="mt-1 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3 py-2 text-sm"
              >
                <option value="Oud">Oud</option>
                <option value="Floral">Floral</option>
                <option value="Woody">Woody</option>
                <option value="Fresh">Fresh</option>
                <option value="Amber">Amber</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#171916]/70 uppercase">Collection</label>
              <select
                value={editing.collection}
                onChange={(e) =>
                  setEditing({ ...editing, collection: e.target.value as CollectionSlug })
                }
                className="mt-1 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3 py-2 text-sm"
              >
                <option value="signature">Signature</option>
                <option value="oud">Oud</option>
                <option value="floral">Floral</option>
                <option value="woody">Woody</option>
                <option value="fresh">Fresh</option>
                <option value="exclusive">Exclusive</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#171916]/70 uppercase">Stock (Units)</label>
              <input
                type="number"
                min={0}
                max={100000}
                value={editing.stock}
                onChange={(e) =>
                  setEditing({ ...editing, stock: Math.max(0, Number(e.target.value)) })
                }
                className="mt-1 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3 py-2 text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs text-[#171916]/70 uppercase">
                Original Price (50ml PKR)
              </label>
              <input
                type="number"
                min={100}
                step={100}
                value={editing.originalPrice}
                onChange={(e) =>
                  setEditing({ ...editing, originalPrice: Number(e.target.value) })
                }
                className="mt-1 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3 py-2 text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs text-[#171916]/70 uppercase">
                Discounted Price (50ml PKR)
              </label>
              <input
                type="number"
                min={100}
                step={100}
                value={editing.discountedPrice}
                onChange={(e) =>
                  setEditing({ ...editing, discountedPrice: Number(e.target.value) })
                }
                className="mt-1 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3 py-2 text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs text-[#171916]/70 uppercase">
                Upload Product Image
              </label>
              <label className="mt-1 flex cursor-pointer items-center gap-2 border border-dashed border-[#171916]/30 bg-[#F7F3EB] px-3 py-2 text-xs hover:border-[#123B32]">
                <Upload className="h-3.5 w-3.5" />
                <span>Choose PNG / JPG / WebP</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs text-[#171916]/70 uppercase">Description</label>
              <textarea
                rows={3}
                maxLength={1500}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="mt-1 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-[#171916]/70 uppercase">
                Top Notes (comma-separated)
              </label>
              <input
                type="text"
                value={editing.notes.top.ingredients.join(', ')}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    notes: {
                      ...editing.notes,
                      top: {
                        ...editing.notes.top,
                        ingredients: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    },
                  })
                }
                className="mt-1 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-[#171916]/70 uppercase">
                Heart Notes (comma-separated)
              </label>
              <input
                type="text"
                value={editing.notes.heart.ingredients.join(', ')}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    notes: {
                      ...editing.notes,
                      heart: {
                        ...editing.notes.heart,
                        ingredients: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    },
                  })
                }
                className="mt-1 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-[#171916]/70 uppercase">
                Base Notes (comma-separated)
              </label>
              <input
                type="text"
                value={editing.notes.base.ingredients.join(', ')}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    notes: {
                      ...editing.notes,
                      base: {
                        ...editing.notes.base,
                        ingredients: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    },
                  })
                }
                className="mt-1 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="submit"
              disabled={actionBusy}
              className="bg-[#123B32] px-6 py-2.5 text-xs font-semibold tracking-wider text-[#F7F3EB] uppercase hover:bg-[#0C2923] disabled:opacity-60"
            >
              {actionBusy
                ? 'Saving...'
                : isNew
                  ? 'Publish Fragrance'
                  : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      {/* TAB: CATALOG */}
      {activeTab === 'catalog' && (
        <div className="mt-8 overflow-x-auto border border-[#171916]/12 bg-[#FAF7F2]">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-[#171916]/10 bg-[#E8DFD1]/60 text-[11px] tracking-[0.14em] text-[#171916]/70 uppercase">
              <tr>
                <th className="px-5 py-3.5">Fragrance</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Original (50ml)</th>
                <th className="px-5 py-3.5">Sale Price</th>
                <th className="px-5 py-3.5">Stock</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171916]/10">
              {adminProducts.map((p) => (
                <tr key={p.id} className="hover:bg-[#F7F3EB]/70">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 shrink-0 overflow-hidden bg-[#E8DFD1]">
                        <SmartImage
                          src={p.images[0]}
                          alt={p.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div>
                        <p className="font-serif-display text-lg font-semibold">{p.name}</p>
                        <p className="text-xs text-[#171916]/60">{p.collection}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    {p.audience} · {p.family}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#171916]/60 tabular-nums">
                    {formatPKR(p.originalPrice)}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-[#123B32] tabular-nums">
                    {formatPKR(p.discountedPrice)}
                  </td>
                  <td className="px-5 py-3.5 text-xs tabular-nums">
                    {p.stock === 0 ? 'Out of stock' : `${p.stock} units`}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => {
                          setIsNew(false);
                          setFormError('');
                          setEditing(p);
                        }}
                        aria-label={`Edit ${p.name}`}
                        className="flex h-8 w-8 items-center justify-center border border-[#171916]/15 hover:border-[#123B32]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void handleDeleteProduct(p.id)}
                        aria-label={`Delete ${p.name}`}
                        className="flex h-8 w-8 items-center justify-center border border-[#171916]/15 text-red-700 hover:border-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB: ORDERS */}
      {activeTab === 'orders' && (
        <div className="mt-8 space-y-4">
          {adminOrders.map((ord) => (
            <div key={ord.id} className="border border-[#171916]/12 bg-[#FAF7F2] p-6">
              <div className="flex flex-col justify-between gap-4 border-b border-[#171916]/10 pb-4 sm:flex-row sm:items-center">
                <div>
                  <span className="font-serif-display text-2xl font-semibold tabular-nums">
                    {ord.id}
                  </span>
                  <span className="ml-3 text-xs text-[#171916]/60">
                    {new Date(ord.createdAt).toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-[#123B32] tabular-nums">
                    {formatPKR(ord.total)}
                  </span>
                  <select
                    aria-label={`Status for order ${ord.id}`}
                    disabled={actionBusy}
                    value={ord.status}
                    onChange={(e) =>
                      void handleOrderStatusChange(ord.id, e.target.value as OrderStatus)
                    }
                    className="border border-[#171916]/20 bg-[#F7F3EB] px-3 py-1.5 text-xs font-medium"
                  >
                    {(
                      ['Pending', 'Preparing', 'Dispatched', 'Delivered', 'Cancelled'] as OrderStatus[]
                    ).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-[#171916]/60 uppercase">Customer</p>
                  <p className="mt-1 font-medium text-[#171916]">{ord.customer.name}</p>
                  <p className="text-[#171916]/75">
                    {ord.customer.phone} · {ord.customer.email}
                  </p>
                  <p className="text-[#171916]/75">
                    {ord.customer.address}, {ord.customer.city} ({ord.customer.postalCode})
                  </p>
                </div>

                <div>
                  <p className="font-semibold text-[#171916]/60 uppercase">Items & Payment</p>
                  <ul className="mt-1 space-y-1">
                    {ord.items.map((it) => (
                      <li key={`${it.productId}-${it.size}`}>
                        {it.productName} ({it.size}) × {it.quantity} — {formatPKR(it.lineTotal)}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[#123B32]">{ord.paymentMethod}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: SUBSCRIBERS */}
      {activeTab === 'subscribers' && (
        <div className="mt-8 border border-[#171916]/12 bg-[#FAF7F2] p-6">
          <h2 className="font-serif-display text-2xl font-semibold">
            Private Dispatch Subscribers
          </h2>
          {adminSubscribers.length === 0 ? (
            <p className="mt-4 text-sm text-[#171916]/65">
              No newsletter subscribers recorded yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[#171916]/10 text-sm">
              {adminSubscribers.map((entry) => (
                <li key={entry.email} className="flex items-center justify-between py-3">
                  <span>{entry.email}</span>
                  <span className="text-xs text-[#171916]/55">
                    {new Date(entry.subscribedAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
