"use client";

// The /demo Team Directory: a live table over a real public Google Sheet.
// Reads happen RIGHT HERE in the browser via gsab-js (`useSheet` polls + diffs the sheet);
// writes go through /api/demo, which uses gsab-js in Node with the demo's own credentials.
import { Fragment, useEffect, useRef, useState } from "react";
import { connect } from "gsab-js";
import { useSheet } from "gsab-js/react";

import { DEMO_SHEET_ID, DEMO_SHEET_URL, ROLES, STATUSES } from "../lib/demo-shared";
import { cellOf } from "./FormulaBar";
import { usePauseWhenHidden } from "../lib/use-pause-when-hidden";

const db = connect(DEMO_SHEET_ID).sheet(); // public no-auth read, module scope

/** The gsab-js call the server makes for a write, shown in the formula bar. */
function showCall(row, method, body) {
  const js = (value) => JSON.stringify(value).replace(/"(\w+)":/g, "$1: ").replace(/,(?=\w+: )/g, ", ").replace(/^{(.*)}$/, "{ $1 }");
  const { id, ...fields } = body ?? {};
  const code = {
    POST: () => `await db.insert(${js(body)})`,
    PATCH: () => `await db.update(${js({ id })}, ${js(fields)})`,
    DELETE: () => `await db.delete(${js({ id })})`,
    PUT: () => "await db.deleteAll(); await db.bulkInsert(SEED_ROWS)",
  }[method]();
  dispatchEvent(new CustomEvent("gsab-fx", { detail: { cell: cellOf(row), code } }));
}

function rowLabel(row) {
  return String(row.name || `row ${row.id}`);
}

const EMPTY = { name: "", email: "", role: "member" };

function AddPerson({ busy, onAdd }) {
  const [form, setForm] = useState(EMPTY);

  async function add(e) {
    e.preventDefault();
    if (await onAdd(form)) setForm(EMPTY);
  }

  return (
    <form className="row add" onSubmit={add} data-fx="await db.insert(person)">
      <input
        type="text"
        aria-label="Full name"
        placeholder="Full name"
        value={form.name}
        required
        onChange={(e) => setForm({ ...form, name: e.target.value })}
      />
      <input
        aria-label="Email address"
        placeholder="email@example.com"
        type="email"
        value={form.email}
        required
        onChange={(e) => setForm({ ...form, email: e.target.value })}
      />
      <select
        aria-label="Role for new person"
        value={form.role}
        onChange={(e) => setForm({ ...form, role: e.target.value })}
      >
        {ROLES.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <button className="btn" type="submit" disabled={busy}>
        {busy ? "Working…" : "Add person"}
      </button>
    </form>
  );
}

export default function TeamDirectory() {
  const { rows, loading, error, refresh, cache } = useSheet(db, { key: "id", interval: 2500 });
  const ref = useRef(null);
  usePauseWhenHidden(cache, ref);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null); // { at: "bar" | "form" | row id, message }
  const [removed, setRemoved] = useState(null);
  const undoRef = useRef(null);

  useEffect(() => undoRef.current?.focus({ preventScroll: true }), [removed]);

  async function call(method, body, at, nowRemoved = null) {
    // Read before the controls are disabled, which drops the focus.
    const row = document.activeElement?.closest(".row") ?? document.querySelector(".team-bar");
    setBusy(true);
    setProblem(null);
    try {
      const res = await fetch("/api/demo", {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `${res.status} ${res.statusText}`);
      showCall(row, method, data.row ?? body);
      setRemoved(nowRemoved);
      await refresh(); // pull the write back through the live read path immediately
      return true;
    } catch (e) {
      setProblem({ at, message: e.message || String(e) });
      return false;
    } finally {
      setBusy(false);
    }
  }

  function undo() {
    if (busy) return;
    const { name, email, role, status } = removed;
    call("POST", { name, email, role, status }, removed.id);
  }

  function reset() {
    if (confirm("Put the four sample people back? This removes everyone else's edits too.")) {
      call("PUT", undefined, "bar");
    }
  }

  const sorted = [...rows].sort((a, b) => Number(a.id) - Number(b.id));
  const shown = removed && !rows.some((r) => String(r.id) === String(removed.id))
    ? [...sorted, removed].sort((a, b) => Number(a.id) - Number(b.id))
    : sorted;
  const problemAt = problem && (problem.at === "form" || shown.some((r) => r.id === problem.at) ? problem.at : "bar");
  const problemRow = problem && (
    <p className="row problem" role="alert">
      {problem.message}
    </p>
  );
  const active = sorted.filter((r) => String(r.status) === "active").length;

  return (
    <div ref={ref}>
      <div className="row team-bar" data-fx="await db.read()">
        <p className={error ? "is-suspended" : ""}>
          {error
            ? `Sheet unreachable${sorted.length ? ", showing last known rows" : ""}`
            : "Live from Google Sheets"}
          {!loading && sorted.length > 0 && `: ${sorted.length} people, ${active} active`}
        </p>
        <a href={DEMO_SHEET_URL} target="_blank" rel="noreferrer">
          Open the actual sheet ↗
        </a>
        <button type="button" className="plain" disabled={busy} onClick={reset}>
          Reset demo
        </button>
        <p className="team-bar__notice">
          Public shared sheet: use fictional names and emails. Anything entered is world-readable
          and may be edited or reset.
        </p>
      </div>

      {problemAt === "bar" && problemRow}

      {loading ? (
        <p className="row team-empty">Reading the sheet…</p>
      ) : (
        <div className="team" role="table" aria-label="Team directory" data-fx='useSheet(db, { key: "id", interval: 2500 })'>
          <div className="row team__row team__row--head" role="row">
            {["id", "name", "email", "role", "status"].map((name) => (
              <span key={name} className={`team__${name}`} role="columnheader">
                {name}
              </span>
            ))}
            <span className="team__del" role="columnheader">
              <span className="sr-only">actions</span>
            </span>
          </div>
          {shown.map((r) => (
            <Fragment key={String(r.id)}>
              {r === removed ? (
                <div className="row team__row" role="row">
                  <span role="cell">
                    Removed {rowLabel(r)}.
                    <button ref={undoRef} type="button" className="plain" onClick={undo}>
                      Undo
                    </button>
                  </span>
                </div>
              ) : (
                <div className="row team__row" role="row">
                  <span className="team__id" role="cell">{String(r.id)}</span>
                  <span className="team__name" role="cell">{String(r.name ?? "")}</span>
                  <span className="team__email" role="cell">{String(r.email ?? "")}</span>
                  <span className="team__role" role="cell">
                    <select
                      aria-label={`Role for ${rowLabel(r)}`}
                      value={String(r.role ?? "member")}
                      disabled={busy}
                      onChange={(e) => call("PATCH", { id: r.id, role: e.target.value }, r.id)}
                    >
                      {ROLES.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </span>
                  <span className="team__status" role="cell">
                    <select
                      aria-label={`Status for ${rowLabel(r)}`}
                      className={`is-${String(r.status)}`}
                      value={String(r.status ?? "active")}
                      disabled={busy}
                      onChange={(e) => call("PATCH", { id: r.id, status: e.target.value }, r.id)}
                    >
                      {STATUSES.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </span>
                  <span className="team__del" role="cell">
                    <button
                      type="button"
                      title="Remove"
                      aria-label={`Remove ${rowLabel(r)}`}
                      disabled={busy}
                      onClick={() => call("DELETE", { id: r.id }, r.id, r)}
                    >
                      ×
                    </button>
                  </span>
                </div>
              )}
              {problemAt === r.id && problemRow}
            </Fragment>
          ))}
          {!shown.length && !error && (
            <p className="row team-empty">Nobody here. Add someone below, or reset the demo.</p>
          )}
        </div>
      )}

      <AddPerson busy={busy} onAdd={(person) => call("POST", person, "form")} />
      {problemAt === "form" && problemRow}
    </div>
  );
}
