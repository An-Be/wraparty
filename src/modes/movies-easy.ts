import { moviesCopy } from "./movies";
import type { ModeCopy } from "./types";

// Movies Easy: the same game and rules as Movies, with its own daily pair of
// big, recent stars (scripts/seed/pairs-easy.txt). Reached with the Easy mode
// switch on the Movies page, not a card of its own.
export const moviesEasyCopy: ModeCopy = {
  ...moviesCopy,
  slug: "movies-easy",
  name: "Movies Easy",
  easyMode: undefined,
  easyOf: "movies",
};
