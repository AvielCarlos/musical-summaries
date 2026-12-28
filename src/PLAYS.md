# Weekly play count refresh

Source: distrokid.com/stats in Avi's own Chrome (Claude in Chrome, already signed in). Read only: never change, submit or buy anything on DistroKid, and never type a password. If it is signed out, or Chrome cannot be reached, stop and say so.

1. Open https://distrokid.com/stats/ in a new tab and wait 8 seconds.
2. Run this with the page's JavaScript tool. It returns "started" at once and takes about 5 minutes. Do not wait inside the browser: use `sleep 170` in the shell, twice.

```js
window.__opts=[...[...document.querySelectorAll('select')].find(s=>[...s.options].some(o=>/^Musical Summaries - /.test(o.text)&&/^[A-Z]{2}[A-Z0-9]{10}$/.test(o.value))).options].filter(o=>/^Musical Summaries/.test(o.text)).map(o=>[o.value,o.text.replace(/^Musical Summaries - /,'').replace(/ - Single$/,''),o.id]);
window.__res={};window.__err=[];window.__done=false;
window.__g2=async(i,id,svc)=>{const u=new URL('/stats/',location.origin);u.search=new URLSearchParams({type:'track',id,upc:'undefined',view:i,data:svc});const h=await fetch(u,{credentials:'include'}).then(r=>r.text());const m=new DOMParser().parseFromString(h,'text/html').body.textContent.replace(/\s+/g,' ').match(/last 365 days ?([\d,]+)/i);return m?+m[1].replace(/,/g,''):null};
(async()=>{const q=window.__opts.slice();const w=async()=>{while(q.length){const [i,n,id]=q.shift();const o={n};for(const s of ['combined','streams','applemusic','youtube','tiktok']){try{o[s]=await window.__g2(i,id,s)}catch(e){window.__err.push(i+s)}await new Promise(r=>setTimeout(r,200))}window.__res[i]=o}};await Promise.all([w(),w()]);window.__done=true})();'started '+window.__opts.length
```

3. Check it finished: `window.__done+' '+window.__err.length+' '+Object.values(window.__res).filter(o=>o.combined===null).length` must be `true 0 0`. If not, try once more, then stop.
4. Read the rows (an array, because long strings get cut):

```js
Object.values(window.__res).filter(o=>o.combined>0).map(o=>[o.n,o.combined,o.streams,o.applemusic,o.youtube,o.tiktok].join('|'))
```

5. Copy every row exactly into a text file outside this folder. Then, from the repo:
   `python3 src/set_plays.py /tmp/rows.txt YYYY-MM-DD` (today in Vancouver). It refuses rows that do not add up, missing songs, or a total that fell by more than 20%. If it refuses, publish nothing and report why. Never use `--allow-drop` without Avi.
6. `python3 src/press_zip.py`, `python3 src/build.py`, `cp -r dist/. .`, `python3 tests/test_genome.py` (must say OK).
7. `git status`: only `src/data/plays.json`, `data.js`, `sitemap.xml`, `index.html` and pages under `songs/`, `shelves/`, `about/`, `press/` and `src/press/` may change. Anything else: stop and report.
8. Commit "Refresh play counts" and push to `main`. Wait up to 4 minutes and check that https://musicalsummaries.com shows the new total in its badge.
9. Close the browser tab you opened.

What the site shows (Avi, 27 Dec 2026): a badge on the home page with the total for all songs, and the counts of the three most played songs only. In the closing message, name the top three and say if one is new there. No other song gets a counter, whatever its number.
The badge includes the smaller services below, so it is a little higher than the total that `set_plays.py` prints. Quote the badge number.

## Smaller streaming services
Amazon Music, Deezer, Tidal, Pandora, Qobuz, NetEase, Anghami and Boomplay are in `src/data/plays_other.json` (keyed by Spotify track). They come from the earnings report at distrokid.com/bank/details (artist Musical Summaries, all dates), which runs a month or two late, so the weekly refresh leaves them alone. Update them when Avi asks.

## Facebook and Instagram
In `src/data/plays_other.json` as `facebook`: the "Instagram/Facebook" and "Facebook (Social Media Pack)" quantities added together. DistroKid support (Luca, chat of 27 Dec 2026) confirmed that a quantity of 1 is one play or view of a video, and that the two lines never count the same play twice. Same monthly timing as the smaller services. Snapchat is not included: its unit is not confirmed.

## Press kit
`/press/` takes its numbers from the same files, so a refresh updates it too. `press/` may change in a refresh. Rebuild the zip with `python3 src/press_zip.py` before `build.py`, because its fact sheet holds the numbers.
