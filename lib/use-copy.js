import { useState } from "react";

import { say } from "./say";

/** [copied, copy(text), setCopied]: `copied` says how the last copy went, for a moment. */
export function useCopy() {
  const [copied, setCopied] = useState("");

  async function copy(text) {
    const result = await navigator.clipboard.writeText(text).then(
      () => "Copied",
      () => "Not copied",
    );
    say(result);
    setCopied(result);
    setTimeout(() => setCopied(""), 1500);
  }

  return [copied, copy, setCopied];
}
