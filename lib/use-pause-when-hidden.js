"use client";

import { useEffect } from "react";

const RETRY_MS = 10_000;

/** Hidden tabs and sections stop reading, to spare the public Sheets quota. */
export function usePauseWhenHidden(cache, ref) {
  useEffect(() => {
    let offScreen = false;
    let unmounted = false;
    let retry = 0;

    async function pauseOrResume() {
      clearTimeout(retry);
      if (document.hidden || (offScreen && cache.loaded)) return cache.stop();
      try {
        await cache.start();
        if (offScreen) cache.stop();
      } catch {
        // gsab-js does not poll again after a failed start.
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
