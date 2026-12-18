import { hintSchema, type HintResult } from "@/lib/chain";
import { isPlayableDate } from "@/lib/dates";
import { getClientIp } from "@/lib/server/client-ip";
import { json, notFound, parseJsonBody, rejectCrossSite, tooManyRequests } from "@/lib/server/http";
import { rejectIfClosed } from "@/lib/server/launch";
import { liveModeFrom } from "@/lib/server/modes";
import { sourceUnavailable } from "@/lib/server/modes/source";
import { getPuzzleForDate } from "@/lib/server/puzzles";
import { checkRateLimit } from "@/lib/server/rate-limit";

type Ctx = { params: Promise<{ date: string }> };

// Suggests a next pick for the step a player is on (?mode=movies). Writes
// nothing, but each call can cost an upstream request, so it gets the full
// mutating-route treatment, like validate-step.
export async function POST(req: Request, { params }: Ctx) {
  const closed = rejectIfClosed();
  if (closed) return closed;

  const blocked = rejectCrossSite(req);
  if (blocked) return blocked;

  const { date } = await params;
  if (!isPlayableDate(date)) return notFound();

  const limit = await checkRateLimit(`hint:${getClientIp(req)}`, { limit: 30, windowSeconds: 60 });
  if (!limit.allowed) return tooManyRequests(limit.retryAfterSeconds);

  const mode = await liveModeFrom(req);
  if (!mode) return notFound();

  const body = await parseJsonBody(req, hintSchema);
  if (!body.ok) return body.response;

  // The goal comes from the puzzle, never the request.
  const puzzle = await getPuzzleForDate(mode.id, date);
  if (!puzzle) return notFound();

  try {
    const node = await mode.adapter.hint(body.data.kind, body.data.fromId, new Set(body.data.exclude), puzzle.entityB.id);
    return json({ node } satisfies HintResult);
  } catch (error) {
    return sourceUnavailable(error);
  }
}
