# SEO genome

Each released song page belongs to one of three groups. The groups test the angle of the Google title, the description, the first line and which section comes first.

| Group | Title says | Opens with |
|---|---|---|
| `control` | Song Summary and Meaning | the summary |
| `meaning` | Meaning, Explained in a Song | what the book means |
| `story` | Summary in a 4-Minute Song (real length) | the summary |

- Groups live in `src/genome.json`, wording in `src/genome.py`. They were matched on early Google views, YouTube views and Christmas books.
- Songs that are not released yet are never tested. New songs start on the control wording and join at the next round.
- **While a round runs, do not edit the titles, descriptions, summaries or meanings of tested pages.** Fix real errors, and note them in `history`.

## Judging
`python3 src/genome_score.py rows.json` with Search Console rows per page from the day after `started`. It only prints a verdict:
- `WAIT`: under 28 days, fewer than 300 views in a group, fewer than 30 clicks in all, or a gap that could be luck.
- `WINNER`: at least 20% more clicks per view than the control, with at most a 10% chance that shuffling pages gives the same gap.
- `NO_WINNER`: 84 days without a clear answer. Keep the control and try a bolder idea.

A winner becomes the new default, and two new angles are drafted for the next round. Avi approves every round before it is published.

## Looks
Not tested yet. It starts at roughly 1,000 visits a month, using the Analytics events `song_preview`, `spotify_tap`, `youtube_tap` and `apple_tap`. Put the Measurement ID in `src/site.json`.
