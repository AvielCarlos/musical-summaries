# Musical Summaries website

- `dist/` is the finished website. Upload that folder to any host (GitHub Pages, Netlify, Cloudflare Pages).
- `src/` is what builds it: `songs1.txt`, `songs2.txt`, `songs3.txt` hold every story, `build.py` makes the pages.

## Before going live
The address is set to https://musicalsummaries.com. For another address, rebuild:
`SITE_URL=https://your-address.com python3 src/build.py` (needs Python with Pillow).

## After going live
Add the site to Google Search Console and submit `sitemap.xml`.

## Add a song
1. Copy a block in a songs file: `@slug|Title|Author|Year|shelves|key`, then S: (story), O: (origins), B: (behind the song).
2. Add its Spotify details to `src/data/spotify.json`, its YouTube ID to `src/data/youtube.json`, its cover to `src/covers/`, and its key to MATCH in `build.py`.
3. Run `python3 src/build.py`.

## Logo
`src/logo/mark.py` holds the drawing; `src/logo/make_logo.py` makes every version in `src/logo/out/`. The site uses `src/icon.svg`, `favicon.ico`, `apple-touch-icon.png`, the `LOGO` line in `build.py` (header), `src/logo/card-*.png` (share cards) and the copies in `src/press/`.

## Counting taps
`src/site.json` holds the Google Analytics and Microsoft Clarity IDs. `send()` in `app.js` sends each tap to both under one name: `song_preview`, `song_open`, `book_pulled`, `shelf_open`, `filter_tap`, `search_open`, `search_pick`, `search_close`, `menu_tap`, `press_open`, `press_download`, `email_tap`, `player_close`, `short_play`, and one per site: `spotify_tap`, `youtube_tap`, `apple_tap`, `itunes_tap`, `tiktok_tap`, `instagram_tap`, `facebook_tap`, `linktree_tap`, `deezer_tap`, `tidal_tap`, `musicbrainz_tap`, `aventi_tap`, `other_site_tap`. Links on `/music-websites/` send `music_site_tap` with the website's name as `site`, so they never count as taps to our own Spotify or Apple pages. `place` says where on the page. Search words are never sent.
For staying and coming back (1 Jan 2027): `song_listen` (`value` is seconds played, `finished` yes or no), `song_next` (`how` is auto or tap), `game_start`, `game_done` (`value` is clues used, `won` yes or no), `game_share`, `game_more`, and `real_visit`, sent at the first touch, key or scroll, because link checkers open pages but never move.

## Shorts on song pages
`src/data/shorts.json` maps a released song's page to its best Short, and `src/shorts/<slug>.webp` is the 540x960 still. Choose by YouTube views (70 or more), one per song. Leave out Shorts with an editing app's logo or someone else's characters or artwork. The rule is the same for every wording group.
A value of `site` instead of a YouTube id plays our own cleaned copy, `src/shorts/<slug>.mp4`.

## Search by meaning, and requests (Avi, 29 Dec 2026; movies and other stories 30 Dec 2026)
- `app.js` runs the search box. The first typed letters load `search/` (about 700 KB): `search.js` compares word meanings (48 numbers per word, taken from the MIT-licensed model minishlab/potion-base-8M), so "whale hunting captain" finds Moby-Dick. It all runs in the visitor's browser.
- `src/search/books.json` holds 500 widely read books that are not songs: title, author, other names, what it is about, phrases people type. They were picked from about 950 candidates using Open Library reader and edition counts plus hand edits. It is not an official ranking. `song_phrases.json` does the same for our songs; add a line for each new song. A book leaves the list by itself when its song page exists.
- `src/search/screen.txt` holds about 600 well-known films, shows, games, musicals, plays and fairy tales: title, year, what it is about. It was written by hand, so correct a line if a year is wrong. Give every version of a title its own line (Dune is a book and three screen versions): the search lists them together, book first, then by year. When the book is already a song, its other versions are still offered below the song.
- Any other book comes from Open Library's free search, and any other film, show, game or stage work from Wikipedia's title search. `kindOf` in `app.js` reads Wikipedia's one-line description to tell what a page is. Wikipedia limits how often a visitor may ask, so after a refusal the page leaves it alone for a minute. If they are down, visitors can still ask by typed name.
- People, countries, holidays, religions, events and issues come from the same Wikipedia answer (31 Dec 2026) with its one-line description: Wikipedia's first answer and up to five that hold the typed words. When no title starts like the search, pages about it are shown last. Podcasts also come from Apple's free search, by exact name or long-running shows only. After a refusal each is left alone for a minute.
- Tapping Request dissolves the search into a second step, which asks for a music style (31 Dec 2026). It suggests about 150 genres and takes anything typed, up to 60 letters. Nothing is sent until that step ends, so each request is one row: closing the window there still sends it, and Back does not. Between the two, the page gives way to one of three scenes (Avi, 1 Jan 2027: a random one for each visit): a galaxy with the grooves of a record, a star nursery, or northern lights over a lake. Each is a 3 second film in `scenes/`, with its own README. `flow` in `app.js` runs the shift and `stars.js` turns the words into stars. Visitors who ask for less motion, press Pause motion or save data see the scene as a still.
- "Request +1" sends the title and author (or the kind and year, such as `Movie, 2010`, or the topic line) to Avi's Google Form "Musical Summaries: book requests" (Drive of carlosandromeda8). Answers land in the linked sheet `1LG2_4U37PqCqwYU05zQ5UEFs4LMSsTJOs9Ct_yLe88w`. One request per title and kind per browser. Analytics gets `book_request` with the title and `kind`; typed names and search words are never sent to it.
- Test after a build: `python3 tests/test_search.py`.

## Short addresses for captions (Avi, 29 Dec 2026)
- `musicalsummaries.com/gatsby` opens the Gatsby page. The names are in `src/data/short_links.json`; every song needs one, and the build stops without it.
- Where a link can be tapped, add the app: `/gatsby?fb`, `?ig`, `?yt` or `?tiktok`. Profiles use `/ig`, `/tiktok`, `/yt` and `/fb`. Analytics then shows the app as the source and the song as the campaign. Typed visits show as `shortlink`.
- These pages are kept out of Google and the sitemap.

## The 100 biggest music websites (Avi, 1 Jan 2027)
- `/music-websites/` is a tree of light with one light for each website, and the ranked list under it. `src/data/music_sites.txt` holds the list in order: name, address, branch, a few words. The build stops if there are not exactly 100 or an address comes twice.
- Order: worldwide visits. The base is Semrush's public top 100 for music (November 2026). Services that Semrush files elsewhere (YouTube Music, Genius, Apple Music, Yandex Music, radiko, Uta-Net, SiriusXM, Melon, NetEase, Amazon Music, Radio Garden, Mixcloud, Bugs, WhoSampled, Musicnotes, Kworb, TuneIn, BeatStars, Anghami) were placed by their own visit estimate from Semrush or Similarweb, September to November 2026.
- Left out: piracy and ripping sites, adult and betting sites, general shops and news, single artists, second addresses of one service.
- To refresh: read both lists again, reorder the file, change the dates in the "How we ranked them" text and the year in the title (`build.py`), then build.
- `src/tree.js` draws the tree. Colours are in `HUE` there and in `BRANCH` in `build.py`: change both. `src/music-og.jpg` is the share picture. Test after a build: `python3 tests/test_music_sites.py`.
