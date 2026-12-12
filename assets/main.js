/* MIRROR STUDIO v2 — main.js
   No libraries. Includes its own smooth scroll (wheel is eased, touch and keyboard stay native). */
(() => {
  'use strict';
  const d = document, root = d.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- 1. page transition: panels meet at the seam ---------- */
  let started = false;
  const start = () => {
    if (started) return; started = true;
    root.classList.remove('wipe-closed');
    setTimeout(() => root.classList.add('ready'), reduce ? 0 : 380);
  };
  const stmtVideo = d.querySelector('.stmt-vid[data-src]');
  if (stmtVideo && !reduce) {
    const loadVideo = () => {
      if (!stmtVideo.src) {
        stmtVideo.src = stmtVideo.dataset.src;
        stmtVideo.load();
      }
      stmtVideo.play().catch(() => {});
    };
    if ('IntersectionObserver' in window) {
      const videoObserver = new IntersectionObserver(entries => {
        if (entries[0].intersectionRatio >= 0.1) loadVideo();
        else stmtVideo.pause();
      }, { threshold: 0.1 });
      videoObserver.observe(stmtVideo.parentElement);
    } else loadVideo();
  }
  addEventListener('load', () => setTimeout(start, 80));
  setTimeout(start, 2400);                                   // safety net
  addEventListener('pageshow', e => { if (e.persisted) { started = false; start(); } });

  d.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    const href = a.getAttribute('href');
    if (href.charAt(0) === '#') {                              // in-page anchor: eased scroll
      const el = d.querySelector(href);
      if (el) { e.preventDefault(); glideTo(el.getBoundingClientRect().top + scrollY); }
      return;
    }
    let url;
    try { url = new URL(a.href, location.href); } catch (_) { return; }
    if (!/^(https?|file):$/.test(url.protocol) || url.protocol !== location.protocol || url.host !== location.host) return;
    if (!/(\.html?|\/)$/.test(url.pathname) || url.pathname === location.pathname) return;
    if (!url.searchParams.has('lang')) url.searchParams.set('lang', root.lang === 'fa' ? 'fa' : 'en');
    e.preventDefault();
    root.classList.add('wipe-closed');
    setTimeout(() => { location.href = url.href; }, reduce ? 0 : 780);
  });

  /* ---------- 2. fit the giant words to the width of the screen ---------- */
  const fitWord = (box, measure, maxFs) => {
    const word = box.querySelector('.word, .foot-word') || box;
    const left = parseFloat(getComputedStyle(word).left) || parseFloat(getComputedStyle(word).marginLeft) || 20;
    const avail = box.clientWidth - left * 2;
    const fs = parseFloat(getComputedStyle(measure).fontSize);
    const w = measure.getBoundingClientRect().width || measure.offsetWidth;
    if (!w) return;
    box.style.setProperty('--fs', Math.min(fs * avail / w * 0.996, maxFs) + 'px');
  };
  const fitAll = () => {
    d.querySelectorAll('.seam').forEach(s => {
      const m = s.querySelector('.seam-top .word > span'); if (!m) return;
      const topH = s.querySelector('.seam-top').clientHeight;
      const botH = s.querySelector('.seam-bot').clientHeight;
      const small = innerWidth < 760;
      // the word must leave room for the tagline above and for the link below its reflection
      fitWord(s, m, Math.min((topH - (small ? 130 : 170)) / 0.76, (botH - (small ? 120 : 130)) / 0.76));
    });
    d.querySelectorAll('.foot-wrap').forEach(f => {
      const m = f.querySelector('.foot-word > span'); if (m) fitWord(f, m, 9999);
    });
    measureMarq();
  };

  /* ---------- 3. smooth scroll: eased wheel for mice, trackpads and touch stay native ---------- */
  let target = scrollY, cur = scrollY, animating = false, padUntil = 0;
  const maxScroll = () => Math.max(0, root.scrollHeight - innerHeight);
  const glideTo = y => {
    if (reduce) { scrollTo(0, y); return; }
    if (!animating) cur = scrollY;
    target = clamp(y, 0, maxScroll()); animating = true;
    scheduleFrame();
  };
  let framePending = false;
  function scheduleFrame() {
    if (!framePending) {
      framePending = true;
      requestAnimationFrame(frame);
    }
  }
  if (!reduce) {
    addEventListener('wheel', e => {
      if (e.ctrlKey || e.defaultPrevented || root.classList.contains('menu-open')) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.target.closest && e.target.closest('textarea,select,[data-native-scroll]')) return;
      const now = performance.now();
      if (e.deltaMode === 0 && (Math.abs(e.deltaY) < 40 || e.deltaY % 1 !== 0)) padUntil = now + 1500;   // trackpad signature
      if (now < padUntil) return;
      e.preventDefault();
      if (!animating) cur = scrollY;
      const k = e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight : 1;
      target = clamp((animating ? target : scrollY) + e.deltaY * k, 0, maxScroll());
      animating = true;
      scheduleFrame();
    }, { passive: false });
  }
  addEventListener('scroll', () => {
    if (!reduce && !animating) target = cur = scrollY;
    scheduleFrame();
  }, { passive: true });

  /* ---------- 4. per-frame effects ---------- */
  const seams = [...d.querySelectorAll('.seam')];
  const medias = [...d.querySelectorAll('.media')];
  const marqs = [...d.querySelectorAll('[data-marq]')].map(el => ({ el, dir: Number(el.dataset.marq) || 1, x: 0, w: 0 }));
  function measureMarq() { marqs.forEach(m => { m.w = m.el.scrollWidth / 2; }); }
  let prevY = scrollY, vel = 0;

  // cursor lens
  let lens = null, lx = 0, ly = 0, tx = 0, ty = 0;
  if (false) {
    lens = d.createElement('div');
    lens.className = 'lens'; lens.setAttribute('aria-hidden', 'true');
    d.body.appendChild(lens);
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; root.classList.add('has-lens'); }, { passive: true });
    root.addEventListener('mouseleave', () => root.classList.remove('has-lens'));
    d.addEventListener('pointerover', e => { const c = e.target.closest ? e.target : null; const inNav = !!(c && c.closest('.nav,.menu')); lens.classList.toggle('in-nav', inNav); lens.classList.toggle('on', !inNav && !!(c && c.closest('a,button,[data-lens]'))); });
  }

  const frame = () => {
    framePending = false;
    if (animating) {
      cur += (target - cur) * 0.11;
      if (Math.abs(target - cur) < 0.4) { cur = target; animating = false; }
      scrollTo(0, cur);
    }
    const y = scrollY;
    vel += ((y - prevY) - vel) * 0.14; prevY = y;

    seams.forEach(s => s.style.setProperty('--p', clamp(y / (s.offsetHeight || 1), 0, 1).toFixed(4)));

    if (!reduce) marqs.forEach(m => {
      if (!m.w) return;
      m.x -= (0.55 + Math.min(Math.abs(vel), 60) * 0.32) * m.dir * (vel < 0 ? -1 : 1);
      if (m.x <= -m.w) m.x += m.w; else if (m.x > 0) m.x -= m.w;
      m.el.style.transform = `translate3d(${m.x.toFixed(2)}px,0,0)`;
    });

    if (!reduce) medias.forEach(m => {
      const r = m.parentElement.getBoundingClientRect();
      if (r.bottom < -120 || r.top > innerHeight + 120) return;
      m.style.setProperty('--py', (((r.top + r.height / 2 - innerHeight / 2) / innerHeight) * -46).toFixed(1) + 'px');
    });

    if (lens) {
      lx += (tx - lx) * 0.22; ly += (ty - ly) * 0.22;
      lens.style.transform = `translate3d(${lx.toFixed(1)}px,${ly.toFixed(1)}px,0)`;
    }
    fxFrame(y);
    if (animating || (!reduce && marqs.length)) scheduleFrame();
  };

  /* ---------- 5. reveals ---------- */
  d.querySelectorAll('[data-stagger]').forEach(p => [...p.children].forEach((c, i) => {
    if (!c.hasAttribute('data-r')) c.setAttribute('data-r', '');
    c.style.setProperty('--d', (i * 0.08).toFixed(2) + 's');
  }));
  const targets = [...d.querySelectorAll('[data-r],[data-lines]')];
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    targets.forEach(t => io.observe(t));
  } else targets.forEach(t => t.classList.add('is-in'));

  /* ---------- 6. accordion, menu, filter, form, year ---------- */
  d.querySelectorAll('.acc-btn').forEach(b => b.addEventListener('click', () => {
    b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'));
  }));

  const mb = d.querySelector('.menu-btn'), menu = d.getElementById('menu');
  if (mb && menu) {
    const set = open => {
      mb.setAttribute('aria-expanded', String(open));
      mb.classList.toggle('is-open', open);
      const fa = root.lang === 'fa';
      mb.setAttribute('aria-label', open ? (fa ? 'بستن منو' : 'Close navigation menu') : (fa ? 'بازکردن منو' : 'Open navigation menu'));
      menu.classList.toggle('open', open);
      root.classList.toggle('menu-open', open);
    };
    mb.addEventListener('click', () => set(mb.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', e => { if (e.target.closest('a') || e.target.closest('.menu-close') || e.target === menu) set(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  }

  const chips = d.querySelectorAll('[data-filter]');
  chips.forEach(c => c.addEventListener('click', () => {
    const f = c.dataset.filter;
    chips.forEach(x => x.setAttribute('aria-pressed', String(x === c)));
    d.querySelectorAll('[data-cat]').forEach(t => { t.hidden = !(f === 'all' || t.dataset.cat === f); });

  }));

  const form = d.getElementById('contact-form');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(form);
    const subject = encodeURIComponent(`[${f.get('type')}] ${f.get('name')}`);
    const body = encodeURIComponent(`${f.get('message')}\n\n— ${f.get('name')} (${f.get('email')})`);
    const note = d.getElementById('form-note');
    if (note) note.textContent = 'Opening your email app…';
    location.href = `mailto:${form.dataset.email}?subject=${subject}&body=${body}`;
  });

  d.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* ---------- 6b. bold agency layer: scroll-driven words, highlights, cursor labels ---------- */
  const fa = root.lang === 'fa';

  // scroll-linked statement: words slide with the scroll, the reflection slides back
  const sx = [...d.querySelectorAll('[data-scrollx]')].map(el => ({ el, tracks: [...el.querySelectorAll('.stmt-track')] }));

  // scroll-linked fill text; <mark> words light up red
  const fills = [...d.querySelectorAll('[data-fill]')].map(el => {
    const spans = [];
    const add = (parent, text, hl) => text.split(/\s+/).filter(Boolean).forEach(w => {
      const s = d.createElement('span'); s.className = 'w' + (hl ? ' hl' : ''); s.textContent = w;
      parent.appendChild(s); parent.appendChild(d.createTextNode(' ')); spans.push(s);
    });
    const nodes = [...el.childNodes]; el.textContent = '';
    nodes.forEach(n => {
      if (n.nodeType === 3) add(el, n.textContent, false);
      else if (n.tagName === 'MARK') add(el, n.textContent, true);
      else add(el, n.textContent, false);
    });
    return { el, spans };
  });

  // cursor: a label bubble over anything with data-cursor
  if (lens) {
    const lab = d.createElement('span'); lens.appendChild(lab);
    d.addEventListener('pointerover', e => {
      const t = e.target.closest && e.target.closest('[data-cursor]');
      lens.classList.toggle('lab', !!t);
      if (t) lab.textContent = t.dataset.cursor;
    });
  }

  function fxFrame(y) {
    const vh = innerHeight, vw = innerWidth;
    sx.forEach(g => {
      const r = g.el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;
      const p = clamp((vh - r.top) / (vh + r.height), 0, 1);
      g.tracks.forEach(t => {
        const span = Math.max(0, t.scrollWidth - vw), dir = Number(t.dataset.dir) || -1;
        const x = dir < 0 ? -span * p : -span * (1 - p);
        t.style.transform = `translate3d(${(fa ? -x : x).toFixed(1)}px,0,0)`;
      });
    });
    fills.forEach(f => {
      const r = f.el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh) return;
      const n = f.spans.length, k = clamp((vh * 0.86 - r.top) / (vh * 0.4 + r.height), 0, 1) * (n + 2);
      f.spans.forEach((s, i) => {
        const v = clamp(k - i, 0, 1);
        s.style.opacity = (0.2 + 0.8 * v).toFixed(2);
        if (s.classList.contains('hl')) s.classList.toggle('lit', v > 0.95);
      });
    });
  }

  /* ---------- 7. layout passes ---------- */
  let rz = 0;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { fitAll(); scheduleFrame(); }, 120); });
  fitAll();
  scheduleFrame();
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => { fitAll(); scheduleFrame(); });
})();
/* theme toggle (light / dark), remembered in this browser only */
(() => {
  const root = document.documentElement, btn = document.querySelector('.theme-btn');
  if (!btn) return;
  const meta = document.querySelector('meta[name="theme-color"]');
  const sync = () => {
    const light = root.getAttribute('data-theme') === 'light';
    btn.setAttribute('aria-pressed', String(light));
    if (meta) meta.setAttribute('content', light ? '#f3f0eb' : '#0b0b0b');
  };
  sync();
  btn.addEventListener('click', () => {
    const light = root.getAttribute('data-theme') !== 'light';
    if (light) root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme');
    try { localStorage.setItem('ms-theme', light ? 'light' : 'dark'); } catch (e) {}
    sync();
  });
})();
