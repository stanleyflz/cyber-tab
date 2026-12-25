import { useEffect, useState } from 'react';

export const MOBILE_BREAKPOINT_PX = 640;
export const TABLET_BREAKPOINT_PX = 1024;

export type ViewportMode = 'mobile' | 'tablet' | 'desktop';

export interface ViewportInfo {
  width: number;
  height: number;
  mode: ViewportMode;
  isMobile: boolean;
  isTouch: boolean;
}

export function getViewportMode(width: number): ViewportMode {
  if (width < MOBILE_BREAKPOINT_PX) return 'mobile';
  if (width < TABLET_BREAKPOINT_PX) return 'tablet';
  return 'desktop';
}

function readViewport(): ViewportInfo {
  const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const height = typeof window !== 'undefined' ? window.innerHeight : 800;
  const mode = getViewportMode(width);
  const isTouch =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false;
  return {
    width,
    height,
    mode,
    isMobile: mode === 'mobile',
    isTouch,
  };
}

export function useViewport(): ViewportInfo {
  const [info, setInfo] = useState<ViewportInfo>(readViewport);

  useEffect(() => {
    const update = () => {
      setInfo(readViewport());
    };
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    const mq =
      typeof window.matchMedia === 'function' ? window.matchMedia('(pointer: coarse)') : null;
    if (mq && typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
    }
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      if (mq && typeof mq.removeEventListener === 'function') {
        mq.removeEventListener('change', update);
      }
    };
  }, []);

  return info;
}
