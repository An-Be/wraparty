import { describe, expect, it } from "vitest";
import type { ChainNode } from "./chain";
import { emojiGrid, shareText, tierFor } from "./scoring";

describe("tierFor", () => {
  it("maps links vs par to a tier", () => {
    expect(tierFor(2, 3)).toBe("UNDER");
    expect(tierFor(3, 3)).toBe("PAR");
    expect(tierFor(4, 3)).toBe("OVER");
  });
});

describe("emojiGrid", () => {
  it("matches the spec example", () => {
    expect(emojiGrid(4, 3)).toBe("🟩🟩🟩🟨⬜");
  });
  it("pads short chains and grows long ones", () => {
    expect(emojiGrid(2, 3)).toBe("🟩🟩⬜⬜⬜");
    expect(emojiGrid(3, 3)).toBe("🟩🟩🟩⬜⬜");
    expect(emojiGrid(6, 3)).toBe("🟩🟩🟩🟨🟨🟨");
  });
});

describe("hints in the share text", () => {
  const chain: ChainNode[] = [
    { kind: "entity", id: "1", name: "Meryl Streep", meta: null, img: null },
    { kind: "via", id: "10", name: "Movie X", meta: "2000", img: null },
    { kind: "entity", id: "2", name: "Keanu Reeves", meta: null, img: null },
  ];
  const base = { modeName: "Movies", date: "2026-10-09", entityAName: "Meryl Streep", entityBName: "Keanu Reeves", par: 2, chain };
  it("leaves the headline alone without hints", () => {
    expect(shareText(base).split("\n")[0]).toContain("in 1 (par 2) ");
    expect(shareText({ ...base, hints: 0 }).split("\n")[0]).toContain("in 1 (par 2) ");
  });
  it("says how many hints were used", () => {
    expect(shareText({ ...base, hints: 1 }).split("\n")[0]).toContain("in 1 (par 2, 1 hint) ");
    expect(shareText({ ...base, hints: 3 }).split("\n")[0]).toContain("in 1 (par 2, 3 hints) ");
  });
});

describe("shareText", () => {
  it("builds the headline, the path and the link", () => {
    const chain: ChainNode[] = [
      { kind: "entity", id: "1", name: "Meryl Streep", meta: null, img: null },
      { kind: "via", id: "10", name: "Movie X", meta: "2000", img: null },
      { kind: "entity", id: "2", name: "Keanu Reeves", meta: null, img: null },
    ];
    const text = shareText({
      modeName: "Movies",
      date: "2026-10-09",
      entityAName: "Meryl Streep",
      entityBName: "Keanu Reeves",
      par: 1,
      chain,
      url: "https://wraparty.example",
    });
    expect(text).toBe(
      "Wraparty Movies 10/09: Streep → Reeves in 1 (par 1) 🟩⬜⬜\nMeryl Streep → Movie X → Keanu Reeves\nhttps://wraparty.example",
    );
  });
});
