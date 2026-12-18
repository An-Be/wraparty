import { describe, expect, it } from "vitest";
import {
  isConcertOrDocumentary,
  isReleased,
  isCountableRole,
  isCreditedIn,
  movieWithCredits,
  personWithCredits,
  releaseYear,
  searchPersonResponse,
  tmdbImage,
  topCastIds,
  topMovieIds,
  topMovies,
} from "./tmdb";

const movie = movieWithCredits.parse({
  id: 350,
  title: "The Devil Wears Prada",
  release_date: "2006-06-29",
  poster_path: "/p.jpg",
  extra: "dropped",
  credits: {
    cast: [
      { id: 2, name: "Anne Hathaway", character: "Andy Sachs", order: 1, profile_path: null },
      { id: 1, name: "Meryl Streep", character: "Miranda Priestly", order: 0, profile_path: "/m.jpg" },
      { id: 3, name: "Some Host", character: "Himself", order: 2, profile_path: null },
      { id: 4, name: "Old Star", character: "Self (archive footage)", order: 3, profile_path: null },
      { id: 5, name: "Extra", character: null, order: 20 },
    ],
    crew: [
      { id: 9, name: "David Frankel", job: "Director", profile_path: null },
      { id: 8, name: "Editor Person", job: "Editor", profile_path: null },
    ],
  },
});

describe("credit rules", () => {
  it("counts real roles and directors, not self or archive appearances", () => {
    expect(isCountableRole("Miranda Priestly")).toBe(true);
    expect(isCountableRole(null)).toBe(true);
    expect(isCountableRole("Herself - Host")).toBe(false);
    expect(isCountableRole("Self (archive footage)")).toBe(false);
    expect(isCreditedIn(movie, 1)).toBe(true);
    expect(isCreditedIn(movie, 9)).toBe(true);
    expect(isCreditedIn(movie, 3)).toBe(false);
    expect(isCreditedIn(movie, 8)).toBe(false);
    expect(isCreditedIn(movie, 777)).toBe(false);
  });

  it("leaves out concert specials and documentaries, but keeps musicals", () => {
    expect(isConcertOrDocumentary([10402])).toBe(true); // concert
    expect(isConcertOrDocumentary([10402, 10770])).toBe(true); // concert special on TV
    expect(isConcertOrDocumentary([99, 10402])).toBe(true); // concert film
    expect(isConcertOrDocumentary([99])).toBe(true); // documentary
    expect(isConcertOrDocumentary([35, 18, 10749, 10402])).toBe(false); // La La Land
    expect(isConcertOrDocumentary([10770])).toBe(false); // a TV movie with a story
    expect(isConcertOrDocumentary([])).toBe(false); // can't tell, so it counts

    const concert = movieWithCredits.parse({
      id: 700,
      title: "Jingle Ball",
      genres: [{ id: 10402, name: "Music" }],
      credits: {
        cast: [
          { id: 20, name: "Singer A", character: null, order: 0 },
          { id: 21, name: "Singer B", character: "", order: 1 },
        ],
        crew: [{ id: 22, name: "Concert Director", job: "Director" }],
      },
    });
    expect(isCreditedIn(concert, 20)).toBe(false);
    expect(isCreditedIn(concert, 22)).toBe(false);
    expect(topCastIds(concert)).toEqual([]);
    expect(isCreditedIn(movie, 1)).toBe(true); // no genres on the fixture: still counts
  });

  it("bounds par edges to top billing plus directors", () => {
    expect(topCastIds(movie, 2)).toEqual([1, 2, 9]);
    expect(topCastIds(movie)).toEqual([1, 2, 5, 9]);
  });

  it("ranks a person's movies by popularity, deduped, skipping video releases", () => {
    const person = personWithCredits.parse({
      id: 1,
      name: "Meryl Streep",
      profile_path: null,
      movie_credits: {
        cast: [
          { id: 10, title: "A", release_date: "2001-01-01", character: "X", popularity: 5 },
          { id: 11, title: "B", release_date: "2001-01-01", character: "Y", popularity: 50 },
          { id: 12, title: "C", release_date: "2001-01-01", character: "Herself", popularity: 99 },
          { id: 13, title: "D", release_date: "2001-01-01", character: "Z", popularity: 70, video: true },
          { id: 16, title: "Concert", release_date: "2001-01-01", character: null, popularity: 90, genre_ids: [10402] },
        ],
        crew: [
          { id: 10, title: "A", release_date: "2001-01-01", job: "Director", popularity: 5 },
          { id: 14, title: "E", release_date: "2001-01-01", job: "Director", popularity: 20 },
          { id: 15, title: "F", release_date: "2001-01-01", job: "Producer", popularity: 80 },
        ],
      },
    });
    expect(topMovieIds(person)).toEqual([11, 14, 10]);
    expect(topMovieIds(person, 1)).toEqual([11]);
  });

  it("only counts movies that are out", () => {
    const now = Date.parse("2026-12-18T21:00:00Z");
    expect(isReleased("2026-12-18", now)).toBe(true);
    expect(isReleased("2026-12-19", now)).toBe(true); // already out east of UTC
    expect(isReleased("2027-12-17", now)).toBe(false);
    expect(isReleased(null, now)).toBe(false);
    expect(isReleased("", now)).toBe(false);

    const upcoming = movieWithCredits.parse({
      id: 800,
      title: "Avengers: Secret Wars",
      release_date: "2099-12-17",
      credits: { cast: [{ id: 30, name: "Announced Star", character: "Hero", order: 0 }], crew: [] },
    });
    expect(isCreditedIn(upcoming, 30)).toBe(false);
    expect(topCastIds(upcoming)).toEqual([]);

    const person = personWithCredits.parse({
      id: 2,
      name: "Someone",
      movie_credits: {
        cast: [
          { id: 40, title: "Out", character: "Lead", popularity: 10, release_date: "2010-05-01" },
          { id: 41, title: "Upcoming", character: "Lead", popularity: 99, release_date: "2099-01-01" },
          { id: 42, title: "No date", character: "Lead", popularity: 50 },
        ],
        crew: [],
      },
    });
    expect(topMovieIds(person)).toEqual([40]);
  });

  it("lists a person's movies for hints with titles and posters", () => {
    const person = personWithCredits.parse({
      id: 1,
      name: "Someone",
      movie_credits: {
        cast: [
          { id: 20, title: "Hit", character: "Lead", popularity: 80, poster_path: "/hit.jpg", release_date: "2010-01-01" },
          { id: 21, title: "Concert", release_date: "2001-01-01", character: null, popularity: 99, genre_ids: [10402] },
          { id: 22, title: "Smaller", release_date: "2001-01-01", character: "Friend", popularity: 10 },
        ],
        crew: [{ id: 20, title: "Hit", release_date: "2001-01-01", job: "Director", popularity: 80, poster_path: "/hit.jpg" }],
      },
    });
    expect(topMovies(person).map((m) => [m.id, m.title, m.poster_path])).toEqual([
      [20, "Hit", "/hit.jpg"],
      [22, "Smaller", null],
    ]);
  });
});

describe("schemas and helpers", () => {
  it("tolerates missing fields", () => {
    const r = searchPersonResponse.parse({ results: [{ id: 1, name: "X" }] });
    expect(r.results[0]).toEqual({ id: 1, name: "X", profile_path: null, known_for_department: null, popularity: 0 });
  });
  it("builds image URLs and years", () => {
    expect(tmdbImage("/a.jpg", "w92")).toBe("https://image.tmdb.org/t/p/w92/a.jpg");
    expect(tmdbImage(null)).toBeNull();
    expect(releaseYear("2006-06-29")).toBe(2006);
    expect(releaseYear("")).toBeNull();
    expect(releaseYear(null)).toBeNull();
  });
});
