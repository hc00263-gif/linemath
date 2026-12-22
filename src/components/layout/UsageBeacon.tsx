"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { recordUse } from "@/lib/usage/client";
import { toolForPath } from "@/lib/usage/events";

const FIRST_VISIT_KEY = "linemath:first-visit";

/**
 * Counts real use: a tool counts when someone types in it or clicks inside it, and a visit counts once a
 * person touches the page. Only trusted input events qualify, which scripted visits don't produce.
 */
export function UsageBeacon() {
  const pathname = usePathname();
  useEffect(() => {
    const onUse = (e: Event) => {
      if (!e.isTrusted) return;
      recordUse("engaged");
      try {
        const today = new Date().toDateString();
        const first = localStorage.getItem(FIRST_VISIT_KEY);
        if (!first) localStorage.setItem(FIRST_VISIT_KEY, today);
        else if (first !== today) recordUse("returning");
      } catch {}
      const tool = toolForPath(pathname);
      // The prop checker counts itself, once a player is opened.
      const inTool = e.target instanceof Element && e.target.closest("main input, main select, main textarea, main button, main [data-ui]");
      if (tool && tool !== "prop-checker" && inTool) recordUse(tool);
    };
    const options = { capture: true, passive: true } as const;
    for (const type of ["pointerdown", "keydown"]) document.addEventListener(type, onUse, options);
    return () => {
      for (const type of ["pointerdown", "keydown"]) document.removeEventListener(type, onUse, options);
    };
  }, [pathname]);
  return null;
}
