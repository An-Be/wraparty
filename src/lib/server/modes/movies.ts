import "server-only";
import type { ChainNode, PathStep, ValidateStepBody, ValidateStepResult } from "@/lib/chain";
import {
  creditedPeople,
  isReleased,
  movieIsCountable,
  releaseYear,
  tmdbImage,
  topCastIds,
  topMovies,
  type MovieWithCredits,
  type RankedMovie,
} from "@/lib/tmdb";
import { getMovie, getPerson, searchMovies, searchPeople } from "../tmdb";
import type { ModeAdapter } from "./types";

// Movies mode: entities are TMDB people, vias are TMDB movies. Facts, not vibes:
// a link counts when TMDB credits the person in the movie as cast in a real
// role, or as director (rules in src/lib/tmdb.ts). Both step kinds reduce to
// "is this person credited in this movie?", so one cached
// /movie/{id}?append_to_response=credits call answers either.

/** TMDB ids are positive integers; anything else can't be a TMDB record. */
function tmdbId(id: string): number | null {
  return /^[1-9][0-9]{0,9}$/.test(id) && Number(id) <= 2_147_483_647 ? Number(id) : null;
}

function movieNode(movie: MovieWithCredits): ChainNode {
  const year = releaseYear(movie.release_date);
  return {
    kind: "via",
    id: String(movie.id),
    name: movie.title,
    meta: year ? String(year) : null,
    img: tmdbImage(movie.poster_path, "w92"),
  };
}

function movieLabel(movie: MovieWithCredits): string {
  const year = releaseYear(movie.release_date);
  return year ? `${movie.title} (${year})` : movie.title;
}

function personNode(movie: MovieWithCredits, personId: number): ChainNode | null {
  const credit = movie.credits.cast.find((c) => c.id === personId) ?? movie.credits.crew.find((c) => c.id === personId);
  if (!credit) return null;
  return { kind: "entity", id: String(credit.id), name: credit.name, meta: null, img: tmdbImage(credit.profile_path, "w185") };
}

function notCredited(movie: MovieWithCredits, personId: number): ValidateStepResult {
  // Upcoming movies don't count for anyone: their cast can still change.
  if (!isReleased(movie.release_date)) {
    return {
      valid: false,
      code: "not-counted",
      reason: `${movieLabel(movie)} isn't out yet. Links need a released movie.`,
    };
  }
  // Concert specials and documentaries don't count for anyone.
  if (!movieIsCountable(movie)) {
    return {
      valid: false,
      code: "not-counted",
      reason: `${movieLabel(movie)} is a concert or documentary. Links need a movie with acting roles.`,
    };
  }
  // Listed in the cast, but only as themselves or via archive footage.
  if (movie.credits.cast.some((c) => c.id === personId)) {
    return {
      valid: false,
      code: "not-counted",
      reason: `They only appear as themselves in ${movieLabel(movie)}. Links need an acting role or directing credit.`,
    };
  }
  return { valid: false, code: "not-linked", reason: `Not a credit: they aren't in the cast or directing ${movieLabel(movie)}.` };
}

const notFound = (what: string): ValidateStepResult => ({
  valid: false,
  code: "not-found",
  reason: `We couldn't find that ${what} on TMDB.`,
});

// How many of a person's best-known movies a hint looks inside for a way closer.
const HINT_LOOKAHEAD = 10;

/**
 * Today's goal's neighborhood, for hints: their best-known movies, and the
 * people billed in those movies (one movie away from the goal). The same
 * bounded graph par uses; TMDB responses are cached, so it's cheap after the
 * first hint of the day. Hints only steer by it, they never search for a path.
 */
async function nearTarget(targetId: number): Promise<{ movies: Set<number>; people: Set<number> } | null> {
  const target = await getPerson(targetId);
  if (!target) return null;
  const top = topMovies(target);
  const casts = await Promise.all(top.map((m) => getMovie(m.id)));
  const people = new Set<number>();
  for (const movie of casts) for (const p of movie ? topCastIds(movie) : []) if (p !== targetId) people.add(p);
  return { movies: new Set(top.map((m) => m.id)), people };
}

function movieHint(movie: RankedMovie): ChainNode {
  const year = releaseYear(movie.release_date);
  return { kind: "via", id: String(movie.id), name: movie.title, meta: year ? String(year) : null, img: tmdbImage(movie.poster_path, "w92") };
}

export const moviesAdapter: ModeAdapter = {
  search(kind, query) {
    return kind === "entity" ? searchPeople(query) : searchMovies(query);
  },

  async validateStep(body: ValidateStepBody): Promise<ValidateStepResult> {
    const movieId = tmdbId(body.viaId);
    const movie = movieId ? await getMovie(movieId) : null;
    if (!movie) return notFound("movie");
    const people = creditedPeople(movie);

    if ("fromEntityId" in body) {
      const personId = tmdbId(body.fromEntityId);
      if (!personId) return notFound("person");
      if (!people.has(personId)) return notCredited(movie, personId);
      return { valid: true, node: movieNode(movie) };
    }

    const personId = tmdbId(body.toEntityId);
    if (!personId) return notFound("person");
    if (!people.has(personId)) return notCredited(movie, personId);
    const node = personNode(movie, personId);
    return node ? { valid: true, node } : notFound("person");
  },

  async hint(kind, fromId, exclude, targetId) {
    const id = tmdbId(fromId);
    const target = tmdbId(targetId);
    if (!id || !target) return null;
    const near = await nearTarget(target);

    if (kind === "via") {
      const person = await getPerson(id);
      const movies = person ? topMovies(person).filter((m) => !exclude.has(String(m.id))) : [];
      if (movies.length === 0) return null;
      // 1. A movie with the goal in it: the next pick finishes.
      const finishing = movies.find((m) => near?.movies.has(m.id));
      if (finishing) return movieHint(finishing);
      // 2. A movie with someone who has worked with the goal: two links left.
      const checked = await Promise.all(movies.slice(0, HINT_LOOKAHEAD).map((m) => getMovie(m.id)));
      const closer = checked.findIndex((movie) => {
        const cast = movie ? topCastIds(movie) : [];
        return cast.includes(target) || cast.some((p) => near?.people.has(p));
      });
      // 3. Otherwise their best-known movie.
      return movieHint(movies[Math.max(closer, 0)]);
    }

    const movie = await getMovie(id);
    if (!movie) return null;
    const cast = topCastIds(movie).filter((p) => !exclude.has(String(p)));
    // The goal itself, then someone who has worked with the goal, then top billing.
    const pick = cast.find((p) => p === target) ?? cast.find((p) => near?.people.has(p)) ?? cast[0];
    return pick === undefined ? null : personNode(movie, pick);
  },

  async validatePath(path: readonly PathStep[]): Promise<string | null> {
    const viaIdx = path.flatMap((s, i) => (s.kind === "via" ? [i] : []));
    const movies = await Promise.all(
      viaIdx.map((i) => {
        const id = tmdbId(path[i].id);
        return id ? getMovie(id) : Promise.resolve(null);
      }),
    );
    for (let k = 0; k < viaIdx.length; k++) {
      const movie = movies[k];
      if (!movie) return "One of the movies in your chain doesn't exist.";
      const people = creditedPeople(movie);
      const i = viaIdx[k];
      const before = tmdbId(path[i - 1].id);
      const after = tmdbId(path[i + 1].id);
      if (!before || !after || !people.has(before) || !people.has(after)) {
        return `Your chain has a link that isn't a real credit (${movieLabel(movie)}).`;
      }
    }
    return null;
  },
};
