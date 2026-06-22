import { useState, useEffect } from 'react';

export function useResponsive() {
  const [width, setWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1200
  );

  useEffect(() => {
    const fn = () => setWidth(window.innerWidth);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);

  return {
    isSmall:  width <= 480,
    isMobile: width <= 768,
    isTablet: width <= 1024 && width > 768,
    width,
    // Shorthand padding helpers
    px: width <= 480 ? '16px' : width <= 768 ? '20px' : width <= 1024 ? '40px' : '80px',
    py: width <= 480 ? '48px' : width <= 768 ? '60px' : '90px',
  };
}
