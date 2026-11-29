import { NextRequest, NextResponse } from "next/server";
import { getHubLeague } from "@/lib/hub/leagues";
import { getHubBoard } from "@/lib/hub/store";
import { findGame, gamePath } from "@/lib/hub/games";
import { parseHubTime } from "@/lib/hub/slugs";
import { isPushConfigured, underRateLimit } from "@/lib/news/push";
import { alertableSides, findSide, isTriggered, targetDecimal } from "@/lib/alerts/match";
import { createAlert, deleteAlert } from "@/lib/alerts/store";
import { clientIp, isAllowedPushEndpoint, parsePushSubscription, readSmallJson } from "@/lib/security";
import type { MarketKey } from "@/lib/hub/types";

export const dynamic = "force-dynamic";

const HOURLY_LIMIT = 30;
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

async function guard(request: NextRequest): Promise<NextResponse | null> {
  if (!isPushConfigured()) return bad("Price alerts are not available right now.", 503);
  if (!(await underRateLimit(`alerts:${clientIp(request.headers)}`, HOURLY_LIMIT, 3600))) return bad("Too many requests. Try again later.", 429);
  return null;
}

/** Creates a price alert for one side of one game. Everything shown in the notification is derived
 * from the board here, never from the request. */
export async function POST(request: NextRequest) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  let body: Record<string, unknown>;
  try {
    body = (await readSmallJson(request)) as Record<string, unknown>;
  } catch {
    return bad("Invalid JSON body");
  }
  const subscription = parsePushSubscription(body?.subscription);
  if (!subscription) return bad("Missing or invalid push subscription");

  const league = typeof body.league === "string" ? getHubLeague(body.league) : undefined;
  if (!league || typeof body.game !== "string") return bad("Unknown game");
  const board = await getHubBoard(league.slug);
  const game = board ? findGame(board, body.game) : undefined;
  if (!game || parseHubTime(game.start).getTime() <= Date.now()) return bad("That game is no longer on the board", 404);

  const market = body.market as MarketKey;
  const point = typeof body.point === "number" ? body.point : null;
  const target = alertableSides(game).find((t) => t.market === market && t.selection === body.selection && t.point === point);
  if (!target) return bad("Unknown side");

  const american = Number(body.target);
  const decimal = targetDecimal(american);
  if (decimal == null) return bad("Enter a target in American odds, like +150 or -120");
  const side = findSide(game, target);
  if (side && isTriggered(side.best.decimal, decimal)) return bad("That price is already available. Pick a better target than the current best.", 422);

  const result = await createAlert(subscription, {
    ...target,
    league: league.slug,
    gameId: String(game.id),
    gamePath: gamePath(league.slug, game),
    matchup: `${game.away} vs ${game.home}`,
    target: american,
    targetDecimal: decimal,
  });
  if (!result.ok) return bad(result.error, result.status);
  return NextResponse.json({ alert: result.alert });
}

/** Removes an alert; only the browser that created it can. */
export async function DELETE(request: NextRequest) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  let body: Record<string, unknown>;
  try {
    body = (await readSmallJson(request)) as Record<string, unknown>;
  } catch {
    return bad("Invalid JSON body");
  }
  const { id, endpoint } = body ?? {};
  if (typeof id !== "string" || id.length > 64 || typeof endpoint !== "string" || !isAllowedPushEndpoint(endpoint)) return bad("Missing id or endpoint");
  await deleteAlert(id, endpoint);
  return NextResponse.json({ ok: true });
}
