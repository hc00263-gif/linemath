"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { isResultCardTool } from "@/lib/shareCards";

/**
 * Shares a link that reopens this calculator with the current inputs filled in. Calculators with a
 * result card share a /r/ link, which previews as an image of the result in chat and social apps.
 * Phones get the native share sheet; elsewhere the link is copied. The calculator URL is also written
 * to the address bar, so it can still be copied by hand if the clipboard is blocked.
 */
export function ShareButton({ params }: { params: Record<string, string> }) {
  const pathname = usePathname();
  const [state, setState] = useState<"idle" | "copied" | "shared" | "failed">("idle");

  async function share() {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== "") query.set(key, value);
    }
    // Inside an embed, share the real calculator page rather than the (noindex) embed URL.
    const embedded = pathname.startsWith("/embed/");
    const sharePath = embedded ? pathname.slice("/embed".length) : pathname;
    const origin = embedded ? "https://www.linemath.com" : window.location.origin;
    const tool = sharePath.replace(/^\//, "");
    const calculatorUrl = `${origin}${sharePath}?${query.toString()}`;
    const url = isResultCardTool(tool) ? `${origin}/r/${tool}?${query.toString()}` : calculatorUrl;
    if (!embedded) window.history.replaceState(null, "", calculatorUrl);

    const touch = window.matchMedia?.("(pointer: coarse)").matches;
    if (touch && typeof navigator.share === "function") {
      try {
        await navigator.share({ url, title: "My result on LineMath" });
        setState("shared");
      } catch {
        // Share sheet dismissed: nothing to report.
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        setState("copied");
      } catch {
        setState("failed");
      }
    }
    window.setTimeout(() => setState("idle"), 2500);
  }

  return (
    <button
      type="button"
      onClick={share}
      className="press min-h-10 self-start rounded-full bg-field px-4 py-2 text-[15px] font-semibold text-ink transition-colors hover:bg-accent hover:text-accent-ink"
      aria-live="polite"
    >
      {state === "copied"
        ? "Link copied ✓"
        : state === "shared"
          ? "Shared ✓"
          : state === "failed"
            ? "Copy the link from your address bar"
            : "Share this result"}
    </button>
  );
}
