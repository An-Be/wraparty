import "server-only";
import type { ChainNode, NodeKind, PathStep, ValidateStepBody, ValidateStepResult } from "@/lib/chain";
import type { SearchResult } from "@/lib/search-schema";

/**
 * The facts behind one game mode. The engine (routes, chain rules, UI) only
 * ever talks to a mode through this. Every method checks against the source's
 * full data, never the bounded graph the seed script uses for par.
 */
export type ModeAdapter = {
  /** Autocomplete for the next pick. */
  search(kind: NodeKind, query: string): Promise<SearchResult[]>;
  /** Is this one link real? Returns the node to add, or why not. */
  validateStep(body: ValidateStepBody): Promise<ValidateStepResult>;
  /**
   * A suggested next pick of `kind` linked to `fromId` that heads toward
   * `targetId` (today's goal), skipping `exclude`. Null when there's nothing
   * left to suggest. Only a nudge: the pick still goes through validateStep.
   */
  hint(kind: NodeKind, fromId: string, exclude: ReadonlySet<string>, targetId: string): Promise<ChainNode | null>;
  /** Re-checks every link of a finished chain (shape is checked before this). */
  validatePath(path: readonly PathStep[]): Promise<string | null>;
};
