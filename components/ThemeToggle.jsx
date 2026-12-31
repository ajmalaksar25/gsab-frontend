"use client";

export default function ThemeToggle() {
  function toggle() {
    const el = document.documentElement;
    const next = el.dataset.theme === "dark" ? "light" : "dark";
    el.dataset.theme = next;
    try {
      localStorage.setItem("gsab-theme", next);
    } catch (e) {
    }
  }

  return (
    <button className="themetoggle" type="button" onClick={toggle}>
      <span className="t-dark">Dark</span>
      <span className="t-light">Light</span>
      <span className="sr-only"> theme</span>
    </button>
  );
}
