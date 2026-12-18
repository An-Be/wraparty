import { describe, expect, it } from "vitest";
import { isWellFormedSlug, modeCopy } from "./index";

describe("easy versions", () => {
  it("links Movies and Movies Easy both ways", () => {
    const movies = modeCopy("movies");
    const easy = modeCopy("movies-easy");
    expect(movies?.easyMode).toBe("movies-easy");
    expect(easy?.easyOf).toBe("movies");
    expect(easy?.easyMode).toBeUndefined();
    expect(isWellFormedSlug("movies-easy")).toBe(true);
  });

  it("keeps the same game, with its own name for share text", () => {
    const movies = modeCopy("movies")!;
    const easy = modeCopy("movies-easy")!;
    expect(easy.name).toBe("Movies Easy");
    expect(easy.labels).toEqual(movies.labels);
    expect(easy.pickVia("Zendaya")).toBe(movies.pickVia("Zendaya"));
  });
});
