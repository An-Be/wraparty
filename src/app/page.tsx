import { ModeCard } from "@/components/hub/mode-card";
import { SettingUp } from "@/components/site/setting-up";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { SectionLabel } from "@/components/ui/section-label";
import { Shell } from "@/components/ui/shell";
import { site } from "@/config/site";
import { gameIsOpen } from "@/lib/server/launch";
import { getLiveModes } from "@/lib/server/puzzles";
import { requestToday } from "@/lib/server/today";
import { modeCopy } from "@/modes";

// The arcade: today's live games, then a promise of more. Each plays at /[mode].
export default async function Hub() {
  // Before launch, production shows the setting-up screen without touching the database.
  if (!gameIsOpen()) return <SettingUp />;

  const live = await getLiveModes();
  const liveSlugs = new Set(live.map((m) => m.slug));
  // Easy versions get no card of their own: the main mode's card leads to them.
  const modes = live.filter((m) => !modeCopy(m.slug)?.easyOf);
  const easySlugFor = (slug: string) => {
    const easy = modeCopy(slug)?.easyMode;
    return easy && liveSlugs.has(easy) ? easy : null;
  };
  const today = await requestToday();

  return (
    <>
      <SiteHeader />
      <Shell>
        <main className="flex flex-1 flex-col gap-10 py-8">
          <div className="flex flex-col gap-3">
            <h1 className="display text-5xl">{site.slogan}</h1>
            <p className="text-sm text-mute">
              One pair a day per game, same for everyone. Link them in as few steps as you can.
            </p>
          </div>
          <section>
            <SectionLabel n="01">Today&apos;s games</SectionLabel>
            <ul className="flex flex-col border-t border-ink">
              {modes.map((mode) => (
                <ModeCard key={mode.slug} mode={mode} today={today} easySlug={easySlugFor(mode.slug)} />
              ))}
              <li className="border-b border-dashed border-faint py-5">
                <p className="display text-2xl text-faint">More coming soon.</p>
              </li>
            </ul>
          </section>
        </main>
        <SiteFooter />
      </Shell>
    </>
  );
}
