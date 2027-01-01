# Musical Summaries website

Musical Summaries is about anything that can be summed up in a song, not only books (Avi, 31 Dec 2026). The songs so far come from books and other stories, so shelves, song pages and `/songs/` still say so where it is true of what they list.

- `dist/` is the finished website. Upload that folder to any host (GitHub Pages, Netlify, Cloudflare Pages).
- `src/` is what builds it: `songs1.txt`, `songs2.txt`, `songs3.txt` hold every story, `build.py` makes the pages.

## Before going live
The address is set to https://musicalsummaries.com. For another address, rebuild:
`SITE_URL=https://your-address.com python3 src/build.py` (needs Python with Pillow).

## After going live
Add the site to Google Search Console and submit `sitemap.xml`.

## Look
The site shares its look with atdao.org (Avi, 31 Dec 2026): night background, Marcellus and Instrument Sans, glass panes, and one 3D figure drawn live behind every page.
- `src/field.js` draws the figure: an open book, a winding staff and a record. Sections pick a camera view with `data-cam` and a colour with `data-hue`; the views are in `VIEWS`. Song pages use a light version of the cover's own colour.
- `src/still.jpg` is a picture of the figure, for browsers without WebGL, the 404 page and share cards. Take it again if the figure changes.
- The footer has a Pause motion button, and the figure stays still for visitors who ask for less motion.

## Add a song
1. Copy a block in a songs file: `@slug|Title|Author|Year|shelves|key`, then S: (story), O: (origins), B: (behind the song). Optional `Q: question | answer` lines add questions people search for. A song about something that is not a book gets a line `K: movie`, `K: show`, `K: game` or `K: topic` (history, science, a person, an idea). Author is then the director or maker, and stays empty for a topic. Give the page a search target in `targets.json` (see `GENOME.md`).
2. Add its Spotify details to `src/data/spotify.json`, its YouTube ID to `src/data/youtube.json`, its Apple Music ids to `src/data/apple.json` (keyed by Spotify track; from https://itunes.apple.com/lookup?id=1863788383&entity=song&limit=200), its cover to `src/covers/`, and its key to MATCH in `build.py`.
3. Run `python3 src/build.py`.

## Daily game, next song and engagement
- `src/data/game.txt` holds the daily "Guess the story" game: one line per song with three clues. Add a line at the END for every new song, and never use a word from its title.
- The player at the bottom goes on to the next song by itself. `NEXT` in `build.py` picks it: one ring through every released song, each followed by the closest one.
- What we measure, the starting numbers and how the site keeps improving: `ENGAGEMENT.md`. Test after a build: `python3 tests/test_stay.py`.

## Play counts
Copy each song's last 365 days from distrokid.com/stats (Spotify, Apple Music, YouTube, TikTok) into a text file and run `python3 src/set_plays.py rows.txt YYYY-MM-DD`, then build. Full steps: `src/PLAYS.md`. The home page badge shows the total for all songs, and only the top three songs show their own count (`PLAYS_TOP` in `build.py`). The same totals set the "Most played" order.

## When a "coming next" song is released
1. `python3 src/find_youtube.py "Song title"` prints YouTube ids.
2. `python3 src/add_release.py <page slug> <spotify track id> [youtube id]` fetches the rest and refuses songs that are not out or do not match.
3. Build, run `python3 tests/test_genome.py`, commit and push as usual. The song uses its search target, or the standard wording if it has none, until the next genome round.
