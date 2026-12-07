import React, { useEffect, useRef, useState } from 'react';

interface ScrollRevealItemProps {
  children: React.ReactNode;
  index?: number;
  className?: string;
}

/**
 * Scroll-triggered staggered reveal wrapper using compositor-only transform + opacity.
 * Automatically honors prefers-reduced-motion and safely reveals if IntersectionObserver is unavailable.
 */
export const ScrollRevealItem: React.FC<ScrollRevealItemProps> = ({
  children,
  index = 0,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setIsVisible(true);
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    let revealed = false;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      setIsVisible(true);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          reveal();
          observer.disconnect();
        }
      },
      {
        threshold: 0.05,
        rootMargin: '0px 0px -18px 0px',
      }
    );

    observer.observe(el);

    // Fallback safety timer in case an element sits inside a nested overflow context
    const safetyTimer = window.setTimeout(() => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight + 120) {
        reveal();
        observer.disconnect();
      }
    }, 650);

    return () => {
      window.clearTimeout(safetyTimer);
      observer.disconnect();
    };
  }, []);

  const staggerMs = Math.min(index, 8) * 60;

  return (
    <div
      ref={ref}
      style={{ transitionDelay: isVisible ? `${staggerMs}ms` : '0ms' }}
      className={`kdf-scroll-reveal ${
        isVisible ? 'kdf-scroll-reveal-visible' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};
