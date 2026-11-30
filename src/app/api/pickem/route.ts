import { NextRequest, NextResponse } from "next/server";
import { underRateLimit } from "@/lib/news/push";
import { clientIp, readSmallJson, safeEqual } from "@/lib/security";
import { banByNickname, isPickemConfigured, join, makePick, myPicks, recordResult, removePick } from "@/lib/pickem/store";
import { weekId } from "@/lib/pickem/rules";
import { createLeague, joinLeague, leaveLeague, myLeagues } from "@/lib/pickem/leagues";

export const dynamic = "force-dynamic";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Per-IP hourly limits by action. */
const LIMITS: Record<string, number> = { join: 10, pick: 200, unpick: 200, me: 300, "league-create": 10, "league-join": 30, "league-leave": 30 };

/**
 * One endpoint for the pick'em, keyed by `action`. The player token travels in the JSON body, never
 * in a URL, so it doesn't end up in logs or browser history.
 */
export async function POST(request: NextRequest) {
  if (!isPickemConfigured()) return bad("The pick'em isn't available right now.", 503);
  let body: Record<string, unknown>;
  try {
    body = ((await readSmallJson(request)) ?? {}) as Record<string, unknown>;
  } catch {
    return bad("Invalid JSON body");
  }
  const action = typeof body.action === "string" ? body.action : "";

  // Admin actions (moderation, manual results) use the same secret as the scheduled ingest job.
  if (action === "ban" || action === "result") {
    const secret = process.env.NEWS_INGEST_SECRET;
    if (!secret || !safeEqual(request.headers.get("x-admin-secret"), secret)) return bad("Unauthorized", 401);
    if (action === "ban") return NextResponse.json({ ok: await banByNickname(String(body.nickname ?? "")) });
    const s = body.score as Record<string, unknown> | undefined;
    if (!s || typeof s.slug !== "string" || typeof s.home !== "string" || typeof s.away !== "string") return bad("Missing score");
    await recordResult(String(body.league), {
      slug: s.slug,
      home: s.home,
      away: s.away,
      homeScore: Number(s.homeScore),
      awayScore: Number(s.awayScore),
      final: s.final === true,
    });
    return NextResponse.json({ ok: true });
  }

  const limit = LIMITS[action];
  if (!limit) return bad("Unknown action");
  if (!(await underRateLimit(`pickem:${action}:${clientIp(request.headers)}`, limit, 3600))) return bad("Too many requests. Try again later.", 429);

  if (action === "join") {
    const res = await join(body.nickname);
    return res.ok ? NextResponse.json(res.value) : bad(res.error, res.status);
  }
  if (action === "pick") {
    const res = await makePick(body.token, body);
    return res.ok ? NextResponse.json({ pick: res.value }) : bad(res.error, res.status);
  }
  if (action === "unpick") {
    const res = await removePick(body.token, body.gameKey);
    return res.ok ? NextResponse.json({ ok: true }) : bad(res.error, res.status);
  }
  if (action === "league-create") {
    const res = await createLeague(body.token, body.name);
    return res.ok ? NextResponse.json({ league: res.value }) : bad(res.error, res.status);
  }
  if (action === "league-join") {
    const res = await joinLeague(body.token, body.code);
    return res.ok ? NextResponse.json({ league: res.value }) : bad(res.error, res.status);
  }
  if (action === "league-leave") {
    const res = await leaveLeague(body.token, body.code);
    return res.ok ? NextResponse.json({ ok: true }) : bad(res.error, res.status);
  }
  const mine = await myPicks(body.token, weekId(new Date()));
  if (!mine) return bad("Unknown player", 401);
  return NextResponse.json({ ...mine, leagues: await myLeagues(mine.player) });
}
