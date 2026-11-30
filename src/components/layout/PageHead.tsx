import { ReactNode } from "react";

/** The large title and lead used at the top of tool pages (quiz, pick'em, odds hub). */
export function PageHead({ title, children, note }: { title: string; children?: ReactNode; note?: ReactNode }) {
  return (
    <div className="flex flex-col">
      {note && <p className="mb-6 text-[15px] text-ink-dim">{note}</p>}
      <h1 className="max-w-[16ch] font-display text-[clamp(44px,6.2vw,100px)] leading-[0.88] font-extrabold tracking-[-0.02em] uppercase">{title}</h1>
      {children && <div className="after-mask mt-6 max-w-[56ch] text-[19px] leading-snug sm:text-[21px]">{children}</div>}
    </div>
  );
}
