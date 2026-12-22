import { Header } from "@/components/layout/Header";
import { RGFooter } from "@/components/layout/RGFooter";
import { RevealObserver } from "@/components/layout/RevealObserver";
import { UsageBeacon } from "@/components/layout/UsageBeacon";
import { SlipBar } from "@/components/odds/SlipBar";

/** Chrome for every normal site page. Embed pages live outside this group so they render bare. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <span id="top" />
      <Header />
      <main className="flex-1">{children}</main>
      <RGFooter />
      <SlipBar />
      <RevealObserver />
      <UsageBeacon />
    </>
  );
}
