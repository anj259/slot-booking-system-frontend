import { useState } from 'react';
import { cn } from '@/src/utils/format';

export interface ServiceImageProps {
  src?: string;
  alt: string;
  category?: string;
  accentVariant?: 'indigo' | 'slate' | 'emerald' | 'amber';
  className?: string;
}

const variantBg: Record<NonNullable<ServiceImageProps['accentVariant']>, string> = {
  indigo: 'from-slate-900 via-indigo-950 to-slate-800',
  slate: 'from-slate-800 via-slate-700 to-slate-900',
  emerald: 'from-slate-900 via-emerald-950 to-slate-800',
  amber: 'from-slate-900 via-slate-800 to-indigo-950',
};

export function ServiceImage({
  src,
  alt,
  category = 'Advisory',
  accentVariant = 'indigo',
  className,
}: ServiceImageProps) {
  const [hasError, setHasError] = useState(false);

  if (src && !hasError) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={cn('w-full h-full object-cover', className)}
      />
    );
  }

  // Refined architectural SVG typographic cover fallback (Zero-Broken-Image Policy)
  return (
    <div
      className={cn(
        'relative w-full h-full bg-gradient-to-br overflow-hidden flex flex-col justify-between p-5 text-white',
        variantBg[accentVariant],
        className
      )}
      role="img"
      aria-label={alt}
    >
      <svg
        viewBox="0 0 400 300"
        fill="none"
        className="absolute inset-0 h-full w-full opacity-20"
        aria-hidden="true"
      >
        <defs>
          <pattern id="sg-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="currentColor" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill="url(#sg-grid)" />
        <rect x="210" y="36" width="144" height="190" rx="8" stroke="currentColor" strokeWidth="1" />
        <line x1="234" y1="84" x2="330" y2="84" stroke="currentColor" strokeWidth="1" />
        <line x1="234" y1="112" x2="310" y2="112" stroke="currentColor" strokeWidth="1" />
        <line x1="234" y1="140" x2="322" y2="140" stroke="currentColor" strokeWidth="1" />
        <circle cx="92" cy="212" r="56" stroke="currentColor" strokeWidth="0.9" />
      </svg>
      <span className="relative z-10 text-xs font-medium text-indigo-200 tracking-wide">
        {category}
      </span>
      <p className="relative z-10 font-display text-lg font-semibold leading-snug max-w-[85%]">
        {alt}
      </p>
    </div>
  );
}
