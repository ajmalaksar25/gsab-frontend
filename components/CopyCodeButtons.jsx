"use client";

import { useEffect, useRef } from "react";

export default function CopyCodeButtons({ children, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const installed = [];

    const install = (pre) => {
      if (!(pre instanceof HTMLElement) || pre.dataset.copyReady === "true") return;
      pre.dataset.copyReady = "true";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "code-copy";
      button.setAttribute("aria-label", "Copy code");
      button.textContent = "Copy";
      let timer = null;
      button.addEventListener("click", async () => {
        const clone = pre.cloneNode(true);
        clone.querySelectorAll(".code-copy").forEach((el) => el.remove());
        try {
          await navigator.clipboard.writeText(clone.textContent.trim());
          button.textContent = "Copied";
          button.classList.add("is-copied");
          clearTimeout(timer);
          timer = setTimeout(() => {
            button.textContent = "Copy";
            button.classList.remove("is-copied");
          }, 1400);
        } catch {
          button.textContent = "Select it";
          clearTimeout(timer);
          timer = setTimeout(() => {
            button.textContent = "Copy";
          }, 1400);
        }
      });
      pre.appendChild(button);
      installed.push({ pre, button });
    };

    const installAll = () => root.querySelectorAll("pre").forEach(install);
    installAll();

    const observer = new MutationObserver(installAll);
    observer.observe(root, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      for (const { pre, button } of installed) {
        button.remove();
        delete pre.dataset.copyReady;
      }
    };
  }, []);

  return (
    <div ref={ref} className={`copycode-host ${className}`.trim()}>
      {children}
    </div>
  );
}
