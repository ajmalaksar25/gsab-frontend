"use client";

// Python ⇄ JavaScript switcher for code samples. The chosen language is remembered
// (localStorage) and every CodeTabs on the site follows it, so a reader who picks
// JavaScript once reads the whole docs in JavaScript.
import { useEffect, useId, useRef, useState } from "react";

const KEY = "gsab-lang";
const EVT = "gsab-lang-change";

export default function CodeTabs({ tabs, panels, chrome = false }) {
  const [idx, setIdx] = useState(0);
  const baseId = useId().replace(/:/g, "");
  const buttonRefs = useRef([]);

  useEffect(() => {
    const apply = () => {
      let pref = null;
      try {
        pref = window.localStorage.getItem(KEY);
      } catch {
        // Storage can be unavailable in private or locked-down browsing modes.
      }
      const i = tabs.findIndex((t) => t.label === pref);
      if (i >= 0) setIdx(i);
    };
    apply();
    window.addEventListener(EVT, apply);
    window.addEventListener("storage", apply);
    return () => {
      window.removeEventListener(EVT, apply);
      window.removeEventListener("storage", apply);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pick = (i) => {
    setIdx(i);
    try {
      window.localStorage.setItem(KEY, tabs[i].label);
    } catch {
      // The selection still applies for this session when persistence is unavailable.
    }
    window.dispatchEvent(new Event(EVT));
  };

  const onTabKeyDown = (event, i) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const next = (i + delta + tabs.length) % tabs.length;
    pick(next);
    buttonRefs.current[next]?.focus();
  };

  const tabId = (i) => `${baseId}-tab-${i}`;
  const panelId = (i) => `${baseId}-panel-${i}`;

  const buttons = tabs.map((t, i) => (
    <button
      key={t.label}
      ref={(el) => {
        buttonRefs.current[i] = el;
      }}
      type="button"
      role="tab"
      id={tabId(i)}
      aria-selected={i === idx}
      aria-controls={panelId(i)}
      tabIndex={i === idx ? 0 : -1}
      className={`lang-tab${i === idx ? " is-active" : ""}`}
      onClick={() => pick(i)}
      onKeyDown={(e) => onTabKeyDown(e, i)}
    >
      {t.label}
    </button>
  ));

  const renderedPanels = panels.map((p, i) => (
    <div
      key={tabs[i].label}
      role="tabpanel"
      id={panelId(i)}
      aria-labelledby={tabId(i)}
      hidden={i !== idx}
    >
      {p}
    </div>
  ));

  if (chrome) {
    return (
      <div className="editor editor--wide demo-editor">
        <div className="editor__bar">
          <i />
          <i />
          <i />
          <span className="editor__file">{tabs[idx].file}</span>
          <div className="lang-tabs__bar lang-tabs__bar--chrome" role="tablist" aria-label="Code language">
            {buttons}
          </div>
        </div>
        {renderedPanels}
      </div>
    );
  }

  return (
    <div className="lang-tabs">
      <div className="lang-tabs__bar" role="tablist" aria-label="Code language">
        {buttons}
      </div>
      {renderedPanels}
    </div>
  );
}
