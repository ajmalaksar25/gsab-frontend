import { useRef, useState } from "react";

import { say } from "./say";

export function useCopy(text) {
  const [last, setLast] = useState(null);
  const timer = useRef(0);

  async function copy() {
    const label = await navigator.clipboard.writeText(text).then(
      () => "Copied",
      () => "Not copied",
    );
    say(label);
    setLast({ text, label });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLast(null), 1500);
  }

  return [last?.text === text ? last.label : "", copy];
}
