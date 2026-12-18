import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SmartImage } from './SmartImage';

interface FragmentRevealImageProps {
  src: string;
  alt: string;
  className?: string;
  rows?: number;
  cols?: number;
  defaultType?: number;
}

const PATTERNS: { type: number; symbol: string; label: string }[] = [
  { type: 13, symbol: '⇒⊚⇐', label: 'Center Implode' },
  { type: 0, symbol: '↓', label: 'Top to Bottom' },
  { type: 1, symbol: '→', label: 'Left to Right' },
  { type: 2, symbol: '⚅', label: 'Random' },
  { type: 3, symbol: '↖', label: 'Bottom-Right to Top-Left' },
  { type: 4, symbol: '↘', label: 'Top-Left to Bottom-Right' },
  { type: 5, symbol: '↗', label: 'Bottom-Left to Top-Right' },
  { type: 6, symbol: '↙', label: 'Top-Right to Bottom-Left' },
  { type: 7, symbol: '↖↘', label: 'Diagonal Split Out' },
  { type: 8, symbol: '↘↖', label: 'Diagonal Split In' },
  { type: 9, symbol: '◈', label: 'Wave Ripple' },
  { type: 10, symbol: '↙↗', label: 'Cross Split Out' },
  { type: 11, symbol: '↗↙', label: 'Cross Split In' },
  { type: 12, symbol: '⇐⊚⇒', label: 'Center Explode' },
];

function computeDelayFactor(
  type: number,
  i: number,
  j: number,
  rows: number,
  cols: number,
  randomGrid: number[][]
): number {
  const x = cols - 1;
  const y = rows - 1;
  switch (type) {
    case 0:
      return i * 2;
    case 1:
      return j * 2;
    case 2:
      return randomGrid[i]?.[j] ?? 0;
    case 3:
      return x + y - (j + i);
    case 4:
      return i + j;
    case 5:
      return x - i + j;
    case 6:
      return i + (y - j);
    case 7:
      return Math.abs((x + y) / 2 - (j + i));
    case 8:
      return (x + y) / 2 - Math.abs((x + y) / 2 - (j + i));
    case 9:
      return (x + y) / 2 - Math.abs((x + y) / 2 - (j + i)) * Math.cos(i + j);
    case 10:
      return Math.abs((x + y) / 2 - (x - j + i));
    case 11:
      return Math.abs((x + y) / 2 - Math.abs((x + y) / 2 - (x - j + i)));
    case 12:
      return Math.abs(x / 2 - j) + Math.abs(y / 2 - i);
    case 13:
    default:
      return x / 2 - Math.abs(x / 2 - j) + (x / 2 - Math.abs(y / 2 - i));
  }
}

export function FragmentRevealImage({
  src,
  alt,
  className = '',
  rows = 9,
  cols = 13,
  defaultType = 13,
}: FragmentRevealImageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeType, setActiveType] = useState<number>(defaultType);
  const [runKey, setRunKey] = useState<number>(0);
  const [hasTriggered, setHasTriggered] = useState<boolean>(false);
  const [settled, setSettled] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const durationMs = 1800;
  const delayDeltaMs = 55;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    if (mq.matches) {
      setHasTriggered(true);
      setSettled(true);
    }
  }, []);

  // Automatically trigger when scrolled into view
  useEffect(() => {
    if (reducedMotion || hasTriggered) return;
    const node = containerRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setHasTriggered(true);
          setRunKey((k) => k + 1);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [reducedMotion, hasTriggered]);

  const randomGrid = useMemo(() => {
    const maxVal = rows - 1 + (cols - 1);
    return Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => Math.floor(Math.random() * (maxVal + 1)))
    );
  }, [rows, cols, runKey]);

  const tiles = useMemo(() => {
    const list: {
      key: string;
      i: number;
      j: number;
      delayMs: number;
      rotX: string;
      rotY: string;
    }[] = [];

    let maxDelay = 0;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const factor = Math.max(0, computeDelayFactor(activeType, i, j, rows, cols, randomGrid));
        const delayMs = Math.round(factor * delayDeltaMs);
        if (delayMs > maxDelay) maxDelay = delayMs;
        const isOdd = (i + j) % 2 === 0;
        list.push({
          key: `${runKey}-${i}-${j}`,
          i,
          j,
          delayMs,
          rotX: `rotateX(${isOdd ? -180 : 0}deg)`,
          rotY: `rotateY(${isOdd ? 0 : -180}deg)`,
        });
      }
    }
    return { list, totalDuration: durationMs + maxDelay };
  }, [activeType, rows, cols, randomGrid, runKey]);

  useEffect(() => {
    if (!hasTriggered || reducedMotion) return;
    setSettled(false);
    const timer = window.setTimeout(() => {
      setSettled(true);
    }, tiles.totalDuration + 60);
    return () => window.clearTimeout(timer);
  }, [hasTriggered, reducedMotion, tiles.totalDuration, runKey]);

  const replayNextPattern = useCallback(() => {
    if (reducedMotion) return;
    const currentIndex = PATTERNS.findIndex((p) => p.type === activeType);
    const nextPattern = PATTERNS[(currentIndex + 1) % PATTERNS.length];
    setActiveType(nextPattern.type);
    setHasTriggered(true);
    setSettled(false);
    setRunKey((k) => k + 1);
  }, [activeType, reducedMotion]);

  return (
    <div
      ref={containerRef}
      onClick={replayNextPattern}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          replayNextPattern();
        }
      }}
      aria-label={`${alt} — click to replay 3D tile reveal`}
      className={`relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-[#171916] select-none ${
        hasTriggered ? 'elixir-fragment-revealed' : 'elixir-fragment-hatched'
      } ${className}`}
      style={{ perspective: '1100px' }}
    >
      {/* Base image visible when settled or under reduced motion */}
      <SmartImage
        src={src}
        alt={alt}
        fallbackTitle="Atelier ÉLIXIR"
        className={`h-full w-full object-cover transition-opacity duration-200 ${
          reducedMotion || settled ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Animated 3D Fragment Grid */}
      {!reducedMotion && hasTriggered && !settled && (
        <div
          key={runKey}
          aria-hidden="true"
          className="absolute inset-0 flex flex-wrap content-start"
        >
          {tiles.list.map((tile) => (
            <div
              key={tile.key}
              className="elixir-fragment-tile"
              style={
                {
                  width: `${100 / cols}%`,
                  height: `${100 / rows}%`,
                  backgroundImage: `url("${src}")`,
                  backgroundSize: `${cols * 100}% ${rows * 100}%`,
                  backgroundPosition: `${(tile.j / (cols - 1)) * 100}% ${
                    (tile.i / (rows - 1)) * 100
                  }%`,
                  backgroundRepeat: 'no-repeat',
                  '--rotateX': tile.rotX,
                  '--rotateY': tile.rotY,
                  '--delay': `${tile.delayMs}ms`,
                  '--duration': `${durationMs}ms`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
