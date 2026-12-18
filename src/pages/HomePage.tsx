import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Compass, Sparkles, Star } from 'lucide-react';
import { COLLECTIONS, IMAGES, SAMPLE_REVIEWS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { BottleViewer3D } from '../components/BottleViewer3D';
import { ProductCard } from '../components/ProductCard';
import { SmartImage } from '../components/SmartImage';
import { FragmentRevealImage } from '../components/FragmentRevealImage';
import { NewsletterSection } from '../components/Footer';

gsap.registerPlugin(ScrollTrigger);

const HERO_PARTICLES = [
  { top: '18%', left: '14%', delay: '0s', size: 4 },
  { top: '28%', left: '78%', delay: '1.4s', size: 5 },
  { top: '62%', left: '22%', delay: '2.8s', size: 3 },
  { top: '44%', left: '86%', delay: '0.8s', size: 4 },
  { top: '74%', left: '68%', delay: '3.6s', size: 5 },
  { top: '24%', left: '48%', delay: '2.1s', size: 3 },
];

export function HomePage() {
  const { products, navigate } = useStore();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroBgRef = useRef<HTMLDivElement | null>(null);

  const [showcaseIndex, setShowcaseIndex] = useState(0);
  const showcaseProducts = products.slice(0, 4);
  const active3DProduct = showcaseProducts[showcaseIndex] || products[0];

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches || !rootRef.current) return;

    const ctx = gsap.context(() => {
      // Automatic Hero Entrance
      gsap.from('.hero-reveal', {
        y: 28,
        opacity: 0,
        duration: 0.9,
        stagger: 0.12,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      if (heroBgRef.current) {
        gsap.fromTo(
          heroBgRef.current,
          { scale: 1.09 },
          { scale: 1.0, duration: 1.6, ease: 'power2.out' }
        );

        gsap.to(heroBgRef.current, {
          yPercent: 14,
          ease: 'none',
          scrollTrigger: {
            trigger: '.hero-section',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      // Batched collection card reveals (ScrollTrigger.batch)
      gsap.set('.collection-batch-card', { autoAlpha: 0, y: 20 });
      ScrollTrigger.batch('.collection-batch-card', {
        interval: 0.1,
        batchMax: 3,
        start: 'top 88%',
        onEnter: (batch) =>
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            stagger: 0.2,
            duration: 1,
            ease: 'sine.out',
            clearProps: 'transform',
            overwrite: true,
          }),
        onEnterBack: (batch) =>
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            stagger: 0.15,
            duration: 0.8,
            ease: 'sine.out',
            clearProps: 'transform',
            overwrite: true,
          }),
      });

      // Scroll-triggered reveals
      gsap.utils.toArray<HTMLElement>('.scroll-reveal-block').forEach((el) => {
        gsap.from(el, {
          y: 24,
          opacity: 0,
          duration: 0.75,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const featuredProducts = products.filter((p) => p.isBestSeller).slice(0, 4);

  return (
    <div ref={rootRef} className="overflow-x-hidden">
      {/* 1. CINEMATIC HERO SECTION */}
      <section className="hero-section relative flex min-h-[92vh] items-center justify-center overflow-hidden bg-[#123B32] pt-24 pb-20 text-[#F7F3EB]">
        {/* Parallax Campaign Image */}
        <div ref={heroBgRef} className="absolute inset-0 will-change-transform">
          <SmartImage
            src={IMAGES.hero}
            alt="ÉLIXIR faceted crystal perfume bottle on forest emerald marble"
            fallbackTitle="ÉLIXIR"
            accentColor="#123B32"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0C2923]/88 via-[#123B32]/58 to-[#171916]/65" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#171916]/85 via-transparent to-[#171916]/45" />
        </div>

        {/* Floating Champagne Botanical Dust Particles */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {HERO_PARTICLES.map((pt, idx) => (
            <span
              key={idx}
              className="particle-float absolute rounded-full bg-[#DFC89E]/70"
              style={{
                top: pt.top,
                left: pt.left,
                width: `${pt.size}px`,
                height: `${pt.size}px`,
                animationDelay: pt.delay,
              }}
            />
          ))}
        </div>

        {/* Hero Copy */}
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="hero-reveal text-xs tracking-[0.26em] text-[#C6A46C] uppercase">
              Maison ÉLIXIR · Haute Parfumerie
            </p>
            <h1 className="hero-reveal mt-4 font-serif-display text-5xl leading-[1.03] font-semibold tracking-tight text-balance sm:text-6xl lg:text-7xl">
              SCENT IS YOUR SIGNATURE.
            </h1>
            <p className="hero-reveal mt-5 max-w-xl text-base leading-relaxed text-[#F7F3EB]/85 sm:text-lg">
              Discover fragrances that leave an unforgettable impression.
            </p>

            <div className="hero-reveal mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="flex items-center gap-2 bg-[#C6A46C] px-7 py-3.5 text-xs font-semibold tracking-[0.16em] text-[#171916] uppercase transition-colors hover:bg-[#DFC89E]"
              >
                Explore Collection
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/finder')}
                className="flex items-center gap-2 border border-[#F7F3EB]/45 bg-[#171916]/35 px-7 py-3.5 text-xs font-medium tracking-[0.16em] text-[#F7F3EB] uppercase transition-colors hover:border-[#C6A46C] hover:text-[#C6A46C]"
              >
                <Compass className="h-4 w-4" />
                Discover Your Scent
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED COLLECTIONS */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="scroll-reveal-block mx-auto max-w-[560px] text-center">
          <p className="text-xs tracking-[0.22em] text-[#123B32] uppercase">
            Curated Olfactive Chapters
          </p>
          <h2 className="mt-2 font-serif-display text-[clamp(1.75rem,3.4vw,2.75rem)] font-normal tracking-[-0.02em] text-[#171916]">
            Featured Collections
          </h2>
          <p className="mt-3 text-[0.9rem] leading-[1.6] text-[#171916]/70">
            Explore six signature fragrance families distilled from rare botanical harvests and aged
            in darkened glass.
          </p>
          <button
            type="button"
            onClick={() => navigate('/collections')}
            className="mt-4 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#123B32] uppercase underline underline-offset-4 hover:text-[#C6A46C]"
          >
            View All Editions
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {COLLECTIONS.map((col) => (
            <article
              key={col.slug}
              className="collection-batch-card group relative flex flex-col overflow-hidden rounded-[5px] border border-[#171916]/10 bg-[#FAF7F2] will-change-transform"
            >
              <div className="relative aspect-video overflow-hidden rounded-t-[5px] bg-[#E8DFD1] will-change-transform">
                <SmartImage
                  src={col.image}
                  alt={col.title}
                  fallbackTitle={col.title}
                  accentColor={col.accentColor}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#171916]/70 via-transparent to-transparent" />
                <p className="absolute bottom-3 left-4 text-[11px] tracking-[0.18em] text-[#DFC89E] uppercase">
                  {col.tagline}
                </p>
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <h3 className="font-serif-display text-2xl font-semibold text-[#171916]">
                    {col.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#171916]/75">
                    {col.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigate('/shop', {
                      collection: col.slug,
                      family: col.familyFilter || 'All',
                    })
                  }
                  className="mt-5 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#123B32] uppercase transition-colors group-hover:text-[#C6A46C]"
                >
                  Explore
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 3. SIGNATURE CREATIONS & 3D FLACON STUDIO */}
      <section className="border-y border-[#171916]/10 bg-[#EFE8DB]/65 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="scroll-reveal-block flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs tracking-[0.22em] text-[#123B32] uppercase">
                House Best Sellers
              </p>
              <h2 className="mt-2 font-serif-display text-3xl font-semibold text-[#171916] sm:text-5xl">
                Signature Creations
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="border border-[#123B32] px-6 py-2.5 text-xs font-medium tracking-[0.14em] text-[#123B32] uppercase transition-colors hover:bg-[#123B32] hover:text-[#F7F3EB]"
            >
              Shop Full Catalog ({products.length})
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {/* Interactive 3D Flacon Studio */}
          {active3DProduct && (
            <div className="scroll-reveal-block mt-16 grid grid-cols-1 items-stretch border border-[#171916]/12 bg-[#FAF7F2] lg:grid-cols-12">
              <div className="min-h-[420px] lg:col-span-7 lg:min-h-[500px]">
                <BottleViewer3D
                  product={active3DProduct}
                  className="h-full min-h-[420px] w-full lg:min-h-[500px]"
                />
              </div>

              <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-5">
                <div>
                  <p className="text-xs tracking-[0.2em] text-[#123B32] uppercase">
                    3D Flacon Architecture
                  </p>
                  <h3 className="mt-2 font-serif-display text-3xl font-semibold text-[#171916]">
                    Inspect Every Facet
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#171916]/75">
                    Drag to rotate, zoom into the machined champagne-gold collar, lift the sculpted
                    cap, and switch between Atelier daylight and Nocturne mood lighting.
                  </p>

                  {/* Bottle Switcher */}
                  <div className="mt-6">
                    <p className="text-[11px] tracking-[0.14em] text-[#171916]/60 uppercase">
                      Select Flacon Specimen
                    </p>
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      {showcaseProducts.map((p, idx) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setShowcaseIndex(idx)}
                          className={`border px-3 py-2.5 text-left transition-colors ${
                            idx === showcaseIndex
                              ? 'border-[#123B32] bg-[#123B32] text-[#F7F3EB]'
                              : 'border-[#171916]/15 bg-[#F7F3EB] text-[#171916] hover:border-[#123B32]'
                          }`}
                        >
                          <span className="block font-serif-display text-base font-semibold">
                            {p.name}
                          </span>
                          <span className="block text-[11px] opacity-75">{p.family}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-8 border-t border-[#171916]/10 pt-5">
                  <div className="flex items-center justify-between text-xs text-[#171916]/70">
                    <span>{active3DProduct.concentration}</span>
                    <span>{active3DProduct.longevityHours}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${active3DProduct.slug}`)}
                    className="mt-4 flex w-full items-center justify-center gap-2 bg-[#123B32] py-3.5 text-xs font-medium tracking-[0.16em] text-[#F7F3EB] uppercase transition-colors hover:bg-[#0C2923]"
                  >
                    Explore {active3DProduct.name}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. LUXURY BRAND STORY */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        <div className="scroll-reveal-block grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          <div className="relative overflow-hidden border border-[#171916]/12 bg-[#171916] lg:col-span-6">
            <FragmentRevealImage
              src={IMAGES.atelier}
              alt="ÉLIXIR artisanal perfumery organ with botanical extracts and glass flacons"
              className="h-full w-full justify-between"
            />
          </div>

          <div className="flex flex-col justify-center lg:col-span-6 lg:pl-6">
            <p className="text-xs tracking-[0.22em] text-[#123B32] uppercase">
              Philosophy & Craftsmanship
            </p>
            <h2 className="mt-3 font-serif-display text-3xl leading-[1.1] font-semibold text-[#171916] text-balance sm:text-5xl">
              MORE THAN A FRAGRANCE. AN IDENTITY.
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-[#171916]/80 sm:text-base">
              At ÉLIXIR, perfumery is treated as quiet architecture. Every extrait begins with
              single-origin harvests — Pampore saffron, Kazanlak Damask rose, aged Assam agarwood,
              and cold-pressed Calabrian bergamot — macerated slowly in darkened vessels until the
              edges dissolve into silk.
            </p>
            <div className="mt-8 grid grid-cols-1 gap-5 border-t border-[#171916]/10 pt-6 sm:grid-cols-3">
              <div>
                <p className="font-serif-display text-2xl font-semibold text-[#123B32]">14 Weeks</p>
                <p className="mt-1 text-xs text-[#171916]/65">Cold vessel maceration</p>
              </div>
              <div>
                <p className="font-serif-display text-2xl font-semibold text-[#123B32]">
                  20%–28%
                </p>
                <p className="mt-1 text-xs text-[#171916]/65">Pure oil concentration</p>
              </div>
              <div>
                <p className="font-serif-display text-2xl font-semibold text-[#123B32]">
                  Refillable
                </p>
                <p className="mt-1 text-xs text-[#171916]/65">Heavy faceted crystal</p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="border border-[#171916] px-6 py-3 text-xs font-semibold tracking-[0.15em] text-[#171916] uppercase transition-colors hover:bg-[#171916] hover:text-[#F7F3EB]"
              >
                Read Atelier Story
              </button>
              <button
                type="button"
                onClick={() => navigate('/finder')}
                className="flex items-center gap-2 bg-[#123B32] px-6 py-3 text-xs font-semibold tracking-[0.15em] text-[#F7F3EB] uppercase transition-colors hover:bg-[#0C2923]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#C6A46C]" />
                Take Scent Consultation
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. SAMPLE CUSTOMER REVIEWS */}
      <section className="border-t border-[#171916]/10 bg-[#FAF7F2] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="scroll-reveal-block flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs tracking-[0.22em] text-[#123B32] uppercase">
                Client Impressions
              </p>
              <h2 className="mt-2 font-serif-display text-3xl font-semibold text-[#171916] sm:text-4xl">
                Worn & Remembered
              </h2>
            </div>
            <p className="text-xs text-[#171916]/60">
              Illustrative sample reviews shown prior to live store launch
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {SAMPLE_REVIEWS.map((rev) => (
              <article
                key={rev.id}
                className="scroll-reveal-block flex flex-col justify-between border border-[#171916]/10 bg-[#F7F3EB] p-6"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#171916]/60">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="h-3.5 w-3.5 fill-[#C6A46C] text-[#C6A46C]"
                        />
                      ))}
                    </div>
                    <span>Sample Review</span>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#171916]/85">
                    “{rev.comment}”
                  </p>
                </div>

                <div className="mt-6 border-t border-[#171916]/10 pt-4">
                  <p className="font-serif-display text-lg font-semibold text-[#171916]">
                    {rev.customerName} · {rev.city}
                  </p>
                  <div className="mt-1 flex items-center justify-between text-xs text-[#171916]/60">
                    <button
                      type="button"
                      onClick={() => navigate(`/product/${rev.productSlug}`)}
                      className="font-medium text-[#123B32] underline underline-offset-2"
                    >
                      {rev.productName}
                    </button>
                    <span>{rev.date}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. NEWSLETTER */}
      <NewsletterSection />
    </div>
  );
}
