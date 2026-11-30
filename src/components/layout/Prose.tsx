import { ReactNode } from "react";

/** Small typographic building blocks for calculator explainers and guides. */
export function H2({ children }: { children: ReactNode }) {
  return <h2 className="mt-8 font-display text-[clamp(30px,3.2vw,44px)] leading-[0.95] font-extrabold tracking-tight text-ink uppercase">{children}</h2>;
}

export function P({ children }: { children: ReactNode }) {
  return <p>{children}</p>;
}

/** A formula or worked-example line, set as code on a filled block. */
export function Formula({ children }: { children: ReactNode }) {
  return (
    <pre className="overflow-x-auto rounded-lg bg-field px-5 py-4 font-code text-[15px] leading-relaxed whitespace-pre-wrap text-ink">
      <code>{children}</code>
    </pre>
  );
}

export function UL({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-2 pl-5 marker:text-accent">{children}</ul>;
}
