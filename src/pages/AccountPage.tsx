import React from 'react';
import { Package, Shield, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../utils/currency';
import { ProductCard } from '../components/ProductCard';

export function AccountPage() {
  const {
    orders,
    preferences,
    setPreferences,
    recentlyViewed,
    products,
    navigate,
  } = useStore();

  const recentProducts = recentlyViewed
    .map((slug) => products.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 pb-24 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#171916]/12 pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs tracking-[0.22em] text-[#123B32] uppercase">
            Client Profile & History
          </p>
          <h1 className="mt-2 font-serif-display text-4xl font-semibold text-[#171916] sm:text-5xl">
            Atelier Account
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('/admin')}
          className="flex items-center gap-2 border border-[#171916]/25 px-4 py-2.5 text-xs font-medium tracking-[0.14em] uppercase hover:border-[#123B32]"
        >
          <Shield className="h-3.5 w-3.5 text-[#123B32]" />
          Open Atelier Admin
        </button>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Preferences */}
        <div className="border border-[#171916]/12 bg-[#FAF7F2] p-6 lg:col-span-4">
          <div className="flex items-center gap-2 text-[#123B32]">
            <User className="h-4 w-4" />
            <h2 className="font-serif-display text-2xl font-semibold">Saved Preferences</h2>
          </div>
          <p className="mt-1 text-xs text-[#171916]/65">
            Stored locally in your browser for faster checkout.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-xs tracking-wider text-[#171916]/70 uppercase">
                Preferred Name
              </label>
              <input
                type="text"
                value={preferences.preferredName}
                onChange={(e) =>
                  setPreferences((p) => ({ ...p, preferredName: e.target.value }))
                }
                placeholder="Enter your name"
                className="mt-1 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3 py-2 text-sm focus:border-[#123B32] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs tracking-wider text-[#171916]/70 uppercase">
                Default City
              </label>
              <input
                type="text"
                value={preferences.preferredCity}
                onChange={(e) =>
                  setPreferences((p) => ({ ...p, preferredCity: e.target.value }))
                }
                placeholder="Lahore"
                className="mt-1 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3 py-2 text-sm focus:border-[#123B32] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Orders */}
        <div className="border border-[#171916]/12 bg-[#FAF7F2] p-6 lg:col-span-8">
          <div className="flex items-center gap-2 text-[#123B32]">
            <Package className="h-4 w-4" />
            <h2 className="font-serif-display text-2xl font-semibold">
              Order History ({orders.length})
            </h2>
          </div>

          <div className="mt-5 space-y-4">
            {orders.length === 0 ? (
              <p className="border border-[#171916]/10 bg-[#F7F3EB] p-5 text-sm text-[#171916]/65">
                You have not placed any orders from this browser yet.
              </p>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.id}
                  className="border border-[#171916]/10 bg-[#F7F3EB] p-5"
                >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#171916]/10 pb-3">
                  <div>
                    <span className="tabular-nums font-serif-display text-xl font-semibold">
                      {ord.id}
                    </span>
                    <span className="ml-3 text-xs text-[#171916]/60">
                      {new Date(ord.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-semibold text-[#123B32]">{ord.status}</span>
                    <span>·</span>
                    <span className="tabular-nums font-semibold">{formatPKR(ord.total)}</span>
                  </div>
                </div>

                <div className="mt-3 text-xs text-[#171916]/75">
                  <p>
                    {ord.items.map((i) => `${i.productName} (${i.size}) × ${i.quantity}`).join(', ')}
                  </p>
                  <p className="mt-1 text-[#171916]/60">
                    {ord.customer.city} · {ord.paymentMethod}
                  </p>
                </div>
              </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recently Viewed */}
      {recentProducts.length > 0 && (
        <section className="mt-16 border-t border-[#171916]/12 pt-12">
          <h2 className="font-serif-display text-3xl font-semibold text-[#171916]">
            Recently Viewed Fragrances
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {recentProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
