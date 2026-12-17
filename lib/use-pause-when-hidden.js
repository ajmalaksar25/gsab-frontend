"use client";

import { useEffect } from "react";

/** Pause a gsab-js SheetCache while the tab is hidden. gsab-js 0.2.0 polls regardless of
 *  visibility; stopping it here avoids burning the public Sheets quota in background tabs. */
export function usePauseWhenHidden(cache) {
  useEffect(() => {
    function pauseOrResume() {
      if (document.hidden) {
        cache.stop();
      } else if (!cache.running) {
        void cache.start().catch(() => {});
      }
    }

    pauseOrResume();
    document.addEventListener("visibilitychange", pauseOrResume);
    return () => document.removeEventListener("visibilitychange", pauseOrResume);
  }, [cache]);
}
