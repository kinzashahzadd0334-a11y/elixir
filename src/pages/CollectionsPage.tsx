import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';
import { COLLECTIONS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { SmartImage } from '../components/SmartImage';

gsap.registerPlugin(ScrollTrigger);

export function CollectionsPage() {
  const { products, navigate } = useStore();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches || !containerRef.current) return;

    const ctx = gsap.context(() => {
      gsap.set('.collection-page-card', { autoAlpha: 0, y: 20 });

      ScrollTrigger.batch('.collection-page-card', {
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
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="mx-auto max-w-6xl px-4 pt-28 pb-20 sm:px-6 lg:px-8">
      <div className="mx-auto mb-10 max-w-[560px] text-center">
        <p className="text-xs tracking-[0.22em] text-[#123B32] uppercase">
          Maison ÉLIXIR
        </p>
        <h1 className="mt-2 font-serif-display text-[clamp(1.75rem,3.4vw,2.75rem)] font-normal tracking-[-0.02em] text-[#171916]">
          Curated Fragrance Collections
        </h1>
        <p className="mt-3 text-[0.9rem] leading-[1.55] text-[#171916]/75">
          Six distinct olfactive territories — from aged Assam oud and dark Damask rose to crisp
          white tea extraits.
        </p>
      </div>

      {/* 16:9 Quick Visual Gallery Strip with ScrollTrigger.batch */}
      <div className="mb-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {COLLECTIONS.map((col) => (
          <button
            key={`thumb-${col.slug}`}
            type="button"
            onClick={() =>
              navigate('/shop', {
                collection: col.slug,
                family: col.familyFilter || 'All',
              })
            }
            className="collection-page-card group relative overflow-hidden rounded-[5px] bg-[#E8DFD1] text-left will-change-transform"
          >
            <div className="aspect-video w-full overflow-hidden">
              <SmartImage
                src={col.image}
                alt={col.title}
                fallbackTitle={col.title}
                accentColor={col.accentColor}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>
            <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#171916]/80 via-[#171916]/15 to-transparent p-4">
              <span className="text-[10px] tracking-[0.18em] text-[#DFC89E] uppercase">
                {col.tagline}
              </span>
              <span className="mt-0.5 font-serif-display text-xl font-medium text-[#F7F3EB]">
                {col.title}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Detailed Editorial Chapters */}
      <div className="space-y-12 border-t border-[#171916]/10 pt-12">
        {COLLECTIONS.map((col, idx) => {
          const matching = products.filter(
            (p) => p.collection === col.slug || (col.familyFilter && p.family === col.familyFilter)
          );
          const isEven = idx % 2 === 0;

          return (
            <article
              key={col.slug}
              className="collection-page-card grid grid-cols-1 items-stretch overflow-hidden rounded-[5px] border border-[#171916]/12 bg-[#FAF7F2] will-change-transform lg:grid-cols-12"
            >
              <div
                className={`relative aspect-video overflow-hidden bg-[#E8DFD1] lg:col-span-6 lg:aspect-auto lg:min-h-[340px] ${
                  isEven ? '' : 'lg:order-2'
                }`}
              >
                <SmartImage
                  src={col.image}
                  alt={col.title}
                  fallbackTitle={col.title}
                  accentColor={col.accentColor}
                  className="h-full w-full object-cover"
                />
              </div>

              <div
                className={`flex flex-col justify-between p-8 sm:p-10 lg:col-span-6 ${
                  isEven ? '' : 'lg:order-1'
                }`}
              >
                <div>
                  <p className="text-xs tracking-[0.2em] text-[#C6A46C] uppercase">
                    0{idx + 1}. {col.tagline}
                  </p>
                  <h2 className="mt-3 font-serif-display text-3xl font-semibold text-[#171916] sm:text-4xl">
                    {col.title}
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-[#171916]/80">
                    {col.description}
                  </p>

                  {matching.length > 0 && (
                    <div className="mt-6 border-t border-[#171916]/10 pt-5">
                      <p className="text-[11px] tracking-[0.16em] text-[#171916]/55 uppercase">
                        Featured in this Collection
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-3">
                        {matching.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => navigate(`/product/${m.slug}`)}
                            className="border border-[#171916]/15 bg-[#F7F3EB] px-3 py-1.5 text-xs font-medium text-[#171916] transition-colors hover:border-[#123B32] hover:text-[#123B32]"
                          >
                            {m.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-8">
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/shop', {
                        collection: col.slug,
                        family: col.familyFilter || 'All',
                      })
                    }
                    className="inline-flex items-center gap-2 bg-[#123B32] px-6 py-3 text-xs font-medium tracking-[0.16em] text-[#F7F3EB] uppercase transition-colors hover:bg-[#0C2923]"
                  >
                    Explore {col.title}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
