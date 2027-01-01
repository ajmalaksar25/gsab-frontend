"use client";

import { useId, useRef, useState } from "react";

import { useCopy } from "../lib/use-copy";
import { useLanguage } from "../lib/use-language";

const OPTIONS = [
  {
    id: "python",
    language: "Python",
    label: "Python",
    command: "pip install gsab",
    note: "Core library + CLI",
  },
  {
    id: "js",
    language: "JavaScript",
    label: "JS",
    command: "npm install gsab-js",
    note: "Browser, Node and Edge",
  },
  {
    id: "mcp",
    label: "MCP",
    command: 'pip install "gsab[mcp]" && gsab auth login',
    note: "Then point your agent at: gsab mcp",
  },
];

export default function InstallSwitcher() {
  const [language, setLanguage] = useLanguage();
  const [mcp, setMcp] = useState(false);
  const idx = mcp ? 2 : language === "JavaScript" ? 1 : 0;
  const [copied, copy, setCopied] = useCopy();
  const baseId = useId().replace(/:/g, "");
  const refs = useRef([]);
  const option = OPTIONS[idx];

  function select(i) {
    const { language } = OPTIONS[i];
    setMcp(!language);
    if (language) setLanguage(language);
    setCopied("");
  }

  function onKeyDown(event, i) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const next = (i + delta + OPTIONS.length) % OPTIONS.length;
    select(next);
    refs.current[next]?.focus();
  }

  return (
    <div className="install-switch">
      <div className="install-switch__tabs" role="tablist" aria-label="Install target">
        {OPTIONS.map((item, i) => (
          <button
            key={item.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${item.id}`}
            aria-selected={i === idx}
            aria-controls={`${baseId}-panel`}
            tabIndex={i === idx ? 0 : -1}
            className={`install-switch__tab${i === idx ? " is-active" : ""}`}
            onClick={() => select(i)}
            onKeyDown={(event) => onKeyDown(event, i)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div
        className="install-switch__command"
        role="tabpanel"
        id={`${baseId}-panel`}
        aria-labelledby={`${baseId}-tab-${option.id}`}
      >
        <div className="install-switch__text">
          <code>{option.command}</code>
          <span>{option.note}</span>
        </div>
        <button type="button" className="install-switch__copy" onClick={() => copy(option.command)} aria-label={`Copy ${option.label} install command`}>
          {copied || "Copy"}
        </button>
      </div>
    </div>
  );
}
