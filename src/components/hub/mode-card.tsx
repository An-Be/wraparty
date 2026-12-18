import { HeaderStreak } from "@/components/game/header-streak";
import { ModeLink } from "@/components/hub/mode-link";
import { buttonVariants } from "@/components/ui/button";
import type { ModeCard as ModeCardData } from "@/lib/server/puzzles";
import { cn } from "@/lib/utils";

/**
 * One live game on the hub: "Movies · live", its tagline, and today's link.
 * `easySlug` is its live easy version, if any: the link follows the device's
 * Easy mode choice.
 */
export function ModeCard({ mode, today, easySlug }: { mode: ModeCardData; today: string; easySlug: string | null }) {
  return (
    <li className="border-b border-ink">
      <ModeLink slug={mode.slug} easySlug={easySlug} className="group flex flex-col gap-3 py-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="display text-4xl">
            {mode.name} <span className="text-faint">· {mode.statusLabel}</span>
          </h2>
          <span className="label shrink-0 text-mute">
            <HeaderStreak mode={mode.slug} today={today} />
          </span>
        </div>
        <p className="text-sm text-mute">{mode.tagline}</p>
        <span className={cn(buttonVariants(), "self-start group-hover:brightness-90")}>Play today</span>
      </ModeLink>
    </li>
  );
}
