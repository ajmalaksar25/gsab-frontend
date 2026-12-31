"use client";

import { useCopy } from "../lib/use-copy";

/** A copyable command pill. Shows "copied" feedback briefly. */
export default function CopyButton({ text }) {
  const [copied, copy] = useCopy();

  return (
    <button type="button" className="cmd" onClick={() => copy(text)} aria-label="Copy command">
      <span aria-hidden="true">$</span>
      <code className="cmd__text">{text}</code>
      <span className="cmd__state">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}
