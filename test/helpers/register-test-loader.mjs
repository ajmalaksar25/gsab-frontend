import { register } from "node:module";

let registered = false;

export function registerTestLoader() {
  if (registered) return;
  register(new URL("./module-loader.mjs", import.meta.url));
  registered = true;
}
