"use client";

import { useEffect } from "react";

const RETRY_MS = 10_000;

/** Stop a gsab-js SheetCache while the tab is hidden or, given a ref, while that element is off
 *  screen, to spare the public Sheets quota. Coming back reads the sheet at once. */
export function usePauseWhenHidden(cache, ref) {
  useEffect(() => {
    let offScreen = false;
    let unmounted = false;
    let retry = 0;

    async function pauseOrResume() {
      clearTimeout(retry);
      // The first read always finishes, so the rows are there before anyone scrolls to them.
      if (document.hidden || (offScreen && cache.loaded)) return cache.stop();
      try {
        await cache.start();
        if (offScreen) cache.stop();
      } catch {
        // A failed start stops the cache for good, so ask again.
        if (!unmounted) retry = setTimeout(pauseOrResume, RETRY_MS);
      }
    }

    pauseOrResume();
    document.addEventListener("visibilitychange", pauseOrResume);
    const seen = new IntersectionObserver(
      (entries) => {
        offScreen = !entries.at(-1).isIntersecting;
        pauseOrResume();
      },
      { rootMargin: "50% 0px" },
    );
    if (ref) seen.observe(ref.current);

    return () => {
      unmounted = true;
      clearTimeout(retry);
      document.removeEventListener("visibilitychange", pauseOrResume);
      seen.disconnect();
    };
  }, [cache, ref]);
}
