/* The tree of light on /music-websites/. Each strand runs from the roots to one website. Without scripts the ranked list still works. */
(() => {
const box = document.querySelector('.tree'), cv = box?.querySelector('canvas'), list = [...document.querySelectorAll('.links a')];
if (!cv || !cv.getContext) return;
const g = cv.getContext('2d'), still = document.createElement('canvas'), s = still.getContext('2d'), card = box.querySelector('.leaf');
const HUE = { gear: '#ff8a6a', live: '#ff9a4d', words: '#ffd257', listen: '#57b9ff', discover: '#8c8dff', read: '#d3a0ff', make: '#3fe0a0' };
const ORDER = ['gear', 'words', 'make', 'listen', 'discover', 'read', 'live'];   // left to right across the crown
const WARM = [255, 214, 160], N = 84, TAU = Math.PI * 2, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const sites = list.map((a, i) => ({ a, i, cat: a.dataset.cat, name: a.querySelector('strong').textContent, text: a.querySelector('small').textContent, c: rgb(HUE[a.dataset.cat]) }));
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
let W = 0, H = 0, R = 1, strands = [], sparks = [], drawn = 0, clock = 0, last = 0, raf = 0, seen = true, hot = null, pinned = false, branch = '';
const calm = matchMedia('(prefers-reduced-motion:reduce)'), off = () => { try { const v = localStorage.getItem('motion'); if (v) return v === 'off'; } catch {} return calm.matches; };

/* one soft glow per colour, drawn once */
const glows = {}, glow = c => glows[c] ??= (() => { const o = document.createElement('canvas'), q = o.getContext('2d'); o.width = o.height = 128; const f = q.createRadialGradient(64, 64, 0, 64, 64, 64), k = c.join();
  f.addColorStop(0, `rgba(${mix(c, [255, 255, 255], .75).join()},1)`); f.addColorStop(.1, `rgba(${k},.85)`); f.addColorStop(.3, `rgba(${k},.24)`); f.addColorStop(.6, `rgba(${k},.06)`); f.addColorStop(1, `rgba(${k},0)`); q.fillStyle = f; q.fillRect(0, 0, 128, 128); return o; })();
const orb = (q, x, y, r, c, a) => { q.globalAlpha = Math.max(0, Math.min(1, a)); q.drawImage(glow(c), x - r, y - r, r * 2, r * 2); };

function plant() {
  const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
  W = w; H = h; R = Math.min(devicePixelRatio || 1, 2); seed = 7;
  for (const c of [cv, still]) { c.width = Math.round(W * R); c.height = Math.round(H * R); }
  const small = W < 560, cx = W / 2, py = H * .64, rx = Math.min(W * .48, H * .62), ry = H * .6, base = H * .9, wide = Math.min(W, H) * .019;
  /* places in the crown: each branch gets a slice, then lights push each other apart */
  const A0 = -1.8, A1 = 1.8; let at = A0;
  for (const cat of ORDER) { const own = sites.filter(x => x.cat === cat), span = (A1 - A0) * own.length / sites.length;
    own.forEach((x, n) => { const r = Math.sqrt(.13 + .8 * ((n * .618034 + .31) % 1)), t = at + span * (.06 + .88 * ((n * .7548777 + .17) % 1)); x.lo = at; x.hi = at + span; x.mid = at + span / 2; x.u = Math.sin(t) * r; x.v = -Math.cos(t) * r; });
    at += span; }
  for (let k = 0; k < 220; k++) for (const p of sites) { let fx = 0, fy = 0;
    for (const q of sites) if (q !== p) { const dx = (p.u - q.u) * rx, dy = (p.v - q.v) * ry, d = Math.hypot(dx, dy) || 1, want = Math.sqrt(rx * ry) * .165; if (d < want) { fx += dx / d * (want - d); fy += dy / d * (want - d); } }
    p.u += fx * .16 / rx; p.v += fy * .16 / ry;
    let r = Math.hypot(p.u, p.v), t = Math.atan2(p.u, -p.v); t = Math.min(p.hi - .02, Math.max(p.lo + .02, t)); r = Math.min(.985, Math.max(.33, r)); p.u = Math.sin(t) * r; p.v = -Math.cos(t) * r; }
  for (const p of sites) { p.x = cx + p.u * rx; p.y = py + p.v * ry * (p.v > 0 ? .5 : 1) + Math.pow(Math.abs(p.u), 3) * H * .035; p.r = (small ? 2.1 : 2.6) + (small ? 3.4 : 5.2) * Math.pow(1 - p.i / 100, 2.6); p.ph = rnd() * TAU; }
  /* each light hangs from a nearer one on its branch, so the branches fork like a real tree */
  for (const p of sites) { const r = Math.hypot(p.u, p.v); let best = 1e9; p.up = null;
    for (const q of sites) if (q !== p && q.cat === p.cat) { const r2 = Math.hypot(q.u, q.v), d = Math.hypot((p.u - q.u) * rx, (p.v - q.v) * ry), bend = Math.abs(Math.atan2(p.u, -p.v) - Math.atan2(q.u, -q.v)); if (r2 < r * .86 && d * (1 + bend * 1.6) < best) { best = d * (1 + bend * 1.6); p.up = q; } } }
  /* strands */
  strands = []; const each = small ? 8 : 13;
  for (const p of sites) { const chain = []; for (let q = p.up; q; q = q.up) chain.unshift(q);
    for (let n = 0; n < each; n++) {
      const j = gauss(), side = Math.sin(p.mid), root = gauss(), turn = rnd() * TAU, tr = wide * (j * 1.5 + side * 1), C = Math.cos(p.mid), hx = cx + side * rx * .25 + gauss() * wide * 1.3, hy = py - C * ry * .25 * (C < 0 ? .4 : 1) + gauss() * wide * 1.1;
      const wave = k => Math.sin(turn + k) * wide * .55, P = [[cx + root * rx * .66, base + (H - base) * (.45 + .5 * rnd())], [cx + root * wide * 4.6, base + H * .012], [cx + tr * 1.35 + wave(0), base - H * .07], [cx + tr + wave(1.5), base - H * .15], [cx + tr * .95 + wave(3), py + H * .05], [cx + (hx - cx) * .4 + tr * .55, py - (py - hy) * .36], [hx, hy]];
      const loose = small ? 3.5 : 6; for (const q of chain) P.push([q.x + gauss() * loose, q.y + gauss() * loose]);
      const z = P[P.length - 1]; P.push([(z[0] + p.x) / 2 + gauss() * loose * 1.5, (z[1] + p.y) / 2 + gauss() * loose * 1.5 - loose * .6], [p.x, p.y]);
      const raw = []; let fork = 0; for (let i = 0; i < P.length - 1; i++) { if (i === 4) fork = raw.length; const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
        for (let k = 0; k < 12; k++) { const t = k / 12, t2 = t * t, t3 = t2 * t; raw.push([0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3))); } }
      raw.push([p.x, p.y]);
      const len = [0]; for (let i = 1; i < raw.length; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));   // even steps along the strand
      const pts = [], total = len[len.length - 1]; for (let k = 0, i = 0; k <= N; k++) { const want = total * k / N; while (i < raw.length - 2 && len[i + 1] < want) i++; const m = Math.min(1, (want - len[i]) / (len[i + 1] - len[i] || 1)); pts.push([raw[i][0] + (raw[i + 1][0] - raw[i][0]) * m, raw[i][1] + (raw[i + 1][1] - raw[i][1]) * m]); }
      strands.push({ p, pts, fork: len[fork] / total, w: .4 + rnd() * .8, a: .1 + rnd() * .22 }); } }
  sparks = Array.from({ length: small ? 46 : 84 }, () => ({ s: strands[Math.floor(rnd() * strands.length)], t: rnd(), v: .07 + rnd() * .1 }));
  s.setTransform(R, 0, 0, R, 0, 0); s.clearRect(0, 0, W, H); drawn = 0;
  const pool = s.createRadialGradient(cx, base, 0, cx, base, rx * .8); pool.addColorStop(0, 'rgba(255,214,150,.2)'); pool.addColorStop(.35, 'rgba(255,170,120,.06)'); pool.addColorStop(1, 'rgba(255,170,120,0)');
  s.save(); s.translate(0, base * .8); s.scale(1, .2); s.fillStyle = pool; s.fillRect(0, 0, W, H * 2); s.restore();
}
/* draw the next stretch of every strand, so the tree grows out of the ground once */
function grow(to) {
  s.globalCompositeOperation = 'lighter'; s.lineCap = 'butt';
  for (; drawn < to; drawn++) { const f = drawn / N;
    for (const x of strands) { const a = x.pts[drawn], b = x.pts[drawn + 1]; if (!b) continue;
      const k = f / x.fork, c = mix(WARM, x.p.c, Math.min(1, Math.max(.16, (k - .55) * 1.1))), dense = k < .3 ? .34 - k * .7 : k < .85 ? .13 : k < 1.5 ? .13 + (k - .85) * .9 : .8;   // hundreds of strands share the trunk, so each is fainter there
      s.strokeStyle = `rgba(${c.join()},${(x.a * dense).toFixed(3)})`; s.lineWidth = x.w * (1.1 - f * .4); s.beginPath(); s.moveTo(a[0], a[1]); s.lineTo(b[0], b[1]); s.stroke(); } }
}
function draw() {
  const open = Math.max(0, Math.min(1, (drawn - 66) / 18)), flat = off();
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, cv.width, cv.height); g.globalAlpha = branch ? .5 : 1; g.drawImage(still, 0, 0);
  g.setTransform(R, 0, 0, R, 0, 0); g.globalCompositeOperation = 'lighter';
  const line = (x, a, w) => { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); x.pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); };
  for (const x of strands) if (x.p === hot || branch && x.p.cat === branch) { g.strokeStyle = `rgb(${mix(x.p.c, [255, 255, 255], x.p === hot ? .35 : .05).join()})`; line(x, x.p === hot ? .5 : .1, x.p === hot ? 1.2 : .8); }
  if (!flat) for (const q of sparks) { const f = q.t * (q.s.pts.length - 1), i = Math.floor(f), a = q.s.pts[i], b = q.s.pts[Math.min(i + 1, q.s.pts.length - 1)], m = f - i; if (i > drawn) continue;
    orb(g, a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m, 5.5, q.t < q.s.fork ? WARM : q.s.p.c, .85 * Math.sin(Math.PI * q.t) * (branch && q.s.p.cat !== branch ? .25 : 1)); }
  for (const p of sites) { const dim = branch && p.cat !== branch ? .22 : 1, tw = flat ? .8 : .8 + .2 * Math.sin(clock * (1 + p.i % 5 * .17) + p.ph), k = p === hot ? 1.7 : 1;
    orb(g, p.x, p.y, p.r * 5.2 * k * (.9 + .1 * tw), p.c, open * tw * dim); g.globalAlpha = open * dim; g.fillStyle = `rgb(${mix(p.c, [255, 255, 255], .72).join()})`; g.beginPath(); g.arc(p.x, p.y, p.r * .62 * k, 0, TAU); g.fill();
    if (p === hot) { g.globalAlpha = .9; g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); g.arc(p.x, p.y, p.r * 2.3 + 3, 0, TAU); g.stroke(); } }
}
function frame(now) {
  raf = 0; const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (off()) grow(N + 1); else { clock += dt; if (drawn <= N) grow(Math.min(N + 1, drawn + 1)); for (const q of sparks) { q.t += q.v * dt; if (q.t > 1) { q.t = 0; q.s = strands[Math.floor(Math.random() * strands.length)]; } } }
  draw(); if (!off()) kick();
}
const kick = () => { if (!raf && seen && !document.hidden && W) raf = requestAnimationFrame(frame); };

/* the card beside a light */
function show(p, pin) {
  hot = p; pinned = !!p && pin; cv.style.cursor = p ? 'pointer' : ''; card.hidden = !p; kick(); if (!p) return;
  card.style.setProperty('--a', HUE[p.cat]); card.href = p.a.href; card.dataset.site = p.name; card.querySelector('b').textContent = p.i + 1; card.querySelector('strong').textContent = p.name; card.querySelector('small').textContent = p.text;
  card.classList.toggle('pin', pinned);
  const w = card.offsetWidth, h = card.offsetHeight, up = p.y > h + 34;
  if (W < 560) { card.style.left = (W - w) / 2 + 'px'; card.style.top = H - h - 8 + 'px'; return; }   // on a phone the card waits below the crown
  card.style.left = Math.max(0, Math.min(W - w, p.x - w / 2)) + 'px'; card.style.top = (up ? p.y - h - 20 : p.y + 20) + 'px';
}
const near = (e, reach) => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, d = reach; for (const p of sites) { const q = Math.hypot(p.x - x, p.y - y) - p.r; if (q < d && (!branch || p.cat === branch)) { d = q; best = p; } } return best; };
box.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || card.contains(e.target)) return; const p = near(e, 16); if (p ? p !== hot : hot && !pinned) show(p, false); });
box.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !pinned) show(null); });
let touch = false; cv.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; });
cv.addEventListener('click', e => { const p = near(e, touch ? 26 : 16); if (p && !touch) { show(p, pinned); card.click(); } else show(p, true); });
addEventListener('keydown', e => { if (e.key === 'Escape' && hot) show(null); });

/* surprise me: one light at random, never the same twice in a row */
const lucky = document.querySelector('[data-lucky]');
lucky?.addEventListener('click', () => { const left = sites.filter(p => p !== hot && (!branch || p.cat === branch)); show(left[Math.floor(Math.random() * left.length)], true); const b = card.getBoundingClientRect(); if (b.top < 80 || b.bottom > innerHeight) box.scrollIntoView({ block: 'center', behavior: off() ? 'auto' : 'smooth' }); lucky.textContent = 'Another one'; });
if (lucky) lucky.hidden = false;

/* branches and the search box filter the list, and light up that part of the tree */
const jump = document.querySelector('.grove a[href="#all"]'), find = document.querySelector('#sitefind'), count = document.querySelector('.links-count'), chips = [...document.querySelectorAll('[data-branch]')], plain = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const sift = () => { const w = plain(find.value).split(/\s+/).filter(Boolean); let n = 0; for (const p of sites) { const ok = (!branch || p.cat === branch) && w.every(x => plain(p.name + ' ' + p.text).includes(x)); p.a.parentElement.hidden = !ok; n += ok; } if (jump) jump.textContent = branch ? 'See these ' + sites.filter(p => p.cat === branch).length : 'See all 100'; count.textContent = n ? n + (n === 1 ? ' website' : ' websites') : 'Nothing here by that name. Try another word.'; };
for (const b of chips) { b.disabled = false; b.addEventListener('click', () => { const v = b.dataset.branch; branch = branch === v ? '' : v; for (const c of chips) c.setAttribute('aria-pressed', c.dataset.branch === branch); if (hot && branch && hot.cat !== branch) show(null); sift(); kick(); }); }
find.addEventListener('input', sift);

new IntersectionObserver(v => { seen = v[0].isIntersecting; last = performance.now(); kick(); }).observe(box);
new ResizeObserver(() => { if (Math.abs(box.clientWidth - W) < 2 && Math.abs(box.clientHeight - H) < 90) return; const grown = drawn > N; plant(); if (grown) grow(N + 1); if (hot) show(null); kick(); }).observe(box);
document.addEventListener('visibilitychange', () => { last = performance.now(); kick(); });
document.addEventListener('click', e => { if (e.target.closest('[data-motion]')) setTimeout(kick, 0); });
})();
