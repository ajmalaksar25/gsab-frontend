"use client";

import { useEffect, useRef } from "react";

import { say } from "../lib/say";

export default function CopyCodeButtons({ children, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const blocks = [...ref.current.querySelectorAll("pre")];
    const buttons = blocks.map((pre) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "code-copy";
      button.setAttribute("aria-label", "Copy code");
      button.textContent = "Copy";
      let timer = 0;
      button.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(pre.querySelector("code").textContent.trim());
          button.textContent = "Copied";
        } catch {
          button.textContent = "Select it";
        }
        say(button.textContent);
        clearTimeout(timer);
        timer = setTimeout(() => {
          button.textContent = "Copy";
        }, 1400);
      });
      pre.appendChild(button);
      return button;
    });
    // Safari gives a scrolling block no focus of its own, so arrow keys could not scroll it.
    const watch = new ResizeObserver((entries) => {
      for (const { target } of entries) target.tabIndex = target.scrollWidth > target.clientWidth ? 0 : -1;
    });
    for (const pre of blocks) for (const box of [pre, pre.querySelector("code")]) watch.observe(box);
    return () => {
      watch.disconnect();
      buttons.forEach((button) => button.remove());
    };
  }, []);

  return (
    <div ref={ref} className={`copycode-host ${className}`.trim()}>
      {children}
    </div>
  );
}
