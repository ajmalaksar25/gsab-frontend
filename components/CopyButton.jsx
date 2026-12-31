"use client";

import { useCopy } from "../lib/use-copy";

export default function CopyButton({ text }) {
  const [copied, copy] = useCopy();

  return (
    <button type="button" className="cmd" onClick={() => copy(text)}>
      <span aria-hidden="true">$</span>
      <code className="cmd__text">{text}</code>
      <span className="cmd__state">{copied || "Copy"}</span>
    </button>
  );
}
