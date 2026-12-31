/** Ref callback: let arrow keys scroll a wide block in Safari, which gives it no focus of its own. */
export function focusIfScrolling(box) {
  const watch = new ResizeObserver(() => {
    box.tabIndex = box.scrollWidth > box.clientWidth ? 0 : -1;
  });
  watch.observe(box);
  return () => watch.disconnect();
}
