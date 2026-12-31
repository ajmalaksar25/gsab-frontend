"use client";

import { useEffect, useRef } from "react";

export default function CopyCodeButtons({ children, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const buttons = [...ref.current.querySelectorAll("pre")].map((pre) => {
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
        clearTimeout(timer);
        timer = setTimeout(() => {
          button.textContent = "Copy";
        }, 1400);
      });
      pre.appendChild(button);
      return button;
    });
    return () => buttons.forEach((button) => button.remove());
  }, []);

  return (
    <div ref={ref} className={`copycode-host ${className}`.trim()}>
      {children}
    </div>
  );
}
