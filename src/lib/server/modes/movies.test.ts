import { beforeEach, describe, expect, it, vi } from "vitest";
import { movieWithCredits, personWithCredits, type MovieWithCredits, type PersonWithCredits } from "@/lib/tmdb";

// A tiny fake TMDB. The goal is Viola (100). Anna (2) has worked with her in
// "Goal Movie" (900), so Anna is one movie away from the goal.
const people = new Map<number, PersonWithCredits>();
const movies = new Map<number, MovieWithCredits>();

vi.mock("../tmdb", () => ({
  getPerson: async (id: number) => people.get(id) ?? null,
  getMovie: async (id: number) => movies.get(id) ?? null,
  searchMovies: async () => [],
  searchPeople: async () => [],
}));

const { moviesAdapter } = await import("./movies");

function movie(id: number, title: string, cast: number[], release = "2001-01-01") {
  movies.set(
    id,
    movieWithCredits.parse({
      id,
      title,
      release_date: release,
      credits: { cast: cast.map((p, order) => ({ id: p, name: `Person ${p}`, character: "Role", order })), crew: [] },
    }),
  );
}

function person(id: number, credits: { id: number; title: string; popularity: number; release?: string }[]) {
  people.set(
    id,
    personWithCredits.parse({
      id,
      name: `Person ${id}`,
      movie_credits: {
        cast: credits.map((c) => ({ id: c.id, title: c.title, character: "Role", popularity: c.popularity, release_date: c.release ?? "2001-01-01" })),
        crew: [],
      },
    }),
  );
}

const GOAL = "100";
const hint = (kind: "entity" | "via", from: number, exclude: string[] = []) =>
  moviesAdapter.hint(kind, String(from), new Set(exclude), GOAL);

beforeEach(() => {
  people.clear();
  movies.clear();
  movie(900, "Goal Movie", [100, 2]);
  person(100, [{ id: 900, title: "Goal Movie", popularity: 10 }]);
});

describe("hints head toward the goal", () => {
  it("suggests a movie with the goal in it when there is one", async () => {
    movie(901, "Blockbuster", [1, 7]);
    person(1, [
      { id: 901, title: "Blockbuster", popularity: 99 },
      { id: 900, title: "Goal Movie", popularity: 1 },
    ]);
    expect((await hint("via", 1))?.name).toBe("Goal Movie");
  });

  it("otherwise a movie with someone who worked with the goal, over a bigger one", async () => {
    movie(901, "Blockbuster", [1, 7]);
    movie(902, "Small Film", [1, 2]);
    person(1, [
      { id: 901, title: "Blockbuster", popularity: 99 },
      { id: 902, title: "Small Film", popularity: 5 },
    ]);
    expect((await hint("via", 1))?.name).toBe("Small Film");
  });

  it("falls back to the best-known movie when nothing is close", async () => {
    movie(901, "Blockbuster", [1, 7]);
    movie(903, "Other", [1, 8]);
    person(1, [
      { id: 901, title: "Blockbuster", popularity: 99 },
      { id: 903, title: "Other", popularity: 5 },
    ]);
    expect((await hint("via", 1))?.name).toBe("Blockbuster");
  });

  it("never suggests a movie that isn't out yet", async () => {
    movie(904, "Sequel", [1, 100], "2099-01-01");
    movie(901, "Blockbuster", [1, 7]);
    person(1, [
      { id: 904, title: "Sequel", popularity: 99, release: "2099-01-01" },
      { id: 901, title: "Blockbuster", popularity: 5 },
    ]);
    expect((await hint("via", 1))?.name).toBe("Blockbuster");
  });

  it("from a movie, suggests the goal, then someone close, then top billing", async () => {
    movie(905, "Ensemble", [7, 2, 100]);
    expect((await hint("entity", 905))?.id).toBe(GOAL);
    expect((await hint("entity", 905, [GOAL]))?.id).toBe("2");
    expect((await hint("entity", 905, [GOAL, "2"]))?.id).toBe("7");
  });

  it("skips what's already been used or suggested", async () => {
    movie(902, "Small Film", [1, 2]);
    movie(901, "Blockbuster", [1, 7]);
    person(1, [
      { id: 902, title: "Small Film", popularity: 5 },
      { id: 901, title: "Blockbuster", popularity: 99 },
    ]);
    expect((await hint("via", 1, ["902"]))?.name).toBe("Blockbuster");
    expect(await hint("via", 1, ["902", "901"])).toBeNull();
  });
});
