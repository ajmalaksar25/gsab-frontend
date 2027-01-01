"use client";

import { useId, useRef } from "react";

import { useLanguage } from "../lib/use-language";

export default function CodeTabs({ tabs, panels }) {
  const [language, select] = useLanguage();
  const idx = Math.max(0, tabs.findIndex((tab) => tab.label === language));
  const baseId = useId().replace(/:/g, "");
  const buttonRefs = useRef([]);

  const onTabKeyDown = (event, i) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const next = (i + delta + tabs.length) % tabs.length;
    select(tabs[next].label);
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
      onClick={() => select(t.label)}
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
      data-initial-code={language === undefined ? tabs[i].label : undefined}
      hidden={i !== idx}
    >
      {p}
    </div>
  ));

  return (
    <div className="lang-tabs">
      <div className="lang-tabs__bar" role="tablist" aria-label="Code language">
        {buttons}
      </div>
      {renderedPanels}
    </div>
  );
}
