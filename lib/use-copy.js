import { useRef, useState } from "react";

import { say } from "./say";

export function useCopy() {
  const [copied, setCopied] = useState("");
  const timer = useRef(0);

  async function copy(text) {
    const result = await navigator.clipboard.writeText(text).then(
      () => "Copied",
      () => "Not copied",
    );
    say(result);
    setCopied(result);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(""), 1500);
  }

  return [copied, copy, setCopied];
}
