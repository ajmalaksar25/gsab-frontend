import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

import { SheetManager } from "gsab-js";

const css = fs.readFileSync("app/globals.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const sources = ["app", "components"].flatMap((dir) =>
  fs
    .readdirSync(dir, { recursive: true })
    .filter((file) => file.endsWith(".jsx"))
    .map((file) => [`${dir}/${file}`, fs.readFileSync(`${dir}/${file}`, "utf8")]),
);

function values(property) {
  return [...css.matchAll(new RegExp(`(?<![\\w-])${property}:\\s*([^;]+);`, "g"))].map((m) => m[1].trim());
}

function offenders(property, allowed) {
  return values(property).filter((value) => !allowed(value));
}

test("corners are square: use border-radius: 0", () => {
  assert.deepEqual(offenders("border-radius", (value) => value === "0"), []);
});

test("shadows mark a selection and never blur: use inset 0 0 0 2px var(--people)", () => {
  const hard = /^(inset )?-?\w+ -?\w+ 0( 2px)? var\(--(people|front)\)$/;
  assert.deepEqual(offenders("box-shadow", (value) => value === "none" || hard.test(value)), []);
});

test("gradients only draw flat fills and grid lines, never a blend of two colours", () => {
  const gradients = css.match(/(linear|radial|conic)-gradient\((?:[^()]|\([^()]*\))*\)/g) ?? [];
  const blends = gradients.filter((gradient) => {
    const colours = gradient
      .slice(gradient.indexOf("(") + 1, -1)
      .split(/,(?![^(]*\))/)
      .map((part) => part.trim().replace(/ 1px$/, ""))
      .filter((part) => !part.startsWith("to "));
    return new Set(colours).size > 1 && !gradient.includes("1px, transparent 1px");
  });
  assert.deepEqual(blends, []);
});

test("Recursive is the only family: set --voice-people or --voice-code instead of a second font", () => {
  assert.deepEqual(offenders("font-family", (value) => /^(var\(--font\)|inherit)/.test(value)), []);
});

test("controls move for 120 to 300 ms with var(--ease)", () => {
  const isControl = (value) => !value.startsWith("transform 0.4s") && value !== "none";
  const bad = ["transition", "animation"]
    .flatMap(values)
    .filter(isControl)
    .filter((value) =>
      value.split(/,(?![^(]*\))/).some((part) => {
        const seconds = Number(part.match(/([\d.]+)s/)?.[1]);
        return seconds < 0.12 || seconds > 0.3 || !part.includes("var(--ease)");
      }),
    );
  assert.deepEqual(bad, []);
});

test("the formula bar shows calls that GSAB has", () => {
  const camel = (name) => name.replace(/_(\w)/g, (_, letter) => letter.toUpperCase());
  const calls = sources.flatMap(([file, text]) =>
    [...text.matchAll(/await (?:db|serverDb)\.(\w+)\(/g)].map((m) => [file, m[1]]),
  );
  assert.ok(calls.length > 5);
  const unknown = calls.filter(([, name]) => typeof SheetManager.prototype[camel(name)] !== "function");
  assert.deepEqual(unknown, []);
});

test("page text has no exclamation marks", () => {
  const shouted = sources.flatMap(([file, text]) =>
    [...text.matchAll(/>[^<>{}=]*[a-z]!(?=[\s<])/g)].map((m) => `${file}: ${m[0]}`),
  );
  assert.deepEqual(shouted, []);
});
