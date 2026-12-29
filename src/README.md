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
`src/site.json` holds the Google Analytics and Microsoft Clarity IDs. `send()` in `app.js` sends each tap to both under one name: `song_preview`, `song_open`, `book_pulled`, `shelf_open`, `filter_tap`, `search_open`, `search_pick`, `search_close`, `menu_tap`, `press_open`, `press_download`, `email_tap`, `player_close`, `short_play`, and one per site: `spotify_tap`, `youtube_tap`, `apple_tap`, `itunes_tap`, `tiktok_tap`, `instagram_tap`, `facebook_tap`, `linktree_tap`, `deezer_tap`, `tidal_tap`, `musicbrainz_tap`, `aventi_tap`, `other_site_tap`. `place` says where on the page. Search words are never sent.

## Shorts on song pages
`src/data/shorts.json` maps a released song's page to its best Short, and `src/shorts/<slug>.webp` is the 540x960 still. Choose by YouTube views (70 or more), one per song. Leave out Shorts with an editing app's logo or someone else's characters or artwork. The rule is the same for every wording group.
A value of `site` instead of a YouTube id plays our own cleaned copy, `src/shorts/<slug>.mp4`.
