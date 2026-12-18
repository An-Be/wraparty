"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { isTimeZone, TIME_ZONE_COOKIE } from "@/lib/dates";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/**
 * Saves this browser's time zone in a cookie so the server shows the pair for
 * the player's own date (see src/lib/dates.ts). When it's new or has changed
 * (first visit, travel), the page re-renders once with the right date.
 * It's a time zone name only, nothing about the person, and never secret.
 */
export function TimeZoneSync() {
  const router = useRouter();
  useEffect(() => {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!isTimeZone(timeZone)) return;
    const saved = document.cookie
      .split("; ")
      .find((c) => c.startsWith(`${TIME_ZONE_COOKIE}=`))
      ?.slice(TIME_ZONE_COOKIE.length + 1);
    if (saved && decodeURIComponent(saved) === timeZone) return;
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${TIME_ZONE_COOKIE}=${encodeURIComponent(timeZone)}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure}`;
    router.refresh();
  }, [router]);
  return null;
}
