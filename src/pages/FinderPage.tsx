import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, RotateCcw, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  FinderPreferences,
  FragranceFamily,
  IntensityLevel,
  OccasionType,
  ScentProfile,
} from '../types/elixir';
import { recommendFragrances } from '../utils/recommendations';
import { formatPKR, getSizePrices } from '../utils/currency';
import { SmartImage } from '../components/SmartImage';

const INITIAL_PREFS: FinderPreferences = {
  family: 'Oud',
  scentProfile: 'Woody',
  occasion: 'Special',
  intensity: 'Bold',
  budget: '16000-24000',
};

export function FinderPage() {
  const { products, addToCart, navigate } = useStore();
  const [step, setStep] = useState(1);
  const [prefs, setPrefs] = useState<FinderPreferences>(INITIAL_PREFS);
  const [showResults, setShowResults] = useState(false);

  const recommendations = useMemo(
    () => recommendFragrances(products, prefs),
    [products, prefs]
  );

  const handleRestart = () => {
    setPrefs(INITIAL_PREFS);
    setStep(1);
    setShowResults(false);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pt-28 pb-24 sm:px-6 lg:px-8">
      <div className="border-b border-[#171916]/12 pb-8 text-center">
        <p className="text-xs tracking-[0.22em] text-[#123B32] uppercase">
          Rule-Based Atelier Consultation
        </p>
        <h1 className="mt-2 font-serif-display text-4xl font-semibold text-[#171916] sm:text-5xl">
          Discover Your Signature Scent
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-[#171916]/75">
          Answer five concise questions. Our transparent matching engine scores every creation in
          the live ÉLIXIR catalog against your preferences.
        </p>
      </div>

      {!showResults ? (
        <div className="mt-10 border border-[#171916]/12 bg-[#FAF7F2] p-6 sm:p-10">
          {/* Progress */}
          <div className="flex items-center justify-between text-xs text-[#171916]/65">
            <span className="tabular-nums font-medium">Question {step} of 5</span>
            <span>Transparent Catalog Matching</span>
          </div>
          <div className="mt-2.5 h-1 w-full bg-[#171916]/10">
            <div
              className="h-full bg-[#123B32] transition-all duration-300"
              style={{ width: `${(step / 5) * 100}%` }}
            />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.22 }}
              className="mt-8"
            >
              {step === 1 && (
                <div>
                  <h2 className="font-serif-display text-3xl font-semibold text-[#171916]">
                    1. Which fragrance family do you prefer?
                  </h2>
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {(
                      [
                        { value: 'Oud', desc: 'Smoky agarwood, saffron & royal resin' },
                        { value: 'Floral', desc: 'Damask rose, jasmine sambac & iris' },
                        { value: 'Woody', desc: 'Atlas cedar, sandalwood & dry vetiver' },
                        { value: 'Fresh', desc: 'Bergamot, white tea & mineral clarity' },
                        { value: 'Amber', desc: 'Molten labdanum, vanilla & warm spice' },
                        { value: 'Any', desc: 'Open to all olfactive families' },
                      ] as { value: FragranceFamily | 'Any'; desc: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPrefs((p) => ({ ...p, family: opt.value }))}
                        className={`border p-4 text-left transition-colors ${
                          prefs.family === opt.value
                            ? 'border-[#123B32] bg-[#123B32] text-[#F7F3EB]'
                            : 'border-[#171916]/15 bg-[#F7F3EB] hover:border-[#123B32]'
                        }`}
                      >
                        <span className="block font-serif-display text-xl font-semibold">
                          {opt.value}
                        </span>
                        <span className="mt-1 block text-xs opacity-75">{opt.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <h2 className="font-serif-display text-3xl font-semibold text-[#171916]">
                    2. Do you prefer fresh, sweet, woody, floral, or spicy scents?
                  </h2>
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-5">
                    {(['Fresh', 'Sweet', 'Woody', 'Floral', 'Spicy'] as ScentProfile[]).map(
                      (prof) => (
                        <button
                          key={prof}
                          type="button"
                          onClick={() => setPrefs((p) => ({ ...p, scentProfile: prof }))}
                          className={`border p-4 text-center transition-colors ${
                            prefs.scentProfile === prof
                              ? 'border-[#123B32] bg-[#123B32] text-[#F7F3EB]'
                              : 'border-[#171916]/15 bg-[#F7F3EB] hover:border-[#123B32]'
                          }`}
                        >
                          <span className="font-serif-display text-xl font-semibold">{prof}</span>
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <h2 className="font-serif-display text-3xl font-semibold text-[#171916]">
                    3. Is the fragrance for everyday wear or special occasions?
                  </h2>
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {(
                      [
                        {
                          value: 'Everyday',
                          label: 'Everyday Wear',
                          desc: 'Refined, effortless presence for work and daytime',
                        },
                        {
                          value: 'Special',
                          label: 'Special Occasions',
                          desc: 'Memorable evening statement with rich trail',
                        },
                        {
                          value: 'Versatile',
                          label: 'Both / Versatile',
                          desc: 'Transitions seamlessly from afternoon to gala',
                        },
                      ] as { value: OccasionType; label: string; desc: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPrefs((p) => ({ ...p, occasion: opt.value }))}
                        className={`border p-5 text-left transition-colors ${
                          prefs.occasion === opt.value
                            ? 'border-[#123B32] bg-[#123B32] text-[#F7F3EB]'
                            : 'border-[#171916]/15 bg-[#F7F3EB] hover:border-[#123B32]'
                        }`}
                      >
                        <span className="block font-serif-display text-xl font-semibold">
                          {opt.label}
                        </span>
                        <span className="mt-1 block text-xs opacity-75">{opt.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div>
                  <h2 className="font-serif-display text-3xl font-semibold text-[#171916]">
                    4. Which intensity do you prefer?
                  </h2>
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {(
                      [
                        {
                          value: 'Subtle',
                          label: 'Subtle & Intimate',
                          desc: 'Soft personal aura, close-to-skin warmth',
                        },
                        {
                          value: 'Balanced',
                          label: 'Balanced & Radiant',
                          desc: 'Distinct presence that never overwhelms a room',
                        },
                        {
                          value: 'Bold',
                          label: 'Bold & Extrait',
                          desc: 'Commanding longevity and enveloping sillage',
                        },
                      ] as { value: IntensityLevel; label: string; desc: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPrefs((p) => ({ ...p, intensity: opt.value }))}
                        className={`border p-5 text-left transition-colors ${
                          prefs.intensity === opt.value
                            ? 'border-[#123B32] bg-[#123B32] text-[#F7F3EB]'
                            : 'border-[#171916]/15 bg-[#F7F3EB] hover:border-[#123B32]'
                        }`}
                      >
                        <span className="block font-serif-display text-xl font-semibold">
                          {opt.label}
                        </span>
                        <span className="mt-1 block text-xs opacity-75">{opt.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 5 && (
                <div>
                  <h2 className="font-serif-display text-3xl font-semibold text-[#171916]">
                    5. What is your preferred budget?
                  </h2>
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {(
                      [
                        {
                          value: 'under-16000',
                          label: 'Under PKR 16,000',
                          desc: 'Ideal for 30ml travel flacons and fresh EDPs',
                        },
                        {
                          value: '16000-24000',
                          label: 'PKR 16,000 – 24,000',
                          desc: 'Core 50ml signature extraits and florals',
                        },
                        {
                          value: 'over-24000',
                          label: 'PKR 24,000+ Collector',
                          desc: 'Full 100ml editions and rare aged ouds',
                        },
                      ] as { value: FinderPreferences['budget']; label: string; desc: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPrefs((p) => ({ ...p, budget: opt.value }))}
                        className={`border p-5 text-left transition-colors ${
                          prefs.budget === opt.value
                            ? 'border-[#123B32] bg-[#123B32] text-[#F7F3EB]'
                            : 'border-[#171916]/15 bg-[#F7F3EB] hover:border-[#123B32]'
                        }`}
                      >
                        <span className="block font-serif-display text-xl font-semibold">
                          {opt.label}
                        </span>
                        <span className="mt-1 block text-xs opacity-75">{opt.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Navigation controls */}
          <div className="mt-10 flex items-center justify-between border-t border-[#171916]/10 pt-6">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="flex items-center gap-2 border border-[#171916]/20 px-5 py-2.5 text-xs font-medium uppercase disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Previous
            </button>

            {step < 5 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="flex items-center gap-2 bg-[#123B32] px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#F7F3EB] uppercase hover:bg-[#0C2923]"
              >
                Continue
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowResults(true)}
                className="flex items-center gap-2 bg-[#C6A46C] px-7 py-3 text-xs font-semibold tracking-[0.14em] text-[#171916] uppercase hover:bg-[#DFC89E]"
              >
                Reveal Matches
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-10"
        >
          <div className="flex flex-col justify-between gap-4 border border-[#171916]/10 bg-[#FAF7F2] p-6 sm:flex-row sm:items-center">
            <div className="text-xs text-[#171916]/75">
              <span className="font-semibold text-[#123B32] uppercase">Your Profile:</span>{' '}
              {prefs.family} Family · {prefs.scentProfile} Accord · {prefs.occasion} ·{' '}
              {prefs.intensity} Intensity
            </div>
            <button
              type="button"
              onClick={handleRestart}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#123B32] uppercase underline underline-offset-4"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retake Consultation
            </button>
          </div>

          <div className="mt-8 space-y-6">
            {recommendations.map((rec, idx) => {
              const price = getSizePrices(rec.product, rec.recommendedSize).discounted;
              return (
                <article
                  key={rec.product.id}
                  className="grid grid-cols-1 border border-[#171916]/12 bg-[#FAF7F2] md:grid-cols-12"
                >
                  <div className="aspect-[4/3] bg-[#E8DFD1] md:col-span-4 md:aspect-auto">
                    <SmartImage
                      src={rec.product.images[0]}
                      alt={rec.product.name}
                      fallbackTitle={rec.product.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-8">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#123B32]">
                        <span className="font-semibold tracking-[0.14em] uppercase">
                          {idx === 0 ? 'Primary Match' : `Match Option ${idx + 1}`} ·{' '}
                          {rec.product.family}
                        </span>
                        <span className="tabular-nums font-medium">
                          Recommended Size: {rec.recommendedSize} ({formatPKR(price)})
                        </span>
                      </div>

                      <h2 className="mt-2 font-serif-display text-3xl font-semibold text-[#171916]">
                        {rec.product.name}
                      </h2>
                      <p className="mt-1 text-xs text-[#171916]/65">{rec.product.subtitle}</p>

                      <ul className="mt-4 space-y-1.5">
                        {rec.reasons.map((reason, rIdx) => (
                          <li
                            key={rIdx}
                            className="flex items-start gap-2 text-xs leading-relaxed text-[#171916]/80"
                          >
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#123B32]" />
                            <span>{reason}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-3 border-t border-[#171916]/10 pt-5">
                      <button
                        type="button"
                        onClick={() =>
                          addToCart(rec.product.id, rec.recommendedSize, 1, true)
                        }
                        className="flex items-center gap-2 bg-[#123B32] px-5 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#F7F3EB] uppercase hover:bg-[#0C2923]"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        Add {rec.recommendedSize} to Bag
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${rec.product.slug}`)}
                        className="border border-[#171916]/25 px-5 py-2.5 text-xs font-medium tracking-[0.14em] uppercase hover:border-[#123B32]"
                      >
                        View Notes & 3D Flacon
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </motion.div>
      )}
    </div>
  );
}
