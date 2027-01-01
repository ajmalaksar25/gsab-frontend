"use client";

import { useEffect, useRef, useState } from "react";

import { SITE_URL } from "../lib/links";
import { useCopy } from "../lib/use-copy";

export default function CopyPageButton({ slug, title, markdown }) {
  const [open, setOpen] = useState(false);
  const [copied, copy] = useCopy(markdown);
  const ref = useRef(null);
  const toggleRef = useRef(null);

  const mdUrl = `${SITE_URL}/docs/${slug}.md`;
  const prompt = `Read ${mdUrl} — the GSAB "${title}" documentation — and help me use it.`;

  useEffect(() => {
    if (!open) return undefined;
    function onDocClick(e) {
      if (!ref.current.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function close() {
    setOpen(false);
    toggleRef.current.focus();
  }

  return (
    <div className="copypage" ref={ref}>
      <button type="button" onClick={copy}>
        <span className="reserve" data-reserve="Copy page">
          <span>{copied || "Copy page"}</span>
        </span>
      </button>
      <button
        ref={toggleRef}
        type="button"
        className="copypage__toggle"
        aria-label="More options"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        ▾
      </button>
      {open && (
        <div className="copypage__menu">
          <button
            type="button"
            onClick={() => {
              copy();
              close();
            }}
          >
            Copy page as Markdown
          </button>
          <a
            href={`/docs/${slug}.md`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
          >
            Open Markdown
          </a>
          <a
            href={`https://chatgpt.com/?q=${encodeURIComponent(prompt)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
          >
            Ask ChatGPT
          </a>
          <a
            href={`https://claude.ai/new?q=${encodeURIComponent(prompt)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
          >
            Chat in Claude
          </a>
        </div>
      )}
    </div>
  );
}
