# Time on the site and return visits

Avi's goal for every site (31 Dec 2026): it should evolve mainly for how long people stay and how often they come back. We earn that with things worth doing. No streak pressure, countdowns, pop-ups or nagging.

## Starting numbers, 3 to 30 December 2026 (counting began about 26 December)
| | Google Analytics | Microsoft Clarity (to 1 January, robots left out) |
|---|---|---|
| Visits | 150 | 42, plus 105 robot visits |
| Visitors | 142, all new | 36 |
| Active time per visit | 4 s | 24 s |
| Pages per visit | 1.05 | 1.12 |
| Return visits | not shown | 7, and one phone in Canada made 7 visits by itself |
| How far down people scroll | not shown | 28% |

**Read Analytics with care.** About 89 of its 142 visitors come from towns with Facebook, Google or Amazon data centres (Boardman, Prineville, Lulea, Council Bluffs, Forest City, Dublin), stay 0 to 6 seconds, and arrived around 29 December. They look like link checkers, not people. Google visitors stayed 27 seconds, Facebook ones 1 second. Use Clarity, or Analytics visits that hold a `real_visit` event.

## What we watch
1. Active time per real visit (Clarity, "Active time spent").
2. Returning visitors (Clarity). Europe is not in it: visitors there have no cookie and no Clarity.
3. What should move those two: pages per visit, `song_listen` seconds, `song_next`, `game_done`, `game_more`, `game_back` (a missed story tried again; its value is the step, 1 to 5).

The owner's own devices should be left out: About page, "Stop counting my visits", once per browser.

## A round
1. Read the numbers for the last 28 days and the 28 before.
2. Judge the last change only when both periods have at least 100 real visits. Until then write WAIT. Small numbers swing by luck.
3. Keep it if active time or returning visitors rose by 20% or more and the other did not fall by as much. Otherwise improve it once, then remove it.
4. Propose one change for the next round, from the list below or from what the numbers show. One at a time, so we know what worked. Avi approves it before it is published.
5. Add a line to the log.

Until there are 100 real visits in 28 days, more visitors matter more than more changes.

## Ideas, in order
1. Keep the song playing while someone opens another page.
2. Save songs to your own shelf.
3. Let people follow new songs (a feed or email; email needs an account and consent).
4. Clues written by listeners.

## Log
- 1 Jan 2027, drafted: the daily game, the player that goes on by itself, the next story at the top of every song page, and the counts above.
- 2 Jan 2027, drafted, not live: stories someone missed in the daily game come back after 1, 2, 3, 5 and 8 days (`GAPS` in `src/stay.js`). Judge it after the daily game itself, by `game_back` and returning visitors. The case for it is that spaced retries help people remember and give a reason to return; studies do not show that growing gaps beat equal ones.
