"use client";

import { useRouter } from "next/navigation";
import { useId } from "react";
import { Switch } from "@/components/ui/switch";
import { storageKeys, writeStorage } from "@/lib/local-store";
import { track } from "@/lib/track";

/**
 * The Easy mode switch on a mode's page. Easy is its own mode (its own pair,
 * solves and streak), so the switch moves between the two pages and remembers
 * the choice on this device for the hub card (ModeLink).
 */
export function EasyToggle({ baseSlug, easySlug, on }: { baseSlug: string; easySlug: string; on: boolean }) {
  const router = useRouter();
  const id = useId();
  function onChange(next: boolean) {
    writeStorage(storageKeys.easy(baseSlug), next ? "1" : "0");
    track("easy_toggled", { mode: baseSlug, on: next });
    router.push(`/${next ? easySlug : baseSlug}`);
  }
  return (
    <div className="flex items-center justify-end gap-3">
      <label htmlFor={id} className="label text-mute">
        Easy mode
      </label>
      <Switch id={id} checked={on} onCheckedChange={onChange} />
    </div>
  );
}
