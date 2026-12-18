import React from 'react';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR, getSizePrices } from '../utils/currency';
import { SmartImage } from '../components/SmartImage';

export function WishlistPage() {
  const { products, wishlist, toggleWishlist, addToCart, navigate } = useStore();

  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 pb-24 sm:px-6 lg:px-8">
      <div className="border-b border-[#171916]/12 pb-8">
        <p className="text-xs tracking-[0.22em] text-[#123B32] uppercase">
          Personal Archive
        </p>
        <div className="mt-2 flex items-end justify-between">
          <h1 className="font-serif-display text-4xl font-semibold text-[#171916] sm:text-5xl">
            Saved Wishlist
          </h1>
          <span className="tabular-nums text-sm text-[#171916]/65">
            {savedProducts.length} {savedProducts.length === 1 ? 'creation' : 'creations'}
          </span>
        </div>
      </div>

      {savedProducts.length === 0 ? (
        <div className="my-16 border border-[#171916]/12 bg-[#FAF7F2] p-12 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center border border-[#171916]/15 text-[#123B32]">
            <Heart className="h-6 w-6" />
          </div>
          <h2 className="font-serif-display text-3xl font-semibold text-[#171916]">
            Your wishlist is currently empty
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#171916]/70">
            Save your preferred compositions as you browse the archive to compare notes or add
            them to your bag later.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-6 bg-[#123B32] px-7 py-3.5 text-xs font-semibold tracking-[0.16em] text-[#F7F3EB] uppercase"
          >
            Explore Fragrances
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {savedProducts.map((product) => {
            const price = getSizePrices(product, '50ml').discounted;
            return (
              <article
                key={product.id}
                className="flex flex-col border border-[#171916]/12 bg-[#FAF7F2]"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/product/${product.slug}`)}
                  className="aspect-[4/3] w-full overflow-hidden bg-[#E8DFD1]"
                >
                  <SmartImage
                    src={product.images[0]}
                    alt={product.name}
                    fallbackTitle={product.name}
                    className="h-full w-full object-cover"
                  />
                </button>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="text-[11px] tracking-[0.14em] text-[#171916]/60 uppercase">
                      {product.audience} · {product.family}
                    </p>
                    <h2 className="mt-1.5 font-serif-display text-2xl font-semibold">
                      {product.name}
                    </h2>
                    <p className="tabular-nums mt-2 text-sm font-semibold text-[#123B32]">
                      {formatPKR(price)} · 50ml
                    </p>
                  </div>

                  <div className="mt-5 flex gap-2">
                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={() => addToCart(product.id, '50ml', 1, true)}
                      className="flex flex-1 items-center justify-center gap-1.5 bg-[#123B32] py-2.5 text-xs font-medium tracking-wider text-[#F7F3EB] uppercase hover:bg-[#0C2923] disabled:opacity-50"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Move to Bag
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      aria-label={`Remove ${product.name} from wishlist`}
                      className="flex w-10 items-center justify-center border border-[#171916]/20 hover:border-red-700 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
