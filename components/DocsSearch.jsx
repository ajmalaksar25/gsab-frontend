"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { buildIndex, searchDocs } from "../lib/docs-search";

export default function DocsSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const dialogRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    function onKey(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    if (!index) {
      fetch("/docs/search-index.json")
        .then((res) => {
          if (!res.ok) throw new Error("search index unavailable");
          return res.json();
        })
        .then((data) => {
          setIndex(buildIndex(data));
          setLoadError(false);
        })
        .catch(() => {
          setIndex([]);
          setLoadError(true);
        });
    }
    return () => cancelAnimationFrame(frame);
  }, [open, index]);

  const results = useMemo(() => (index ? searchDocs(index, query) : []), [index, query]);

  useEffect(() => setActive(0), [query, open]);

  useEffect(() => {
    if (!open) return;
    document.getElementById(`docs-search-option-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function close() {
    dialogRef.current?.close();
  }

  function choose(result) {
    if (!result) return;
    close();
    router.push(result.href);
  }

  function onInputKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!results.length) return;
      const delta = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) => (current + delta + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(results[active] ?? results[0]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  }

  return (
    <>
      <button type="button" className="docs-search-trigger" onClick={() => setOpen(true)} aria-keyshortcuts="Meta+K Control+K">
        <span className="docs-search-trigger__label">Search</span>
        <kbd>⌘K</kbd>
      </button>
      {open && (
        <dialog
          ref={dialogRef}
          className="docs-search"
          aria-label="Search documentation"
          onClose={() => {
            setOpen(false);
            setQuery("");
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div className="docs-search__panel">
            <div className="docs-search__box">
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onInputKeyDown}
                placeholder="Search the docs"
                aria-label="Search documentation"
                role="combobox"
                aria-expanded="true"
                aria-controls="docs-search-listbox"
                aria-activedescendant={results.length ? `docs-search-option-${active}` : undefined}
              />
              <button type="button" className="docs-search__esc" onClick={close}>
                Esc
              </button>
            </div>
            <div className="docs-search__results" role="listbox" id="docs-search-listbox" aria-label="Documentation results">
              {index === null && <p className="docs-search__state">Loading the docs index…</p>}
              {loadError && <p className="docs-search__state">The search index could not be loaded.</p>}
              {index !== null && !loadError && results.length === 0 && (
                <p className="docs-search__state">No docs match “{query}”.</p>
              )}
              {results.map((result, i) => (
                <button
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  id={`docs-search-option-${i}`}
                  key={result.item.href}
                  className={`docs-search__result${i === active ? " is-active" : ""}`}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(result)}
                >
                  <span className="docs-search__result-main">
                    <strong>{result.item.title}</strong>
                    <span>{result.item.description}</span>
                  </span>
                  <span className="docs-search__result-path">{result.item.href}</span>
                </button>
              ))}
            </div>
            <p className="docs-search__hint">
              <kbd>↑</kbd><kbd>↓</kbd> move · <kbd>enter</kbd> open · <kbd>esc</kbd> close
            </p>
          </div>
        </dialog>
      )}
    </>
  );
}
