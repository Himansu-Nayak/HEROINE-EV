'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  readStoredMotionPaused,
  readSystemReducedMotion,
  writeStoredMotionPaused,
} from '@/lib/motion/motion-preferences';

interface MotionContextValue {
  isReducedMotion: boolean;
  isPaused: boolean;
  isPageHidden: boolean;
  isMotionDisabled: boolean;
  togglePaused: () => void;
  setPaused: (paused: boolean) => void;
}

const MotionContext = createContext<MotionContextValue>({
  isReducedMotion: false,
  isPaused: false,
  isPageHidden: false,
  isMotionDisabled: false,
  togglePaused: () => {},
  setPaused: () => {},
});

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isPageHidden, setIsPageHidden] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.kmlReady = 'true';

    const syncReduced = () => {
      const reduced = readSystemReducedMotion();
      setIsReducedMotion(reduced);
    };

    const raf = requestAnimationFrame(() => {
      setIsPaused(readStoredMotionPaused());
      syncReduced();
    });

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    mq.addEventListener('change', syncReduced);

    const onVisibility = () => {
      const hidden = document.visibilityState === 'hidden';
      setIsPageHidden(hidden);
      root.dataset.kmlHidden = hidden ? 'true' : 'false';
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      mq.removeEventListener('change', syncReduced);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.motionPaused = isPaused ? 'true' : 'false';
  }, [isPaused]);

  const setPaused = useCallback((paused: boolean) => {
    setIsPaused(paused);
    writeStoredMotionPaused(paused);
  }, []);

  const togglePaused = useCallback(() => {
    setIsPaused((prev) => {
      const next = !prev;
      writeStoredMotionPaused(next);
      return next;
    });
  }, []);

  const isMotionDisabled = isReducedMotion || isPaused || isPageHidden;

  return (
    <MotionContext.Provider
      value={{
        isReducedMotion,
        isPaused,
        isPageHidden,
        isMotionDisabled,
        togglePaused,
        setPaused,
      }}
    >
      {children}
    </MotionContext.Provider>
  );
}

export function useMotion() {
  return useContext(MotionContext);
}
