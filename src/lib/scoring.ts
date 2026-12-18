import type { ChainNode } from "./chain";
import { shareDateLabel } from "./dates";

// Friendly scoring: tiers, not raw numbers. Matches the VsPar enum in schema.prisma.
export type Tier = "UNDER" | "PAR" | "OVER";

export function tierFor(links: number, par: number): Tier {
  if (links < par) return "UNDER";
  if (links === par) return "PAR";
  return "OVER";
}

export const tierCopy: Record<Tier, { label: string; line: string }> = {
  UNDER: { label: "Under par", line: "You found a shorter route than we did." },
  PAR: { label: "Par", line: "Right on the shortest route we know." },
  OVER: { label: "Over par", line: "The scenic route. Still a wrap." },
};

/**
 * One square per link: green up to par, yellow past it. Short chains are padded
 * with white squares to par + 2, so the grid always shows how much room was left.
 * "4 links, par 3" -> 🟩🟩🟩🟨⬜
 */
export function emojiGrid(links: number, par: number): string {
  const squares: string[] = [];
  for (let i = 0; i < links; i++) squares.push(i < par ? "🟩" : "🟨");
  while (squares.length < par + 2) squares.push("⬜");
  return squares.join("");
}

function surname(name: string): string {
  return name.trim().split(/\s+/).at(-1) ?? name;
}

/** "1 hint", "2 hints". */
export function hintLabel(hints: number): string {
  return `${hints} ${hints === 1 ? "hint" : "hints"}`;
}

export function shareText({
  modeName,
  date,
  entityAName,
  entityBName,
  par,
  chain,
  hints = 0,
  url,
}: {
  /** "Movies": the share line reads "Wraparty Movies 10/09: ..." */
  modeName: string;
  date: string;
  entityAName: string;
  entityBName: string;
  par: number;
  chain: readonly ChainNode[];
  /** Hints used; shown in the headline so a hinted run reads as one. */
  hints?: number;
  url?: string;
}): string {
  const links = chain.filter((n) => n.kind === "via").length;
  const head = `Wraparty ${modeName} ${shareDateLabel(date)}: ${surname(entityAName)} → ${surname(entityBName)} in ${links} (par ${par}${hints > 0 ? `, ${hintLabel(hints)}` : ""}) ${emojiGrid(links, par)}`;
  const path = chain.map((n) => n.name).join(" → ");
  return [head, path, url].filter(Boolean).join("\n");
}
