import { useEffect, useState } from 'react';

export type DeviceLayoutMode = 'desktop' | 'tablet-landscape' | 'tablet-portrait' | 'mobile';
export type NavPresentation = 'sidebar' | 'drawer' | 'sheet';

export interface DeviceProfile {
  width: number;
  height: number;
  aspectRatio: number;
  layoutMode: DeviceLayoutMode;
  navPresentation: NavPresentation;
  showRightSidebar: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
}

function computeProfile(width: number, height: number): DeviceProfile {
  const safeHeight = Math.max(1, height);
  const aspectRatio = width / safeHeight;

  let layoutMode: DeviceLayoutMode;
  if (width >= 1024 && aspectRatio >= 1.05) {
    layoutMode = 'desktop';
  } else if (width >= 900 && aspectRatio > 1.15) {
    layoutMode = 'tablet-landscape';
  } else if (width >= 768) {
    layoutMode = 'tablet-portrait';
  } else {
    layoutMode = 'mobile';
  }

  const showRightSidebar = layoutMode === 'desktop' || layoutMode === 'tablet-landscape';
  const navPresentation: NavPresentation = showRightSidebar
    ? 'sidebar'
    : layoutMode === 'tablet-portrait'
      ? 'drawer'
      : 'sheet';

  return {
    width,
    height,
    aspectRatio,
    layoutMode,
    navPresentation,
    showRightSidebar,
    isMobile: layoutMode === 'mobile',
    isTablet: layoutMode === 'tablet-portrait' || layoutMode === 'tablet-landscape',
    isDesktop: layoutMode === 'desktop',
  };
}

export function useDeviceProfile(): DeviceProfile {
  const [profile, setProfile] = useState<DeviceProfile>(() => {
    if (typeof window === 'undefined') {
      return computeProfile(1280, 800);
    }
    return computeProfile(window.innerWidth, window.innerHeight);
  });

  useEffect(() => {
    let rafId = 0;
    const handleResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setProfile(computeProfile(window.innerWidth, window.innerHeight));
      });
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  return profile;
}
