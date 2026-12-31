"use client";

import { useEffect } from "react";
import { connect } from "gsab-js";
import { useSheet } from "gsab-js/react";

import { DEMO_SHEET_ID } from "../lib/demo-shared";
import { usePauseWhenHidden } from "../lib/use-pause-when-hidden";

const db = connect(DEMO_SHEET_ID).sheet();

export default function TeamFeed({ section, onRows }) {
  const { rows, loading, cache } = useSheet(db, { key: "id", interval: 3000 });
  usePauseWhenHidden(cache, section);

  useEffect(() => {
    if (!loading && rows.length > 0) onRows(rows);
  }, [loading, rows, onRows]);

  return null;
}
