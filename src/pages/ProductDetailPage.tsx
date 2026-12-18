import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Box,
  Flower2,
  Heart,
  Image as ImageIcon,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
  Trees,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BottleSize } from '../types/elixir';
import { formatPKR, getSizePrices } from '../utils/currency';
import { BottleViewer3D } from '../components/BottleViewer3D';
import { ProductCard } from '../components/ProductCard';
import { SmartImage } from '../components/SmartImage';

export function ProductDetailPage({ slug }: { slug: string }) {
  const {
    products,
    navigate,
    addToCart,
    toggleWishlist,
    isInWishlist,
    recordProductView,
    recentlyViewed,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.slug === slug) || products[0],
    [products, slug]
  );

  const [viewMode, setViewMode] = useState<'photo' | '3d'>('photo');
  const [activePhoto, setActivePhoto] = useState(0);
  const [selectedSize, setSelectedSize] = useState<BottleSize>('50ml');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      recordProductView(product.slug);
      setActivePhoto(0);
      setSelectedSize('50ml');
      setQuantity(1);
    }
  }, [product?.slug, recordProductView]);

  // Inject Product Schema.org JSON-LD
  useEffect(() => {
    if (!product) return;
    const scriptId = 'elixir-product-jsonld';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    const price50 = getSizePrices(product, '50ml').discounted;
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description,
      brand: { '@type': 'Brand', name: 'ÉLIXIR' },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'PKR',
        price: price50,
        availability:
          product.stock > 0
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: product.rating,
        reviewCount: product.reviewCount,
      },
    });
    return () => {
      script?.remove();
    };
  }, [product]);

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 pt-32 pb-20 text-center">
        <h1 className="font-serif-display text-4xl font-semibold">Fragrance Not Found</h1>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 bg-[#123B32] px-6 py-3 text-xs tracking-wider text-[#F7F3EB] uppercase"
        >
          Return to Shop
        </button>
      </div>
    );
  }

  const prices = getSizePrices(product, selectedSize);
  const saved = isInWishlist(product.id);
  const outOfStock = product.stock <= 0;

  const recentProducts = recentlyViewed
    .filter((s) => s !== product.slug)
    .map((s) => products.find((p) => p.slug === s))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 4);

  const handleBuyNow = () => {
    if (outOfStock) return;
    addToCart(product.id, selectedSize, quantity, false);
    navigate('/checkout');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 pb-20 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="mb-6 flex items-center justify-between border-b border-[#171916]/10 pb-4 text-xs text-[#171916]/65">
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="flex items-center gap-1.5 hover:text-[#123B32]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Archive
        </button>
        <span>
          {product.audience} · {product.family} · {product.concentration}
        </span>
      </div>

      {/* Main Split: Gallery / 3D Viewer + Contiguous Purchase Module */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left Media Column */}
        <div className="lg:col-span-7">
          {/* View Mode Switcher */}
          <div className="mb-3 flex items-center justify-between">
            <div className="flex border border-[#171916]/15 bg-[#FAF7F2] p-1">
              <button
                type="button"
                onClick={() => setViewMode('photo')}
                className={`flex items-center gap-1.5 px-4 py-2 text-xs font-medium transition-colors ${
                  viewMode === 'photo'
                    ? 'bg-[#123B32] text-[#F7F3EB]'
                    : 'text-[#171916]/75 hover:text-[#171916]'
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Studio Gallery
              </button>
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`flex items-center gap-1.5 px-4 py-2 text-xs font-medium transition-colors ${
                  viewMode === '3d'
                    ? 'bg-[#123B32] text-[#F7F3EB]'
                    : 'text-[#171916]/75 hover:text-[#171916]'
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                3D Flacon Studio
              </button>
            </div>
            <span className="text-xs text-[#171916]/60">
              {viewMode === '3d' ? 'Drag to rotate · Scroll to zoom' : 'High-resolution photography'}
            </span>
          </div>

          {viewMode === '3d' ? (
            <BottleViewer3D
              product={product}
              className="h-[460px] w-full sm:h-[540px]"
            />
          ) : (
            <div>
              <div className="aspect-[4/3] w-full overflow-hidden border border-[#171916]/10 bg-[#E8DFD1]">
                <SmartImage
                  src={product.images[activePhoto] || product.images[0]}
                  alt={`${product.name} studio view ${activePhoto + 1}`}
                  fallbackTitle={product.name}
                  fallbackSubtitle={product.concentration}
                  accentColor={product.bottle3D.liquidColor}
                  className="h-full w-full object-cover"
                />
              </div>
              {product.images.length > 1 && (
                <div className="mt-3 flex gap-3">
                  {product.images.map((img, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActivePhoto(i)}
                      className={`h-20 w-24 overflow-hidden border transition-all ${
                        activePhoto === i
                          ? 'border-[#123B32] ring-1 ring-[#123B32]'
                          : 'border-[#171916]/15 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <SmartImage
                        src={img}
                        alt={`${product.name} thumbnail ${i + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setViewMode('3d')}
                    className="flex h-20 w-28 flex-col items-center justify-center border border-[#171916]/20 bg-[#FAF7F2] text-xs font-medium text-[#123B32] hover:bg-[#E8DFD1]"
                  >
                    <Box className="mb-1 h-4 w-4 text-[#C6A46C]" />
                    Open 3D View
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Purchase Column */}
        <div className="lg:col-span-5">
          <div className="border border-[#171916]/10 bg-[#FAF7F2] p-6 sm:p-8">
            <div className="flex items-center justify-between text-xs tracking-[0.14em] text-[#171916]/65 uppercase">
              <span>
                {product.audience} · {product.family}
              </span>
              <span className="flex items-center gap-1 tabular-nums text-[#171916]">
                <Star className="h-3.5 w-3.5 fill-[#C6A46C] text-[#C6A46C]" />
                {product.rating.toFixed(1)} ({product.reviewCount})
              </span>
            </div>

            <h1 className="mt-3 font-serif-display text-4xl font-semibold text-[#171916] sm:text-5xl">
              {product.name}
            </h1>
            <p className="mt-1.5 text-sm text-[#171916]/70">{product.subtitle}</p>

            {/* Price */}
            <div className="mt-6 flex items-baseline gap-3 border-y border-[#171916]/10 py-4 tabular-nums">
              <span className="text-2xl font-semibold text-[#123B32]">
                {formatPKR(prices.discounted)}
              </span>
              {prices.original > prices.discounted && (
                <>
                  <span className="text-sm text-[#171916]/45 line-through">
                    {formatPKR(prices.original)}
                  </span>
                  <span className="text-xs font-medium text-[#123B32]">
                    Save {prices.discountPercent}%
                  </span>
                </>
              )}
            </div>

            <p className="mt-5 text-sm leading-relaxed text-[#171916]/85">
              {product.description}
            </p>

            {/* Size Selector */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs">
                <span className="tracking-[0.14em] text-[#171916]/65 uppercase">
                  Select Flacon Size
                </span>
                <span className="text-[#123B32]">
                  {outOfStock ? 'Temporarily Out of Stock' : `${product.stock} flacons in stock`}
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                {product.sizes.map((sz) => {
                  const szPrice = getSizePrices(product, sz).discounted;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`border px-3 py-3 text-center transition-colors ${
                        selectedSize === sz
                          ? 'border-[#123B32] bg-[#123B32] text-[#F7F3EB]'
                          : 'border-[#171916]/20 bg-[#F7F3EB] text-[#171916] hover:border-[#123B32]'
                      }`}
                    >
                      <span className="block text-xs font-semibold">{sz}</span>
                      <span className="tabular-nums mt-0.5 block text-[11px] opacity-80">
                        {formatPKR(szPrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity + Actions */}
            <div className="mt-6 space-y-3">
              <div className="flex items-stretch gap-3">
                <div className="flex items-center border border-[#171916]/20 bg-[#F7F3EB]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-12 w-11 items-center justify-center hover:bg-[#E8DFD1]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="tabular-nums w-8 text-center text-sm font-medium">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    aria-label="Increase quantity"
                    className="flex h-12 w-11 items-center justify-center hover:bg-[#E8DFD1]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => addToCart(product.id, selectedSize, quantity, true)}
                  className="flex flex-1 items-center justify-center gap-2 bg-[#123B32] px-5 text-xs font-semibold tracking-[0.16em] text-[#F7F3EB] uppercase transition-colors hover:bg-[#0C2923] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {outOfStock ? 'Out of Stock' : 'Add to Bag'}
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label="Save to wishlist"
                  className="flex w-12 items-center justify-center border border-[#171916]/20 bg-[#F7F3EB] transition-colors hover:border-[#123B32]"
                >
                  <Heart
                    className={`h-4 w-4 ${saved ? 'fill-[#C6A46C] text-[#C6A46C]' : ''}`}
                  />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={handleBuyNow}
                className="w-full border border-[#171916] bg-transparent py-3.5 text-xs font-semibold tracking-[0.16em] text-[#171916] uppercase transition-colors hover:bg-[#171916] hover:text-[#F7F3EB] disabled:opacity-50"
              >
                Buy Now — Express Checkout
              </button>
            </div>

            {/* Technical Performance Specs */}
            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-[#171916]/10 pt-5 text-center text-xs">
              <div>
                <p className="text-[11px] text-[#171916]/55 uppercase">Concentration</p>
                <p className="mt-1 font-medium text-[#171916]">
                  {product.concentration.split(' ')[0]}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#171916]/55 uppercase">Longevity</p>
                <p className="mt-1 font-medium text-[#171916]">{product.longevityHours}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#171916]/55 uppercase">Sillage</p>
                <p className="mt-1 font-medium text-[#171916]">{product.sillage}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FRAGRANCE NOTES VISUALIZATION */}
      <section className="mt-20 border-t border-[#171916]/12 pt-16">
        <div className="max-w-2xl">
          <p className="text-xs tracking-[0.22em] text-[#123B32] uppercase">
            Olfactive Pyramid
          </p>
          <h2 className="mt-2 font-serif-display text-3xl font-semibold text-[#171916] sm:text-4xl">
            Fragrance Notes Architecture
          </h2>
          <p className="mt-2 text-sm text-[#171916]/75">{product.craftStory}</p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* TOP NOTES */}
          <div className="flex flex-col justify-between border border-[#171916]/12 bg-[#FAF7F2] p-7">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-[0.18em] text-[#123B32] uppercase">
                  Top Notes
                </span>
                <Sparkles className="h-4 w-4 text-[#C6A46C]" />
              </div>
              <p className="mt-1 text-xs text-[#171916]/60">
                The first impression of the fragrance.
              </p>

              <div
                className="my-5 h-24 w-full border border-[#171916]/10 p-4 flex items-end"
                style={{
                  background: `radial-gradient(circle at 80% 20%, ${product.notes.top.accentHex}45, transparent 65%), #F7F3EB`,
                }}
              >
                <span className="text-[11px] tracking-[0.12em] text-[#171916]/70 uppercase">
                  Origin: {product.notes.top.botanicalOrigin}
                </span>
              </div>

              <ul className="space-y-2">
                {product.notes.top.ingredients.map((ing) => (
                  <li
                    key={ing}
                    className="border-b border-[#171916]/8 pb-2 font-serif-display text-xl font-medium text-[#171916]"
                  >
                    {ing}
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-[#171916]/75">
              {product.notes.top.description}
            </p>
          </div>

          {/* HEART NOTES */}
          <div className="flex flex-col justify-between border border-[#171916]/12 bg-[#FAF7F2] p-7">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-[0.18em] text-[#123B32] uppercase">
                  Heart Notes
                </span>
                <Flower2 className="h-4 w-4 text-[#C6A46C]" />
              </div>
              <p className="mt-1 text-xs text-[#171916]/60">
                The main character of the fragrance.
              </p>

              <div
                className="my-5 h-24 w-full border border-[#171916]/10 p-4 flex items-end"
                style={{
                  background: `radial-gradient(circle at 80% 20%, ${product.notes.heart.accentHex}45, transparent 65%), #F7F3EB`,
                }}
              >
                <span className="text-[11px] tracking-[0.12em] text-[#171916]/70 uppercase">
                  Origin: {product.notes.heart.botanicalOrigin}
                </span>
              </div>

              <ul className="space-y-2">
                {product.notes.heart.ingredients.map((ing) => (
                  <li
                    key={ing}
                    className="border-b border-[#171916]/8 pb-2 font-serif-display text-xl font-medium text-[#171916]"
                  >
                    {ing}
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-[#171916]/75">
              {product.notes.heart.description}
            </p>
          </div>

          {/* BASE NOTES */}
          <div className="flex flex-col justify-between border border-[#171916]/12 bg-[#FAF7F2] p-7">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-[0.18em] text-[#123B32] uppercase">
                  Base Notes
                </span>
                <Trees className="h-4 w-4 text-[#C6A46C]" />
              </div>
              <p className="mt-1 text-xs text-[#171916]/60">
                The long-lasting fragrance foundation.
              </p>

              <div
                className="my-5 h-24 w-full border border-[#171916]/10 p-4 flex items-end"
                style={{
                  background: `radial-gradient(circle at 80% 20%, ${product.notes.base.accentHex}45, transparent 65%), #F7F3EB`,
                }}
              >
                <span className="text-[11px] tracking-[0.12em] text-[#171916]/70 uppercase">
                  Origin: {product.notes.base.botanicalOrigin}
                </span>
              </div>

              <ul className="space-y-2">
                {product.notes.base.ingredients.map((ing) => (
                  <li
                    key={ing}
                    className="border-b border-[#171916]/8 pb-2 font-serif-display text-xl font-medium text-[#171916]"
                  >
                    {ing}
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-[#171916]/75">
              {product.notes.base.description}
            </p>
          </div>
        </div>
      </section>

      {/* RECENTLY VIEWED */}
      {recentProducts.length > 0 && (
        <section className="mt-20 border-t border-[#171916]/12 pt-14">
          <h2 className="font-serif-display text-3xl font-semibold text-[#171916]">
            Recently Viewed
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
