"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { buildIndex, searchDocs } from "../lib/docs-search";

const LOAD_ERROR = "The search index could not be loaded.";

// The header remounts when entering the docs from another layout.
let destination;

export default function DocsSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(null);
  const [status, setStatus] = useState("");
  const failed = status === LOAD_ERROR;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const triggerRef = useRef(null);
  const pendingEnter = useRef(false);

  useEffect(() => {
    if (open || !destination) return;
    const [path, id] = destination.split("#");
    if (pathname !== path) return;
    const frame = requestAnimationFrame(() => {
      destination = null;
      const heading = (id && document.getElementById(id)) || document.querySelector("main h1");
      if (!heading) return;
      heading.tabIndex = -1;
      heading.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open, pathname]);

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
    if (!dialog.open) dialog.showModal();
  }, [open]);

  useEffect(() => {
    if (!open || index) return;
    if (failed) {
      window.addEventListener("online", retry);
      return () => window.removeEventListener("online", retry);
    }
    inputRef.current.focus();
    const controller = new AbortController();
    async function load() {
      setStatus("Loading the docs index…");
      try {
        const res = await fetch("/docs/search-index.json", { signal: controller.signal });
        if (!res.ok) throw new Error();
        const next = buildIndex(await res.json());
        if (controller.signal.aborted) return;
        setIndex(next);
        setStatus("");
      } catch {
        if (controller.signal.aborted) return;
        pendingEnter.current = false;
        setStatus(LOAD_ERROR);
      }
    }
    load();
    return () => controller.abort();
  }, [open, index, failed]);

  function retry() {
    setStatus("");
  }

  const results = useMemo(() => (index ? searchDocs(index, query) : []), [index, query]);

  const choose = useCallback((result) => {
    if (!result || !dialogRef.current?.open) return;
    destination = result.href;
    dialogRef.current.close();
    router.push(result.href);
  }, [router]);

  useEffect(() => {
    if (!open) return;
    if (index && pendingEnter.current) {
      pendingEnter.current = false;
      choose(results[0]);
    }
    document.getElementById(`docs-search-option-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, open, index, results, choose]);

  function search(text) {
    pendingEnter.current = false;
    setQuery(text);
    setActive(0);
  }

  function close() {
    dialogRef.current?.close();
  }

  function onInputKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!results.length) return;
      const delta = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) => (current + delta + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (index) choose(results[active] ?? results[0]);
      else if (!failed) pendingEnter.current = true;
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  }

  return (
    <>
      <button ref={triggerRef} type="button" className="docs-search-trigger" onClick={() => setOpen(true)} aria-keyshortcuts="Meta+K Control+K">
        <span>Search</span>
        <kbd>⌘K</kbd>
      </button>
      {open && (
        <dialog
          ref={dialogRef}
          className="docs-search"
          aria-label="Search documentation"
          onClose={() => {
            setOpen(false);
            setStatus("");
            search("");
            if (!destination) requestAnimationFrame(() => triggerRef.current?.focus());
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
                onChange={(event) => search(event.target.value)}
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
            <p className="sr-only" role="status">
              {status || (index && query && `${results.length || "No"} ${results.length === 1 ? "result" : "results"}`)}
            </p>
            {status && (
              <p className="docs-search__state">
                {status} {failed && <button type="button" className="plain" onClick={retry}>Retry</button>}
              </p>
            )}
            <div className="docs-search__results" role="listbox" id="docs-search-listbox" aria-label="Documentation results">
              {index !== null && results.length === 0 && (
                <p className="docs-search__state">No docs match “{query}”.</p>
              )}
              {results.map((result, i) => (
                <button
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={i === active}
                  id={`docs-search-option-${i}`}
                  key={result.item.href}
                  className={`docs-search__result${i === active ? " is-active" : ""}`}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(event) => event.preventDefault()}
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
