import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';

interface SmartImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  accentColor?: string;
}

export function SmartImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  fallbackSubtitle,
  accentColor = '#123B32',
  ...rest
}: SmartImageProps) {
  const [errored, setErrored] = useState(false);

  if (!src || errored) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative flex flex-col items-center justify-center overflow-hidden p-6 text-center ${className}`}
        style={{
          background: `radial-gradient(circle at 30% 20%, rgba(198,164,108,0.22), transparent 55%), linear-gradient(155deg, ${accentColor} 0%, #171916 100%)`,
        }}
      >
        <div className="mb-3 flex h-12 w-12 items-center justify-center border border-[#C6A46C]/40 text-[#C6A46C]">
          <Sparkles className="h-5 w-5" />
        </div>
        <span className="font-serif-display text-lg tracking-wider text-[#F7F3EB]">
          {fallbackTitle || 'ÉLIXIR'}
        </span>
        {fallbackSubtitle && (
          <span className="mt-1 text-xs text-[#C6A46C]">{fallbackSubtitle}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
      {...rest}
    />
  );
}
