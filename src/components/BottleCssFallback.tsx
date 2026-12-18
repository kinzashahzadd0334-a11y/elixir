import React, { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { Product } from '../types/elixir';

interface BottleCssFallbackProps {
  product: Product;
  capOpen?: boolean;
  onToggleCap?: () => void;
  lightingMood?: 'atelier' | 'nocturne';
}

export function BottleCssFallback({
  product,
  capOpen = false,
  onToggleCap,
  lightingMood = 'atelier',
}: BottleCssFallbackProps) {
  const [angle, setAngle] = useState(0);
  const { bottle3D } = product;
  const isNocturne = lightingMood === 'nocturne';

  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden select-none transition-colors duration-500 ${
        isNocturne ? 'bg-[#0E1E1A]' : 'bg-[#EFE8DB]'
      }`}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isNocturne
            ? 'radial-gradient(circle at 50% 42%, rgba(198,164,108,0.18), transparent 62%)'
            : 'radial-gradient(circle at 50% 42%, rgba(255,255,255,0.65), transparent 65%)',
        }}
      />

      <div
        className="relative flex flex-col items-center transition-transform duration-500 ease-out"
        style={{
          transform: `perspective(900px) rotateY(${angle}deg)`,
        }}
      >
        {/* Cap */}
        <div
          className="relative z-20 flex flex-col items-center transition-transform duration-500 ease-out"
          style={{
            transform: capOpen ? 'translateY(-28px)' : 'translateY(0px)',
          }}
        >
          <div
            className="h-12 w-14 border border-[#DFC89E]/60 shadow-lg"
            style={{
              background:
                'linear-gradient(90deg, #8B6D3E 0%, #DFC89E 35%, #C6A46C 62%, #7D6035 100%)',
              borderRadius: bottle3D.capStyle === 'faceted' ? '4px' : '2px',
            }}
          />
          <div
            className="h-2.5 w-11 border-x border-[#DFC89E]/40"
            style={{
              background: 'linear-gradient(90deg, #745931, #D2B47C, #6A502B)',
            }}
          />
        </div>

        {/* Atomizer nozzle visible when cap lifted */}
        <div
          className={`z-10 -mt-1 flex flex-col items-center transition-opacity duration-300 ${
            capOpen ? 'opacity-100' : 'opacity-60'
          }`}
        >
          <div
            className="h-4 w-7"
            style={{
              background: 'linear-gradient(90deg, #8E7042, #E6D0A3, #8E7042)',
            }}
          />
        </div>

        {/* Glass Body */}
        <div
          className="relative z-10 flex h-52 w-40 flex-col items-center justify-center overflow-hidden border border-white/60 shadow-2xl"
          style={{
            borderRadius:
              bottle3D.silhouette === 'apothecary'
                ? '16px 16px 8px 8px'
                : bottle3D.silhouette === 'faceted'
                ? '10px'
                : '4px',
            background:
              'linear-gradient(135deg, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.12) 48%, rgba(255,255,255,0.34) 100%)',
          }}
        >
          {/* Inner Liquid */}
          <div
            className="absolute inset-x-2.5 bottom-3 top-6 opacity-85"
            style={{
              background: `linear-gradient(180deg, ${bottle3D.liquidColor}CC 0%, ${bottle3D.liquidColor} 100%)`,
              borderRadius: '2px',
            }}
          />

          {/* Dip tube */}
          <div className="pointer-events-none absolute top-0 bottom-3 left-1/2 w-[1.5px] -translate-x-1/2 bg-white/45" />

          {/* Specular glass reflection */}
          <div className="pointer-events-none absolute inset-y-2 left-3 w-3 bg-gradient-to-r from-white/55 to-transparent" />

          {/* Plaque */}
          <div
            className={`relative z-10 flex w-28 flex-col items-center border px-2 py-3.5 text-center shadow-md ${
              bottle3D.labelTone === 'obsidian'
                ? 'border-[#C6A46C]/60 bg-[#171916] text-[#F7F3EB]'
                : bottle3D.labelTone === 'emerald'
                ? 'border-[#C6A46C]/60 bg-[#123B32] text-[#F7F3EB]'
                : 'border-[#C6A46C]/50 bg-[#F7F3EB] text-[#171916]'
            }`}
          >
            <span className="font-serif-display text-xs tracking-[0.28em] text-[#C6A46C]">
              ÉLIXIR
            </span>
            <div className="my-1.5 h-px w-8 bg-[#C6A46C]/50" />
            <span className="font-serif-display text-sm font-semibold leading-tight">
              {product.name}
            </span>
            <span className="mt-1 text-[9px] tracking-[0.16em] opacity-70 uppercase">
              Extrait
            </span>
          </div>
        </div>

        {/* Plinth */}
        <div
          className="mt-2 h-3.5 w-48 rounded-full opacity-40 blur-sm"
          style={{
            background: 'radial-gradient(circle, #171916 0%, transparent 72%)',
          }}
        />
      </div>

      {/* Minimal rotation controls for CSS fallback */}
      <div className="mt-5 flex items-center gap-3">
        <button
          type="button"
          onClick={() => setAngle((a) => (a - 25 < -45 ? 0 : a - 25))}
          className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs transition-colors ${
            isNocturne
              ? 'border-[#C6A46C]/40 text-[#F7F3EB] hover:bg-[#123B32]'
              : 'border-[#171916]/20 text-[#171916] hover:bg-[#E8DFD1]'
          }`}
        >
          <RotateCw className="h-3.5 w-3.5" />
          Tilt Angle
        </button>
        {onToggleCap && (
          <button
            type="button"
            onClick={onToggleCap}
            className={`border px-3 py-1.5 text-xs transition-colors ${
              isNocturne
                ? 'border-[#C6A46C]/40 text-[#F7F3EB] hover:bg-[#123B32]'
                : 'border-[#171916]/20 text-[#171916] hover:bg-[#E8DFD1]'
            }`}
          >
            {capOpen ? 'Close Cap' : 'Lift Cap'}
          </button>
        )}
      </div>
    </div>
  );
}
