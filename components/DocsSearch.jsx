"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

function headingText(item) {
  return (item.headings ?? []).map((h) => h.text).join(" ");
}

function scoreItem(item, q) {
  const title = item.title.toLowerCase();
  const description = (item.description ?? "").toLowerCase();
  const headings = headingText(item).toLowerCase();
  const excerpt = (item.excerpt ?? "").toLowerCase();
  const searchable = (item.searchable ?? "").toLowerCase();
  if (!q) return 1;
  let score = 0;
  if (title.includes(q)) score += 8;
  if (headings.includes(q)) score += 5;
  if (description.includes(q)) score += 4;
  if (excerpt.includes(q)) score += 2;
  else if (searchable.includes(q)) score += 1;
  return score;
}

function hrefFor(item, q) {
  const base = `/docs/${item.slug}`;
  if (!q) return base;
  const hit = (item.headings ?? []).find((h) => h.text.toLowerCase().includes(q));
  return hit ? `${base}#${hit.id}` : base;
}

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
          setIndex(Array.isArray(data) ? data : []);
          setLoadError(false);
        })
        .catch(() => {
          setIndex([]);
          setLoadError(true);
        });
    }
    return () => cancelAnimationFrame(frame);
  }, [open, index]);

  const results = useMemo(() => {
    if (!index) return [];
    const q = query.trim().toLowerCase();
    return index
      .map((item, position) => ({ item, position, score: scoreItem(item, q), href: hrefFor(item, q) }))
      .filter((result) => result.score > 0)
      .sort((a, b) => b.score - a.score || a.position - b.position)
      .slice(0, 8);
  }, [index, query]);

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
        <span aria-hidden="true">⌕</span>
        <span className="docs-search-trigger__label">Search docs</span>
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
              <span aria-hidden="true">⌕</span>
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onInputKeyDown}
                placeholder="Search docs, commands, headings…"
                aria-label="Search documentation"
                role="combobox"
                aria-expanded="true"
                aria-controls="docs-search-listbox"
                aria-activedescendant={results.length ? `docs-search-option-${active}` : undefined}
              />
              <button type="button" className="docs-search__esc" onClick={close}>
                esc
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
                  key={result.item.slug}
                  className={`docs-search__result${i === active ? " is-active" : ""}`}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(result)}
                >
                  <span className="docs-search__result-main">
                    <strong>{result.item.title}</strong>
                    <span>{result.item.description || result.item.excerpt}</span>
                  </span>
                  <span className="docs-search__result-path">/docs/{result.item.slug}</span>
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
