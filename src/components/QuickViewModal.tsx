import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Heart, ShoppingBag, Star, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BottleSize } from '../types/elixir';
import { formatPKR, getSizePrices } from '../utils/currency';
import { SmartImage } from './SmartImage';

export function QuickViewModal() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    addToCart,
    toggleWishlist,
    isInWishlist,
    navigate,
  } = useStore();

  const [selectedSize, setSelectedSize] = useState<BottleSize>('50ml');

  useEffect(() => {
    setSelectedSize('50ml');
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const price = getSizePrices(quickViewProduct, selectedSize);
  const saved = isInWishlist(quickViewProduct.id);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#171916]/65 p-4 backdrop-blur-sm"
        onClick={() => setQuickViewProduct(null)}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          onClick={(e) => e.stopPropagation()}
          className="relative grid w-full max-w-3xl grid-cols-1 overflow-hidden border border-[#171916]/15 bg-[#F7F3EB] shadow-2xl md:grid-cols-2"
        >
          <button
            type="button"
            onClick={() => setQuickViewProduct(null)}
            aria-label="Close quick view"
            className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center border border-[#171916]/15 bg-[#F7F3EB]/90 hover:bg-[#E8DFD1]"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="aspect-[4/3] bg-[#E8DFD1] md:aspect-auto md:h-full">
            <SmartImage
              src={quickViewProduct.images[0]}
              alt={quickViewProduct.name}
              fallbackTitle={quickViewProduct.name}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8">
            <div>
              <div className="flex items-center gap-2 text-[11px] tracking-[0.14em] text-[#171916]/65 uppercase">
                <span>{quickViewProduct.audience}</span>
                <span>·</span>
                <span>{quickViewProduct.family}</span>
                <span>·</span>
                <span className="flex items-center gap-1 tabular-nums">
                  <Star className="h-3 w-3 fill-[#C6A46C] text-[#C6A46C]" />
                  {quickViewProduct.rating.toFixed(1)}
                </span>
              </div>

              <h3 className="mt-2 font-serif-display text-3xl font-semibold text-[#171916]">
                {quickViewProduct.name}
              </h3>
              <p className="mt-1 text-xs text-[#171916]/65">{quickViewProduct.subtitle}</p>

              <div className="mt-4 flex items-baseline gap-3 tabular-nums">
                <span className="text-xl font-semibold text-[#123B32]">
                  {formatPKR(price.discounted)}
                </span>
                {price.original > price.discounted && (
                  <span className="text-sm text-[#171916]/45 line-through">
                    {formatPKR(price.original)}
                  </span>
                )}
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#171916]/80">
                {quickViewProduct.description}
              </p>

              {/* Size Selector */}
              <div className="mt-5">
                <p className="text-[11px] tracking-[0.14em] text-[#171916]/60 uppercase">
                  Flacon Volume
                </p>
                <div className="mt-2 flex gap-2">
                  {quickViewProduct.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`border px-4 py-2 text-xs font-medium transition-colors ${
                        selectedSize === sz
                          ? 'border-[#123B32] bg-[#123B32] text-[#F7F3EB]'
                          : 'border-[#171916]/20 hover:border-[#123B32]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={quickViewProduct.stock <= 0}
                  onClick={() => {
                    addToCart(quickViewProduct.id, selectedSize, 1, true);
                    setQuickViewProduct(null);
                  }}
                  className="flex flex-1 items-center justify-center gap-2 bg-[#123B32] py-3 text-xs font-medium tracking-[0.14em] text-[#F7F3EB] uppercase transition-colors hover:bg-[#0C2923] disabled:opacity-50"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {quickViewProduct.stock <= 0 ? 'Out of Stock' : 'Add to Bag'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(quickViewProduct.id)}
                  aria-label="Save to wishlist"
                  className="flex w-12 items-center justify-center border border-[#171916]/20 transition-colors hover:border-[#123B32]"
                >
                  <Heart
                    className={`h-4 w-4 ${saved ? 'fill-[#C6A46C] text-[#C6A46C]' : ''}`}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const slug = quickViewProduct.slug;
                  setQuickViewProduct(null);
                  navigate(`/product/${slug}`);
                }}
                className="flex w-full items-center justify-center gap-1.5 border border-[#171916]/20 py-2.5 text-xs font-medium tracking-[0.12em] uppercase transition-colors hover:bg-[#E8DFD1]"
              >
                Inspect 3D Flacon & Notes
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
