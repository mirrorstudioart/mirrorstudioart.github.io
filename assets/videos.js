/* Project video library: reads assets/video/projects/videos.json and, on GitHub Pages,
   also lists every video uploaded to assets/video/projects/ in the repository. */
(function () {
  const box = document.getElementById('video-library');
  if (!box) return;
  const fa = document.documentElement.lang === 'fa';
  const DIR = 'assets/video/projects/';
  const EXT = /\.(mp4|webm|mov|m4v)$/i;
  const grid = box.querySelector('.vl-grid'), empty = box.querySelector('.vl-empty'), count = box.querySelector('.vl-count');
  const pretty = n => decodeURIComponent(n).replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  const resolve = f => /^(https?:)?\/\//.test(f) ? f : new URL(DIR + f, location.href).href;
  function loadPreview(vid) {
    if (vid.dataset.loaded) return;
    vid.dataset.loaded = 'true';
    vid.src = vid.dataset.src;
    vid.load();
  }

  async function manifest() {
    try {
      const r = await fetch(DIR + 'videos.json');
      if (!r.ok) return [];
      const j = await r.json();
      return (j.videos || []).filter(v => v && v.file);
    } catch (e) { return []; }
  }
  async function repoFiles() {
    const h = location.hostname;
    if (!h.endsWith('.github.io')) return [];
    const owner = h.replace('.github.io', '');
    const seg = location.pathname.split('/').filter(Boolean)[0];
    const candidates = seg && !seg.includes('.') ? [seg, h] : [h];
    for (const repo of candidates) {
      try {
        const r = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${DIR.slice(0, -1)}`);
        if (!r.ok) continue;
        const list = await r.json();
        if (Array.isArray(list)) return list.filter(f => f.type === 'file' && EXT.test(f.name)).map(f => ({ file: f.name }));
      } catch (e) { /* offline or rate-limited */ }
    }
    return [];
  }

  function card(v, i) {
    const src = resolve(v.file);
    const title = (fa && v.title_fa) || v.title || pretty(v.file.split('/').pop());
    const cat = (fa && v.category_fa) || v.category || (fa ? 'ویدیو' : 'Video');
    const a = document.createElement('button');
    a.type = 'button'; a.className = 'vl-card';
    a.setAttribute('aria-label', (fa ? 'پخش ' : 'Play ') + title);
    a.innerHTML = `<div class="vl-frame"><video muted loop playsinline preload="none"${v.poster ? ` poster="${resolve(v.poster)}"` : ''}></video><span class="vl-n">${String(i + 1).padStart(2, '0')}</span><span class="vl-play" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M5 3.5v9l7.5-4.5z"/></svg></span></div><div class="vl-cap"><b></b><span></span></div>`;
    const vid = a.querySelector('video');
    vid.dataset.src = src + (v.poster ? '' : '#t=0.5');
    a.querySelector('b').textContent = title;
    a.querySelector('.vl-cap span').textContent = cat;
    a.addEventListener('mouseenter', () => { loadPreview(vid); vid.play().catch(() => {}); });
    a.addEventListener('mouseleave', () => { vid.pause(); });
    vid.addEventListener('error', () => a.remove());
    a.addEventListener('click', () => openLb(src, title));
    return a;
  }

  // lightbox
  const lb = document.createElement('div');
  lb.className = 'vl-lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.hidden = true;
  lb.innerHTML = `<div class="vl-lb-in"><div class="vl-lb-top"><b></b><button type="button" class="vl-x" aria-label="${fa ? 'بستن' : 'Close'}"><svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div><video controls playsinline></video></div>`;
  document.body.appendChild(lb);
  const lv = lb.querySelector('video');
  function openLb(src, title) { lb.querySelector('b').textContent = title; lv.src = src; lb.hidden = false; document.documentElement.classList.add('menu-open'); lv.play().catch(() => {}); lb.querySelector('.vl-x').focus(); }
  function closeLb() { lv.pause(); lv.removeAttribute('src'); lv.load(); lb.hidden = true; document.documentElement.classList.remove('menu-open'); }
  lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('.vl-x')) closeLb(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !lb.hidden) closeLb(); });

  function render(videos) {
    grid.innerHTML = '';
    videos.forEach((v, i) => grid.appendChild(card(v, i)));
    if (count) count.textContent = String(videos.length).padStart(2, '0');
    empty.hidden = videos.length > 0;
    grid.hidden = videos.length === 0;
  }

  manifest().then(m => {
    render(m);
    repoFiles().then(g => {
      const seen = new Set(m.map(v => resolve(v.file)));
      const all = m.concat(g.filter(v => !seen.has(resolve(v.file))));
      if (all.length > m.length) render(all);
    });
  });
})();
