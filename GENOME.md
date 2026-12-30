# SEO genome

**No round is running.** Avi ended round 1 on 30 Dec 2026 without a verdict, so every song page uses its search target (below).

In a round, each released song page belongs to one of three groups. The groups test the angle of the Google title, the description, the first line and which section comes first.

| Group | Title says | Opens with |
|---|---|---|
| `control` | Song Summary and Meaning | the summary |
| `meaning` | Meaning, Explained in a Song | what the book means |
| `story` | Summary in a 4-Minute Song (real length) | the summary |

- Groups live in `src/genome.json`, wording in `src/genome.py`. They were matched on early Google views, YouTube views and Christmas books.
- Songs that are not released yet are never tested. New songs start on their search target, or the control wording if they have none, and join at the next round.
- **While a round runs, do not edit the titles, descriptions, summaries or meanings of tested pages.** Fix real errors, and note them in `history`.

## Judging
`python3 src/genome_score.py rows.json` with Search Console rows per page from the day after `started`. It only prints a verdict:
- `WAIT`: under 28 days, fewer than 300 views in a group, fewer than 30 clicks in all, or a gap that could be luck.
- `WINNER`: at least 20% more clicks per view than the control, with at most a 10% chance that shuffling pages gives the same gap.
- `NO_WINNER`: 84 days without a clear answer. Keep the control and try a bolder idea.

A winner becomes the new default, and two new angles are drafted for the next round. Avi approves every round before it is published.

## Search targets
`src/targets.json` holds the phrase each song page aims for, with its search range (Google Ads, US and Canada) and how strong Google's first page is (0 is open, 100 is taken by big sites). `src/targets.py` turns it into a title and headings.

- Only songs outside the running test use their target. In a round, tested songs use their group's wording. When `groups` in `genome.json` is empty they use their target.
- Phrase kinds and title patterns are in `KINDS`. A song with no row uses the control wording.

## Looks
Not tested yet. It starts at roughly 1,000 visits a month, using the Analytics events `song_preview`, `spotify_tap`, `youtube_tap`, `apple_tap` and `itunes_tap`. Put the Measurement ID in `src/site.json`.

## Search matching and new pages
Approved 27 Dec 2026. The Monday check compares each page with the searches it is really shown for.

- Gaps on tested song pages go on a waiting list until the round ends. Other pages can be fixed sooner.
- At most 2 new page drafts a week, only with shown demand, no existing page for that search, and something real to say.
- After 28 days, new pages without views are merged or improved before more are added.
- Avi approves every page. Only the Monday check drafts changes to this site; other checks report on it.
