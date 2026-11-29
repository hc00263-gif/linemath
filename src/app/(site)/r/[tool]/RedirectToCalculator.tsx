"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Sends people straight on to the calculator; link-preview crawlers don't run scripts, so they keep the card. */
export function RedirectToCalculator({ href }: { href: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(href);
  }, [router, href]);
  return null;
}
