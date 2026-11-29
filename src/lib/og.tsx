import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

export interface OgCard {
  /** Small uppercase label above the title, e.g. "Free calculator". */
  kicker: string;
  title: string;
  subtitle?: string;
  /** Optional big readout, e.g. "+596" for a parlay result. */
  stat?: string;
  statLabel?: string;
}

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

/** The branded 1200x630 share card used for every page. Uses the system sans so the build never
 * depends on fetching a web font. */
export function renderOgCard(card: OgCard, init?: ResponseInit): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#0c0e11",
          backgroundImage: "linear-gradient(135deg, #0c0e11 0%, #15181d 60%, #2a1e08 100%)",
          color: "#f5f5f0",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontSize: 40, fontWeight: 800, letterSpacing: -1, textTransform: "uppercase" }}>
            <span>Line</span>
            <span style={{ color: "#f5a623" }}>Math</span>
          </div>
          <div style={{ display: "flex", fontSize: 24, color: "#f5a623", textTransform: "uppercase", letterSpacing: 2 }}>{clip(card.kicker, 40)}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", fontSize: card.title.length > 40 ? 64 : 80, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2, textTransform: "uppercase" }}>
            {clip(card.title, 70)}
          </div>
          {card.stat && (
            <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
              <span style={{ fontSize: 96, fontWeight: 800, color: "#f5a623" }}>{clip(card.stat, 16)}</span>
              {card.statLabel && <span style={{ fontSize: 32, color: "#a1a1aa" }}>{clip(card.statLabel, 50)}</span>}
            </div>
          )}
          {card.subtitle && <div style={{ display: "flex", fontSize: 30, color: "#a1a1aa", lineHeight: 1.35 }}>{clip(card.subtitle, 150)}</div>}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: "#71717a" }}>
          <span>linemath.com · free, no signup</span>
          <span>21+ · Gamble responsibly</span>
        </div>
      </div>
    ),
    { ...OG_SIZE, ...init },
  );
}
