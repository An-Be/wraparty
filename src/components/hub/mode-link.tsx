"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { readStorage, storageKeys, subscribeStorage } from "@/lib/local-store";

/**
 * The hub card's link: to the mode, or to its easy version when that's what
 * this device last picked with the Easy mode switch. The server renders the
 * main mode's link; the browser swaps it after reading the saved choice.
 */
export function ModeLink({
  slug,
  easySlug,
  className,
  children,
}: {
  slug: string;
  easySlug: string | null;
  className?: string;
  children: ReactNode;
}) {
  const easy = useSyncExternalStore(
    subscribeStorage,
    () => easySlug !== null && readStorage(storageKeys.easy(slug)) === "1",
    () => false,
  );
  return (
    <Link href={`/${easy && easySlug ? easySlug : slug}`} className={className}>
      {children}
    </Link>
  );
}
