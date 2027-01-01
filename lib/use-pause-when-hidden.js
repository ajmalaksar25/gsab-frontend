"use client";

import { useEffect, useState } from "react";

export function useNearViewport(ref) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.at(-1).isIntersecting) return;
      observer.disconnect();
      setNear(true);
    }, { rootMargin: "96px 0px" });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return near;
}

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
