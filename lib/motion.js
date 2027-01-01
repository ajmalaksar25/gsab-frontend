/** Runs `start` while motion is allowed, and its returned stop when the visitor turns motion off. */
export function whileMotionAllowed(start) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let stop;
  function apply() {
    stop?.();
    stop = reduced.matches ? undefined : start();
  }
  apply();
  reduced.addEventListener("change", apply);
  return () => {
    reduced.removeEventListener("change", apply);
    stop?.();
  };
}
