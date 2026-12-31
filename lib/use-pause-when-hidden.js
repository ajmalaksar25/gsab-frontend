"use client";

import { useEffect } from "react";

/** Hidden tabs and sections stop reading, to spare the public Sheets quota. */
export function usePauseWhenHidden(cache, ref) {
  useEffect(() => {
    let offScreen = false;

    function pauseOrResume() {
      if (document.hidden || (offScreen && cache.loaded)) cache.stop();
      else cache.start().catch(() => {});
    }

    pauseOrResume();
    const offReady = cache.on("ready", pauseOrResume);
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
      offReady();
      document.removeEventListener("visibilitychange", pauseOrResume);
      seen.disconnect();
    };
  }, [cache, ref]);
}
