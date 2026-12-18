import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR, getSizePrices } from '../utils/currency';
import { SmartImage } from './SmartImage';

export function SearchModal() {
  const { isSearchOpen, setIsSearchOpen, products, navigate } = useStore();
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 4);
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.family.toLowerCase().includes(q) ||
        p.audience.toLowerCase().includes(q) ||
        p.notes.top.ingredients.some((i) => i.toLowerCase().includes(q)) ||
        p.notes.heart.ingredients.some((i) => i.toLowerCase().includes(q)) ||
        p.notes.base.ingredients.some((i) => i.toLowerCase().includes(q))
    );
  }, [query, products]);

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#171916]/60 px-4 pt-16 backdrop-blur-sm"
          onClick={() => setIsSearchOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl border border-[#171916]/15 bg-[#F7F3EB] p-6 shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-[#171916]/15 pb-3">
              <Search className="h-5 w-5 text-[#123B32]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by fragrance name, oud, rose, bergamot, amber..."
                className="flex-1 bg-transparent text-base text-[#171916] placeholder:text-[#171916]/45 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                aria-label="Close search"
                className="flex h-9 w-9 items-center justify-center hover:bg-[#E8DFD1]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4">
              <p className="text-[11px] tracking-[0.14em] text-[#171916]/60 uppercase">
                {query.trim() ? `${matches.length} Matching Fragrances` : 'Curated Suggestions'}
              </p>

              {matches.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#171916]/65">
                  No fragrances matched “{query}”. Try searching for Oud, Rose, Amber, or Jasmine.
                </p>
              ) : (
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {matches.slice(0, 6).map((p) => {
                    const price = getSizePrices(p, '50ml').discounted;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setIsSearchOpen(false);
                          navigate(`/product/${p.slug}`);
                        }}
                        className="flex items-center gap-3 border border-[#171916]/10 bg-[#FAF7F2] p-2.5 text-left transition-colors hover:border-[#123B32]"
                      >
                        <div className="h-14 w-14 shrink-0 overflow-hidden bg-[#E8DFD1]">
                          <SmartImage
                            src={p.images[0]}
                            alt={p.name}
                            fallbackTitle={p.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-serif-display text-lg font-semibold text-[#171916]">
                            {p.name}
                          </p>
                          <p className="truncate text-xs text-[#171916]/65">
                            {p.family} · {p.audience}
                          </p>
                          <p className="tabular-nums mt-0.5 text-xs font-semibold text-[#123B32]">
                            {formatPKR(price)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {query.trim() && (
              <div className="mt-4 border-t border-[#171916]/10 pt-3 text-right">
                <button
                  type="button"
                  onClick={() => {
                    setIsSearchOpen(false);
                    navigate('/shop', { searchQuery: query.trim() });
                  }}
                  className="text-xs font-medium tracking-[0.12em] text-[#123B32] uppercase underline underline-offset-4"
                >
                  Filter Full Shop by “{query.trim()}”
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
