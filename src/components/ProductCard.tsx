import React from 'react';
import { Eye, Heart, ShoppingBag, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types/elixir';
import { formatPKR, getSizePrices } from '../utils/currency';
import { SmartImage } from './SmartImage';

export function ProductCard({ product }: { product: Product }) {
  const {
    navigate,
    addToCart,
    toggleWishlist,
    isInWishlist,
    setQuickViewProduct,
  } = useStore();

  const saved = isInWishlist(product.id);
  const price50 = getSizePrices(product, '50ml');
  const outOfStock = product.stock <= 0;

  return (
    <article className="group flex flex-col border border-[#171916]/10 bg-[#FAF7F2] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
      {/* Visual Frame */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E8DFD1]">
        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="block h-full w-full text-left focus:outline-none"
          aria-label={`View ${product.name}`}
        >
          <SmartImage
            src={product.images[0]}
            alt={`${product.name} — ${product.subtitle}`}
            fallbackTitle={product.name}
            fallbackSubtitle={product.concentration}
            accentColor={product.bottle3D.liquidColor}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            loading="lazy"
          />
        </button>

        {/* Top right Wishlist icon button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-3 right-3 flex h-9 w-9 items-center justify-center border transition-colors ${
            saved
              ? 'border-[#123B32] bg-[#123B32] text-[#C6A46C]'
              : 'border-[#171916]/15 bg-[#F7F3EB]/90 text-[#171916] hover:border-[#123B32]'
          }`}
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-[#C6A46C]' : ''}`} />
        </button>

        {/* Hover Quick Actions */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-0 transition-opacity duration-200 group-hover:pointer-events-auto group-hover:opacity-100">
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            className="flex h-9 flex-1 items-center justify-center gap-1.5 border border-[#171916]/15 bg-[#F7F3EB]/95 px-3 text-xs font-medium text-[#171916] transition-colors hover:bg-[#E8DFD1]"
          >
            <Eye className="h-3.5 w-3.5" />
            Quick View
          </button>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product.id, '50ml', 1, true)}
            className="flex h-9 flex-1 items-center justify-center gap-1.5 bg-[#123B32] px-3 text-xs font-medium text-[#F7F3EB] transition-colors hover:bg-[#0C2923] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {outOfStock ? 'Sold Out' : 'Add 50ml'}
          </button>
        </div>
      </div>

      {/* Card Content */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          {/* Unboxed Metadata with middot separator */}
          <div className="flex items-center justify-between gap-2 text-[11px] tracking-[0.12em] text-[#171916]/65 uppercase">
            <span>
              {product.audience} · {product.family}
              {product.isBestSeller ? ' · Best Seller' : product.isNewArrival ? ' · New' : ''}
            </span>
            <span className="flex items-center gap-1 tabular-nums text-[#171916]/80">
              <Star className="h-3 w-3 fill-[#C6A46C] text-[#C6A46C]" />
              {product.rating.toFixed(1)}
            </span>
          </div>

          <h3 className="mt-2 font-serif-display text-2xl font-semibold text-[#171916]">
            <button
              type="button"
              onClick={() => navigate(`/product/${product.slug}`)}
              className="text-left transition-colors hover:text-[#123B32]"
            >
              {product.name}
            </button>
          </h3>

          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#171916]/70">
            {product.notes.top.ingredients[0]} · {product.notes.heart.ingredients[0]} ·{' '}
            {product.notes.base.ingredients[0]}
          </p>
        </div>

        <div className="mt-4 flex items-baseline justify-between border-t border-[#171916]/8 pt-3.5">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-[#123B32]">
              {formatPKR(price50.discounted)}
            </span>
            {price50.original > price50.discounted && (
              <span className="text-xs text-[#171916]/45 line-through">
                {formatPKR(price50.original)}
              </span>
            )}
          </div>
          <span className="text-[11px] text-[#171916]/60">
            {outOfStock ? 'Out of stock' : `${product.stock} left · 50ml`}
          </span>
        </div>
      </div>
    </article>
  );
}
