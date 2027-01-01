"use client";

import { useSyncExternalStore } from "react";

const KEY = "gsab-lang";
const EVENT = "gsab-lang-change";
let inMemory = null;

function read() {
  if (inMemory) return inMemory;
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function subscribe(update) {
  window.addEventListener(EVENT, update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener(EVENT, update);
    window.removeEventListener("storage", update);
  };
}

function select(language) {
  try {
    localStorage.setItem(KEY, language);
    inMemory = null;
  } catch {
    inMemory = language;
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useLanguage() {
  return [useSyncExternalStore(subscribe, read, () => undefined), select];
}
