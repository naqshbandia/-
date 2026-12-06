import React from 'react';
import {
  KDF_BRAND_IDENTITY,
  KDF_BRAND_STYLES,
  KDF_ICON_AND_LOGO_GUIDELINES,
} from './brandKit';

interface BrandEmblemProps {
  size?: 'sm' | 'md' | 'lg';
  framed?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandEmblemProps['size']>, string> = {
  sm: 'w-7 h-7 rounded-lg',
  md: 'w-11 h-11 rounded-xl',
  lg: 'w-16 h-16 rounded-2xl',
};

/**
 * Standardized Chocolate Brown + Gold Brand Emblem following official clear-space,
 * sizing, and Royal/Light Gold (#D4AF37 / #E8C76A) framing over Deep Chocolate (#2C1A12).
 */
export const BrandEmblem: React.FC<BrandEmblemProps> = ({
  size = 'md',
  framed = true,
  className = '',
}) => {
  const baseUrl = import.meta.env.BASE_URL || '/';
  const src = `${baseUrl}${KDF_ICON_AND_LOGO_GUIDELINES.officialAssets.primaryEmblemWebp}?v=6`;

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden ${
        framed ? KDF_BRAND_STYLES.chocolateLogoFrame : ''
      } ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src={src}
        alt={KDF_BRAND_IDENTITY.nameUrdu}
        className="w-full h-full object-cover rounded-[inherit] bg-[#2C1A12]"
        decoding="async"
      />
    </span>
  );
};

interface BrandChocolateIconBadgeProps {
  variant?: 'chocolate' | 'gold';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  children: React.ReactNode;
}

const ICON_BADGE_SIZES: Record<NonNullable<BrandChocolateIconBadgeProps['size']>, string> = {
  sm: 'w-8 h-8 rounded-lg',
  md: 'w-10 h-10 rounded-xl',
  lg: 'w-12 h-12 rounded-2xl',
};

/**
 * Reusable Chocolate Brown + Gold Icon Medallion enforcing consistent stroke & palette rules.
 */
export const BrandChocolateIconBadge: React.FC<BrandChocolateIconBadgeProps> = ({
  variant = 'chocolate',
  size = 'md',
  className = '',
  children,
}) => (
  <span
    className={`inline-flex items-center justify-center shrink-0 ${
      variant === 'gold'
        ? 'bg-gradient-to-br from-[#E8C76A] via-[#D4AF37] to-[#9E781F] text-[#2C1A12] border border-[#FFFBF4]/55 shadow-sm'
        : KDF_BRAND_STYLES.chocolateIconBadge
    } ${ICON_BADGE_SIZES[size]} ${className}`}
  >
    {children}
  </span>
);

export const BrandGoldenIconBadge = BrandChocolateIconBadge;
export const BrandMehndiIconBadge = BrandChocolateIconBadge;

/**
 * Reusable Islamic Architectural Eight-Pointed Star (Rub el Hizb) Ornament
 * in Royal Gold (#D4AF37), Light Gold (#E8C76A), and Deep Chocolate (#2C1A12).
 */
export const BrandStarOrnament: React.FC<{ className?: string }> = ({
  className = 'w-5 h-5',
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect
      x="6"
      y="6"
      width="20"
      height="20"
      rx="1.5"
      stroke="#D4AF37"
      strokeWidth="1.5"
    />
    <rect
      x="6"
      y="6"
      width="20"
      height="20"
      rx="1.5"
      transform="rotate(45 16 16)"
      stroke="#E8C76A"
      strokeWidth="1.5"
    />
    <circle cx="16" cy="16" r="4" stroke="#9E781F" strokeWidth="1.4" />
    <circle cx="16" cy="16" r="1.5" fill="#E8C76A" />
  </svg>
);

/**
 * Traditional Islamic Architectural Hairline Divider with centered Gold medallion.
 */
export const BrandGeometricDivider: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <div
    className={`flex items-center gap-3 w-full select-none ${className}`}
    aria-hidden="true"
  >
    <span className="flex-1 h-px bg-gradient-to-r from-transparent via-[#D4AF37]/75 to-[#E8C76A]" />
    <BrandStarOrnament className="w-4 h-4 shrink-0" />
    <span className="flex-1 h-px bg-gradient-to-l from-transparent via-[#D4AF37]/75 to-[#E8C76A]" />
  </div>
);

interface BrandArchitecturalCardProps {
  variant?: 'chocolate' | 'mocha' | 'cream';
  withCorners?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Reusable Chocolate Brown + Gold Card Container honoring Deep Chocolate (#2C1A12),
 * Royal Mocha (#43281C), Royal Gold (#D4AF37), Light Gold (#E8C76A), and Warm Cream (#F8F0E3).
 */
export const BrandArchitecturalCard: React.FC<BrandArchitecturalCardProps> = ({
  variant = 'chocolate',
  withCorners = true,
  className = '',
  children,
}) => {
  const surfaceClass =
    variant === 'cream'
      ? KDF_BRAND_STYLES.creamSurface
      : variant === 'mocha'
      ? KDF_BRAND_STYLES.mochaSurface
      : KDF_BRAND_STYLES.chocolateSurface;

  return (
    <div
      className={`relative rounded-2xl border border-[#D4AF37]/80 overflow-hidden ${surfaceClass} ${className}`}
    >
      {withCorners && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 right-2.5 w-3 h-3 border-t-2 border-r-2 border-[#E8C76A]/85 rounded-tr-xs"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 left-2.5 w-3 h-3 border-t-2 border-l-2 border-[#E8C76A]/85 rounded-tl-xs"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 right-2.5 w-3 h-3 border-b-2 border-r-2 border-[#D4AF37]/80 rounded-br-xs"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-2.5 w-3 h-3 border-b-2 border-l-2 border-[#D4AF37]/80 rounded-bl-xs"
          />
        </>
      )}
      {children}
    </div>
  );
};
