import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BottleSize } from '../types/elixir';
import { FREE_SHIPPING_THRESHOLD, formatPKR, getSizePrices } from '../utils/currency';
import { SmartImage } from './SmartImage';

const SIZES: BottleSize[] = ['30ml', '50ml', '100ml'];

export function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    products,
    removeFromCart,
    updateCartQuantity,
    changeCartItemSize,
    cartSummary,
    promoCode,
    applyPromoCode,
    clearPromoCode,
    navigate,
  } = useStore();

  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);

  const handlePromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput);
    setPromoFeedback(res.message);
  };

  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - Math.max(0, cartSummary.subtotal - cartSummary.promoDiscount)
  );

  return (
    <AnimatePresence>
      {isCartOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-[#171916]/55 backdrop-blur-sm"
        >
          <div className="flex-1" onClick={() => setIsCartOpen(false)} />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Shopping bag"
            className="flex h-full w-full max-w-md flex-col bg-[#F7F3EB] text-[#171916] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#171916]/10 px-6 py-5">
              <div>
                <h2 className="font-serif-display text-2xl font-semibold">Your Bag</h2>
                <p className="text-xs text-[#171916]/65 tabular-nums">
                  {cartSummary.itemCount}{' '}
                  {cartSummary.itemCount === 1 ? 'fragrance' : 'fragrances'} selected
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Close shopping bag"
                className="flex h-10 w-10 items-center justify-center border border-[#171916]/15 transition-colors hover:bg-[#E8DFD1]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Free shipping meter */}
            {cart.length > 0 && (
              <div className="border-b border-[#171916]/10 bg-[#E8DFD1]/60 px-6 py-3">
                <p className="text-xs text-[#123B32]">
                  {remainingForFreeShipping === 0
                    ? 'Complimentary nationwide express shipping unlocked.'
                    : `Add ${formatPKR(remainingForFreeShipping)} more for complimentary express shipping.`}
                </p>
                <div className="mt-2 h-1 w-full bg-[#171916]/10">
                  <div
                    className="h-full bg-[#123B32] transition-all duration-300"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          ((cartSummary.subtotal - cartSummary.promoDiscount) /
                            FREE_SHIPPING_THRESHOLD) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center border border-[#171916]/15 text-[#123B32]">
                    <ShoppingBag className="h-6 w-6" />
                  </div>
                  <h3 className="font-serif-display text-2xl font-semibold">
                    Your bag is empty
                  </h3>
                  <p className="mt-2 max-w-xs text-sm text-[#171916]/65">
                    Explore our signature ouds, velvet florals, and amber extraits to begin your
                    collection.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCartOpen(false);
                      navigate('/shop');
                    }}
                    className="mt-6 bg-[#123B32] px-6 py-3 text-xs font-medium tracking-[0.14em] text-[#F7F3EB] uppercase transition-colors hover:bg-[#0C2923]"
                  >
                    Explore Collection
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#171916]/10">
                  {cart.map((item) => {
                    const product = products.find((p) => p.id === item.productId);
                    if (!product) return null;
                    const priceInfo = getSizePrices(product, item.size);

                    return (
                      <li key={item.id} className="flex gap-4 py-4 first:pt-0">
                        <button
                          type="button"
                          onClick={() => {
                            setIsCartOpen(false);
                            navigate(`/product/${product.slug}`);
                          }}
                          className="h-24 w-20 shrink-0 overflow-hidden bg-[#E8DFD1]"
                        >
                          <SmartImage
                            src={product.images[0]}
                            alt={product.name}
                            fallbackTitle={product.name}
                            className="h-full w-full object-cover"
                          />
                        </button>

                        <div className="flex flex-1 flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h4 className="font-serif-display text-lg font-semibold leading-tight">
                                  {product.name}
                                </h4>
                                <p className="text-[11px] text-[#171916]/60">
                                  {product.family} · {product.audience}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeFromCart(item.id)}
                                aria-label={`Remove ${product.name}`}
                                className="p-1 text-[#171916]/45 transition-colors hover:text-[#171916]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>

                            {/* Bottle size switcher */}
                            <div className="mt-2 flex items-center gap-1.5">
                              {SIZES.map((sz) => (
                                <button
                                  key={sz}
                                  type="button"
                                  onClick={() => changeCartItemSize(item.id, sz)}
                                  className={`border px-2 py-0.5 text-[11px] transition-colors ${
                                    item.size === sz
                                      ? 'border-[#123B32] bg-[#123B32] text-[#F7F3EB]'
                                      : 'border-[#171916]/15 text-[#171916]/75 hover:border-[#171916]/40'
                                  }`}
                                >
                                  {sz}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <div className="flex items-center border border-[#171916]/20">
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                                aria-label="Decrease quantity"
                                className="flex h-7 w-7 items-center justify-center hover:bg-[#E8DFD1]"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="tabular-nums px-2.5 text-xs font-medium">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                                aria-label="Increase quantity"
                                className="flex h-7 w-7 items-center justify-center hover:bg-[#E8DFD1]"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            <span className="tabular-nums text-sm font-semibold text-[#123B32]">
                              {formatPKR(priceInfo.discounted * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer Summary */}
            {cart.length > 0 && (
              <div className="border-t border-[#171916]/10 bg-[#FAF7F2] px-6 py-5">
                {/* Promo code */}
                <form onSubmit={handlePromo} className="mb-4 flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Courtesy code (e.g. ELIXIR10)"
                    className="flex-1 border border-[#171916]/20 bg-[#F7F3EB] px-3 py-2 text-xs focus:border-[#123B32] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="border border-[#171916] px-3.5 py-2 text-xs font-medium tracking-wider uppercase transition-colors hover:bg-[#171916] hover:text-[#F7F3EB]"
                  >
                    Apply
                  </button>
                </form>
                {promoFeedback && (
                  <p className="mb-3 text-xs text-[#123B32]">{promoFeedback}</p>
                )}
                {promoCode && (
                  <div className="mb-3 flex items-center justify-between text-xs text-[#123B32]">
                    <span>Active code: {promoCode}</span>
                    <button
                      type="button"
                      onClick={clearPromoCode}
                      className="underline hover:no-underline"
                    >
                      Remove
                    </button>
                  </div>
                )}

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#171916]/75">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatPKR(cartSummary.subtotal)}</span>
                  </div>
                  {cartSummary.catalogSavings > 0 && (
                    <div className="flex justify-between text-xs text-[#123B32]">
                      <span>Edition Savings</span>
                      <span className="tabular-nums">
                        -{formatPKR(cartSummary.catalogSavings)}
                      </span>
                    </div>
                  )}
                  {cartSummary.promoDiscount > 0 && (
                    <div className="flex justify-between text-xs text-[#123B32]">
                      <span>Courtesy Code ({promoCode})</span>
                      <span className="tabular-nums">
                        -{formatPKR(cartSummary.promoDiscount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#171916]/75">
                    <span>Shipping</span>
                    <span className="tabular-nums">
                      {cartSummary.shipping === 0
                        ? 'Complimentary'
                        : formatPKR(cartSummary.shipping)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#171916]/10 pt-2.5 text-base font-semibold">
                    <span>Total</span>
                    <span className="tabular-nums text-[#123B32]">
                      {formatPKR(cartSummary.total)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    navigate('/checkout');
                  }}
                  className="mt-4 flex w-full items-center justify-center gap-2 bg-[#123B32] py-3.5 text-xs font-medium tracking-[0.16em] text-[#F7F3EB] uppercase transition-colors hover:bg-[#0C2923]"
                >
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
