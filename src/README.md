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
