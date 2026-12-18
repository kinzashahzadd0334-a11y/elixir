import React, { useMemo } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { COLLECTIONS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { Audience, FragranceFamily } from '../types/elixir';
import { ProductCard } from '../components/ProductCard';
import { formatPKR, getSizePrices } from '../utils/currency';

const AUDIENCES: (Audience | 'All')[] = ['All', 'Women', 'Men', 'Unisex'];
const FAMILIES: (FragranceFamily | 'All')[] = ['All', 'Oud', 'Floral', 'Woody', 'Fresh', 'Amber'];

export function ShopPage() {
  const { products, shopFilters, setShopFilters, resetShopFilters } = useStore();

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (shopFilters.audience !== 'All' && p.audience !== shopFilters.audience) return false;
      if (shopFilters.family !== 'All' && p.family !== shopFilters.family) return false;
      if (shopFilters.collection !== 'All' && p.collection !== shopFilters.collection) {
        return false;
      }
      if (shopFilters.badge === 'Best Sellers' && !p.isBestSeller) return false;
      if (shopFilters.badge === 'New Arrivals' && !p.isNewArrival) return false;

      const price50 = getSizePrices(p, '50ml').discounted;
      if (price50 > shopFilters.maxPrice) return false;

      if (shopFilters.searchQuery.trim()) {
        const q = shopFilters.searchQuery.trim().toLowerCase();
        const hay = [
          p.name,
          p.subtitle,
          p.family,
          p.audience,
          ...p.notes.top.ingredients,
          ...p.notes.heart.ingredients,
          ...p.notes.base.ingredients,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (shopFilters.sortBy === 'price-asc') {
      sorted.sort((a, b) => a.discountedPrice - b.discountedPrice);
    } else if (shopFilters.sortBy === 'price-desc') {
      sorted.sort((a, b) => b.discountedPrice - a.discountedPrice);
    } else if (shopFilters.sortBy === 'newest') {
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } else if (shopFilters.sortBy === 'best-selling') {
      sorted.sort(
        (a, b) => Number(b.isBestSeller) - Number(a.isBestSeller) || b.reviewCount - a.reviewCount
      );
    }
    return sorted;
  }, [products, shopFilters]);

  const hasActiveFilters =
    shopFilters.audience !== 'All' ||
    shopFilters.family !== 'All' ||
    shopFilters.collection !== 'All' ||
    shopFilters.badge !== 'All' ||
    shopFilters.maxPrice < 40000 ||
    shopFilters.searchQuery.trim() !== '';

  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 pb-20 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="border-b border-[#171916]/12 pb-8">
        <p className="text-xs tracking-[0.22em] text-[#123B32] uppercase">
          Haute Parfumerie Catalog
        </p>
        <div className="mt-2 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <h1 className="font-serif-display text-4xl font-semibold text-[#171916] sm:text-5xl">
            The Fragrance Archive
          </h1>
          <p className="tabular-nums text-sm text-[#171916]/65">
            Showing {filteredProducts.length} of {products.length} creations
          </p>
        </div>
      </div>

      {/* Filter & Sort Bar */}
      <div className="mt-8 space-y-6 border-b border-[#171916]/10 pb-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          {/* Audience segmented tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-2 flex items-center gap-1.5 text-xs tracking-[0.14em] text-[#171916]/60 uppercase">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Audience
            </span>
            {AUDIENCES.map((aud) => (
              <button
                key={aud}
                type="button"
                onClick={() => setShopFilters((f) => ({ ...f, audience: aud }))}
                className={`border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  shopFilters.audience === aud
                    ? 'border-[#123B32] bg-[#123B32] text-[#F7F3EB]'
                    : 'border-[#171916]/15 bg-[#FAF7F2] text-[#171916] hover:border-[#123B32]'
                }`}
              >
                {aud}
              </button>
            ))}
          </div>

          {/* Sort & Search */}
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={shopFilters.searchQuery}
              onChange={(e) =>
                setShopFilters((f) => ({ ...f, searchQuery: e.target.value }))
              }
              placeholder="Filter by note or name..."
              className="w-48 border border-[#171916]/20 bg-[#FAF7F2] px-3 py-2 text-xs focus:border-[#123B32] focus:outline-none sm:w-56"
            />
            <select
              aria-label="Sort fragrances"
              value={shopFilters.sortBy}
              onChange={(e) =>
                setShopFilters((f) => ({
                  ...f,
                  sortBy: e.target.value as typeof shopFilters.sortBy,
                }))
              }
              className="border border-[#171916]/20 bg-[#FAF7F2] px-3 py-2 text-xs text-[#171916] focus:border-[#123B32] focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="best-selling">Sort: Best Selling</option>
              <option value="newest">Sort: Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Family, Collection, Highlight, Price Range */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
          <div className="flex flex-wrap items-center gap-1.5 md:col-span-6">
            <span className="mr-2 text-xs tracking-[0.14em] text-[#171916]/60 uppercase">
              Family
            </span>
            {FAMILIES.map((fam) => (
              <button
                key={fam}
                type="button"
                onClick={() => setShopFilters((f) => ({ ...f, family: fam }))}
                className={`border px-3 py-1 text-xs whitespace-nowrap transition-colors ${
                  shopFilters.family === fam
                    ? 'border-[#C6A46C] bg-[#171916] text-[#F7F3EB]'
                    : 'border-[#171916]/15 bg-transparent text-[#171916]/80 hover:border-[#171916]'
                }`}
              >
                {fam}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 md:col-span-3">
            <select
              aria-label="Filter by highlight"
              value={shopFilters.badge}
              onChange={(e) =>
                setShopFilters((f) => ({
                  ...f,
                  badge: e.target.value as typeof shopFilters.badge,
                }))
              }
              className="w-full border border-[#171916]/20 bg-[#FAF7F2] px-3 py-2 text-xs focus:border-[#123B32] focus:outline-none"
            >
              <option value="All">All Editions</option>
              <option value="Best Sellers">Best Sellers</option>
              <option value="New Arrivals">New Arrivals</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <div className="flex items-center justify-between text-xs text-[#171916]/75">
              <span>Max Price (50ml)</span>
              <span className="tabular-nums font-medium text-[#123B32]">
                {formatPKR(shopFilters.maxPrice)}
              </span>
            </div>
            <input
              type="range"
              min={12000}
              max={40000}
              step={1000}
              value={shopFilters.maxPrice}
              onChange={(e) =>
                setShopFilters((f) => ({ ...f, maxPrice: Number(e.target.value) }))
              }
              className="mt-1.5 w-full accent-[#123B32]"
            />
          </div>
        </div>

        {/* Collection selector + Clear */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs tracking-[0.14em] text-[#171916]/60 uppercase">
              Collection:
            </span>
            <button
              type="button"
              onClick={() => setShopFilters((f) => ({ ...f, collection: 'All' }))}
              className={`text-xs underline-offset-4 ${
                shopFilters.collection === 'All'
                  ? 'font-semibold text-[#123B32] underline'
                  : 'text-[#171916]/70 hover:text-[#171916]'
              }`}
            >
              All
            </button>
            {COLLECTIONS.map((col) => (
              <button
                key={col.slug}
                type="button"
                onClick={() => setShopFilters((f) => ({ ...f, collection: col.slug }))}
                className={`text-xs underline-offset-4 ${
                  shopFilters.collection === col.slug
                    ? 'font-semibold text-[#123B32] underline'
                    : 'text-[#171916]/70 hover:text-[#171916]'
                }`}
              >
                {col.title.replace(' Collection', '').replace('The ', '')}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetShopFilters}
              className="flex items-center gap-1 text-xs font-medium text-[#123B32] underline underline-offset-4"
            >
              <X className="h-3.5 w-3.5" />
              Reset All Filters
            </button>
          )}
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="my-16 border border-[#171916]/12 bg-[#FAF7F2] p-12 text-center">
          <h2 className="font-serif-display text-3xl font-semibold text-[#171916]">
            No fragrances match these criteria
          </h2>
          <p className="mt-2 text-sm text-[#171916]/70">
            Adjust your price range, family filter, or search term to explore the archive.
          </p>
          <button
            type="button"
            onClick={resetShopFilters}
            className="mt-6 bg-[#123B32] px-6 py-3 text-xs font-medium tracking-[0.14em] text-[#F7F3EB] uppercase"
          >
            Show All Fragrances
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
