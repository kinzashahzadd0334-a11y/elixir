import React from 'react';
import { ArrowRight } from 'lucide-react';
import { IMAGES } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { FragmentRevealImage } from '../components/FragmentRevealImage';

export function AboutPage() {
  const { navigate } = useStore();

  return (
    <div className="pt-24 pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="border-b border-[#171916]/12 pb-10">
          <p className="text-xs tracking-[0.22em] text-[#123B32] uppercase">
            Maison ÉLIXIR
          </p>
          <h1 className="mt-3 max-w-3xl font-serif-display text-4xl leading-[1.08] font-semibold text-[#171916] text-balance sm:text-6xl">
            MORE THAN A FRAGRANCE. AN IDENTITY.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#171916]/80">
            Born from an obsession with botanical provenance and architectural glassware, ÉLIXIR
            composes high-concentration fragrances designed to evolve naturally with your skin over
            twelve hours.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="overflow-hidden border border-[#171916]/12 bg-[#171916] lg:col-span-7">
            <FragmentRevealImage
              src={IMAGES.atelier}
              alt="ÉLIXIR Perfumery Organ and Botanical Specimens"
              className="h-full w-full justify-between"
            />
          </div>

          <div className="flex flex-col justify-center space-y-6 lg:col-span-5">
            <div>
              <h2 className="font-serif-display text-2xl font-semibold text-[#123B32]">
                01. Botanical Provenance
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#171916]/80">
                We partner directly with heritage growers in Pampore, Isparta, Assam, and Calabria.
                Every harvest is cold-extracted or steam-distilled in small batches to protect the
                fragile top-note radiance lost in industrial manufacturing.
              </p>
            </div>
            <div>
              <h2 className="font-serif-display text-2xl font-semibold text-[#123B32]">
                02. Slow Maceration
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#171916]/80">
                Once blended with organic grain alcohol, our extraits rest up to 14 weeks in
                darkened emerald chambers before sub-zero filtration — giving Royal Oud and Midnight
                Amber their signature seamless trail.
              </p>
            </div>
            <div>
              <h2 className="font-serif-display text-2xl font-semibold text-[#123B32]">
                03. Architectural Flacons
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#171916]/80">
                Each bottle is sculpted from heavy optical crystal with brushed champagne-gold
                metallurgy and weighted magnetic or precision-fit caps built to endure on a
                dressing table for years.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-wrap items-center justify-between gap-6 border border-[#171916]/12 bg-[#123B32] p-8 text-[#F7F3EB] sm:p-12">
          <div>
            <p className="text-xs tracking-[0.2em] text-[#C6A46C] uppercase">
              Personalized Consultation
            </p>
            <h2 className="mt-2 font-serif-display text-3xl font-semibold">
              Find the Extrait Composed for You
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/finder')}
            className="flex items-center gap-2 bg-[#C6A46C] px-7 py-3.5 text-xs font-semibold tracking-[0.16em] text-[#171916] uppercase hover:bg-[#DFC89E]"
          >
            Launch Scent Finder
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
