"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { connect } from "gsab-js";
import { useSheet } from "gsab-js/react";

import { DEMO_SHEET_ID, DEMO_SHEET_URL, ROLES, SEED_ROWS, STATUSES } from "../lib/demo-shared";
import { cellOf } from "./FormulaBar";
import { say } from "../lib/say";
import { usePauseWhenHidden } from "../lib/use-pause-when-hidden";

const db = connect(DEMO_SHEET_ID).sheet();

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

const UNSURE = "Look at the table before you try again: the change may still have been saved.";

async function write(method, body) {
  const res = await fetch("/api/demo", {
    method,
    headers: { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  }).catch(() => {
    throw new Error(`The server did not answer. ${UNSURE}`);
  });
  const data = await res.json().catch(() => null);
  if (!data || (!res.ok && !data.error)) throw new Error(`The server gave no clear answer (${res.status}). ${UNSURE}`);
  if (!res.ok) throw new Error(data.error);
  return data;
}

const EMPTY = { name: "", email: "", role: "member" };

/** A cell that lights up when the sheet brings a new value for it. */
function Cell({ name, value, live, children }) {
  const ref = useRef(null);
  const last = useRef(undefined);

  useEffect(() => {
    const before = last.current;
    last.current = live ? value : undefined;
    if (before === undefined || before === value) return;
    const tint = "var(--people-tint)";
    ref.current.animate([{ backgroundColor: tint }, { backgroundColor: tint, offset: 0.8, easing: "ease-out" }, {}], 1000);
  }, [value, live]);

  return (
    <span ref={ref} className={`team__${name}`} role="cell">
      {children ?? value}
    </span>
  );
}

function Choice({ value, options, onSave, ...props }) {
  const [picked, setPicked] = useState(null);

  async function pick(e) {
    const next = e.target.value;
    setPicked(next);
    await onSave(next);
    setPicked((now) => (now === next ? null : now));
  }

  return (
    <select {...props} value={picked ?? value} onChange={pick}>
      {options.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}

function AddPerson({ busy, onAdd }) {
  const [form, setForm] = useState(EMPTY);

  async function add(e) {
    e.preventDefault();
    if (busy) return;
    if (await onAdd(form)) setForm((now) => (now === form ? EMPTY : now));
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
      <button className="btn" type="submit" aria-disabled={busy}>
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
  const [problem, setProblem] = useState(null);
  const [removed, setRemoved] = useState(null);
  const undoRef = useRef(null);
  const queue = useRef(Promise.resolve());
  const unreachable = Boolean(error);
  const live = !loading && !unreachable;
  const wasUnreachable = useRef(false);

  useEffect(() => {
    if (unreachable === wasUnreachable.current) return;
    wasUnreachable.current = unreachable;
    say(unreachable ? "Sheet unreachable, trying again." : "Live from Google Sheets.");
  }, [unreachable]);

  useEffect(() => undoRef.current?.focus({ preventScroll: true }), [removed]);

  function call(...args) {
    queue.current = queue.current.then(() => send(...args));
    return queue.current;
  }

  async function send(method, body, at, news, nowRemoved = null) {
    const row = document.activeElement?.closest(".row") ?? document.querySelector(".team-bar");
    setBusy(true);
    setProblem(null);
    try {
      const data = await write(method, body);
      showCall(row, method, data.row ?? body);
      setRemoved(nowRemoved);
      await refresh();
      say(news);
      return data;
    } catch (e) {
      setProblem({ at, message: e.message });
      return null;
    } finally {
      setBusy(false);
    }
  }

  function remove(r) {
    if (!busy) call("DELETE", { id: r.id }, r.id, `Removed ${rowLabel(r)}.`, r);
  }

  async function undo() {
    if (busy) return;
    const { name, email, role, status } = removed;
    const data = await call("POST", { name, email, role, status }, removed.id, `${rowLabel(removed)} is back.`);
    if (data) requestAnimationFrame(() => document.getElementById(`remove-${data.row.id}`)?.focus());
  }

  function reset() {
    if (!busy && confirm("Put the four sample people back? This removes everyone else's edits too.")) {
      call("PUT", undefined, "bar", "The four sample people are back.");
    }
  }

  // While the sheet loads, the sample rows hold its space so the page does not jump.
  const sorted = [...(loading ? SEED_ROWS : rows)].sort((a, b) => Number(a.id) - Number(b.id));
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
            ? `Sheet unreachable, trying again${sorted.length ? ". These are the last known rows" : ""}`
            : loading
              ? "Reading the sheet…"
              : "Live from Google Sheets"}
          {!loading && sorted.length > 0 && `: ${sorted.length} people, ${active} active`}
        </p>
        <a href={DEMO_SHEET_URL} target="_blank" rel="noreferrer">
          Open the actual sheet ↗
        </a>
        <button type="button" className="plain" aria-disabled={busy} onClick={reset}>
          Reset demo
        </button>
        <p className="team-bar__notice">
          Public sheet: use made-up names and emails. Anyone can see, edit, delete or reset what you
          enter.
        </p>
      </div>

      {problemAt === "bar" && problemRow}

      <div className="team" inert={loading} role="table" aria-label="Team directory" data-fx='useSheet(db, { key: "id", interval: 2500 })'>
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
                  <button ref={undoRef} type="button" className="plain" aria-disabled={busy} onClick={undo}>
                    Undo
                  </button>
                </span>
              </div>
            ) : (
              <div className="row team__row" role="row">
                <span className="team__id" role="cell">{String(r.id)}</span>
                <Cell name="name" value={String(r.name ?? "")} live={live} />
                <Cell name="email" value={String(r.email ?? "")} live={live} />
                <Cell name="role" value={String(r.role ?? "member")} live={live}>
                  <Choice
                    aria-label={`Role for ${rowLabel(r)}`}
                    value={String(r.role ?? "member")}
                    options={ROLES}
                    onSave={(role) => call("PATCH", { id: r.id, role }, r.id, `${rowLabel(r)}: role ${role}.`)}
                  />
                </Cell>
                <Cell name="status" value={String(r.status ?? "active")} live={live}>
                  <Choice
                    aria-label={`Status for ${rowLabel(r)}`}
                    className={`is-${String(r.status)}`}
                    value={String(r.status ?? "active")}
                    options={STATUSES}
                    onSave={(status) => call("PATCH", { id: r.id, status }, r.id, `${rowLabel(r)}: status ${status}.`)}
                  />
                </Cell>
                <span className="team__del" role="cell">
                  <button
                    id={`remove-${r.id}`}
                    type="button"
                    title="Remove"
                    aria-label={`Remove ${rowLabel(r)}`}
                    aria-disabled={busy}
                    onClick={() => remove(r)}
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

      <AddPerson busy={busy} onAdd={(person) => call("POST", person, "form", `Added ${person.name}.`)} />
      {problemAt === "form" && problemRow}
    </div>
  );
}
