import "server-only";
import { cookies } from "next/headers";
import { TIME_ZONE_COOKIE, todayIn } from "@/lib/dates";

/**
 * Today for the player making this request: the date in the time zone their
 * browser saved (TimeZoneSync), else UTC. The cookie only picks which of the
 * playable dates to show; routes still check isPlayableDate on anything posted.
 */
export async function requestToday(): Promise<string> {
  const store = await cookies();
  return todayIn(store.get(TIME_ZONE_COOKIE)?.value);
}
