/* Connectome link: shows the other Ascension Technologies sites, as atdao.org last saw them.
   Keep a copy of this file on your own site. It reads one public list and sends nothing about the visitor.

   <div data-connectome="aventi"><a href="https://atdao.org/">Part of Ascension Technologies</a></div>
   <script src="/connectome-link.js" defer></script>

   data-connectome is this site's id in https://atdao.org/connectome/sites.json, so it leaves itself out.
   If the list cannot be read, the plain link stays exactly as it is. Style it with .connectome-sites. */
(() => {
  const spots = document.querySelectorAll('[data-connectome]');
  if (!spots.length || !window.fetch) return;
  const safe = u => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };
  fetch('https://atdao.org/connectome/sites.json', { credentials: 'omit', referrerPolicy: 'no-referrer' })
    .then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(list => spots.forEach(spot => {
      const ul = document.createElement('ul');
      ul.className = 'connectome-sites';
      for (const s of list.sites) {
        if (s.id === spot.dataset.connectome || s.id === 'atdao' || s.offline || !safe(s.url)) continue;
        const a = document.createElement('a'), li = document.createElement('li');
        a.href = s.url; a.textContent = s.name; a.title = s.now || s.kind;
        li.append(a); ul.append(li);
      }
      if (ul.children.length) spot.append(ul);
    }))
    .catch(() => {});
})();
