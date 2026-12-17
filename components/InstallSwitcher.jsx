"use client";

import { useId, useRef, useState } from "react";

const OPTIONS = [
  {
    id: "python",
    label: "Python",
    command: "pip install gsab",
    note: "Core library + CLI",
  },
  {
    id: "js",
    label: "JS",
    command: "npm install gsab-js",
    note: "Browser reads · Node CRUD",
  },
  {
    id: "mcp",
    label: "MCP",
    command: 'pip install "gsab[mcp]" && gsab mcp',
    note: "Sheet tools for any agent",
  },
];

export default function InstallSwitcher({ compact = false }) {
  const [idx, setIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const baseId = useId().replace(/:/g, "");
  const refs = useRef([]);
  const option = OPTIONS[idx];

  async function copy() {
    try {
      await navigator.clipboard.writeText(option.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
    }
  }

  function onKeyDown(event, i) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const next = (i + delta + OPTIONS.length) % OPTIONS.length;
    setIdx(next);
    setCopied(false);
    refs.current[next]?.focus();
  }

  return (
    <div className={`install-switch${compact ? " install-switch--compact" : ""}`}>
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
            onClick={() => {
              setIdx(i);
              setCopied(false);
            }}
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
        <button type="button" className="install-switch__copy" onClick={copy} aria-label={`Copy ${option.label} install command`}>
          {copied ? "copied" : "copy"}
        </button>
      </div>
    </div>
  );
}
