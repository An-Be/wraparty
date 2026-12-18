-- Movies Easy, data only (no schema change): the easy version of Movies, with
-- its own daily pairs of big, recent stars. It starts as SOON so nothing links
-- to it until its puzzles are seeded; then flip it with:
--   UPDATE "GameMode" SET "status" = 'LIVE' WHERE "id" = 'mode_movies_easy';
-- It never gets a hub card: the Easy mode switch on /movies leads to it.

INSERT INTO "GameMode" ("id", "slug", "name", "tagline", "status", "statusLabel", "entityLabel", "edgeLabel", "sortOrder") VALUES
    ('mode_movies_easy', 'movies-easy', 'Movies Easy', 'Connect two big, recent stars through the movies they were in.', 'SOON', 'live', 'person', 'movie', 0);
