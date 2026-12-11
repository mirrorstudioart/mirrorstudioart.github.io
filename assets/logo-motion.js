/* Mirror Studio — particle logo that assembles and turns with the scroll (Work section).
   Local file, no external requests. Data: logo-pts.js */
(function () {
  var track = document.querySelector('.lm-track'), cvs = document.querySelector('.lm-c');
  var PTS = window.MS_PTS;
  if (!track || !cvs || !PTS) return;
  var ctx = cvs.getContext('2d'), stage = track.querySelector('.lm-stage');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STRIDE = 5, TOTAL = PTS.length / STRIDE;
  var small = Math.min(window.innerWidth, window.innerHeight) < 560;
  var N = small ? Math.floor(TOTAL * 0.6) : TOTAL;
  var F = Float32Array;
  var tx = new F(N), ty = new F(N), tz = new F(N), nx = new F(N), ny = new F(N), nz = new F(N);
  var sx = new F(N), sy = new F(N), sz0 = new F(N), delay = new F(N), bow = new F(N), ph = new F(N), psz = new F(N);
  var X = new F(N), Y = new F(N);
  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }
  for (var i = 0; i < N; i++) {
    var k = i * STRIDE;
    tx[i] = PTS[k] / 1000; ty[i] = PTS[k + 1] / 1000; tz[i] = PTS[k + 2] / 1000;
    var a = PTS[k + 3] / 100, b = PTS[k + 4] / 100;
    if (a === 0 && b === 0) { nx[i] = 0; ny[i] = 0; nz[i] = tz[i] > 0 ? 1 : -1; }
    else { var l = Math.hypot(a, b) || 1; nx[i] = a / l; ny[i] = b / l; nz[i] = 0; }
    var ang = Math.random() * Math.PI * 2, rad = Math.pow(Math.random(), 0.72);
    sx[i] = Math.cos(ang) * rad * 1.05 - 0.12 + gauss() * 0.08;
    sy[i] = Math.sin(ang) * rad * 0.9 + 0.1 + gauss() * 0.08;
    sz0[i] = (Math.random() - 0.5) * 1.3;
    delay[i] = 0.3 * Math.random() + 0.25 * (ty[i] + 0.5);
    if (Math.random() < 0.05) delay[i] = -0.3;
    bow[i] = (Math.random() - 0.5) * 0.5;
    ph[i] = Math.random() * 6.283;
    psz[i] = Math.random() < 0.18 ? 2 : 1.4;
  }
  var SPAN = 0.45, NL = 8, colors = [], theme = '';
  function makeColors() {
    var light = document.documentElement.getAttribute('data-theme') === 'light';
    theme = light ? 'light' : 'dark'; colors = [];
    for (var i = 0; i < NL; i++) {
      var t = Math.pow(i / (NL - 1), 0.9);
      colors.push(light
        ? 'rgb(' + Math.round(70 + 160 * t) + ',' + Math.round(8 + 22 * t) + ',' + Math.round(12 + 26 * t) + ')'
        : 'rgb(' + Math.round(54 + 201 * t) + ',' + Math.round(6 + 76 * t * t) + ',' + Math.round(9 + 57 * t * t) + ')');
    }
  }
  makeColors();
  var bins = []; for (i = 0; i < NL; i++) bins.push(new Int32Array(N));
  var cnt = new Int32Array(NL);
  var lx = -0.35, ly = -0.45, lz = 0.82, ll = Math.hypot(lx, ly, lz), LX = lx / ll, LY = ly / ll, LZ = lz / ll;
  var W = 0, H = 0, dpr = 1, cx = 0, cy = 0, L = 0;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = W / 2; cy = H / 2; L = Math.min(W * 0.72, H * 0.62);
  }
  resize(); window.addEventListener('resize', resize);
  var target = reduce ? 1 : 0, cur = target, live = true;
  function readScroll() {
    if (reduce) return;
    var r = track.getBoundingClientRect(), max = r.height - window.innerHeight;
    target = max > 0 ? Math.min(1, Math.max(0, -r.top / max)) : 0;
  }
  readScroll(); window.addEventListener('scroll', readScroll, { passive: true });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { live = e[0].isIntersecting; }, { rootMargin: '100px' }).observe(track);
  var easeIO = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var meter = track.querySelector('.lm-n');

  function frame(now) {
    requestAnimationFrame(frame);
    if (!live) return;
    var cth = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    if (cth !== theme) makeColors();
    var t = now * 0.001;
    cur += (target - cur) * (reduce ? 1 : 0.075);
    if (Math.abs(target - cur) < 0.0004) cur = target;
    if (meter) meter.textContent = String(Math.round(cur * 100)).padStart(3, '0');
    var rot = cur * Math.PI * 2, tilt = 0.3 * Math.sin(cur * Math.PI);
    var cr = Math.cos(rot), sr = Math.sin(rot), ct = Math.cos(tilt), st = Math.sin(tilt);
    var f = L * 2.6, idle = reduce ? 0 : 1;
    ctx.clearRect(0, 0, W, H); cnt.fill(0);
    for (var i = 0; i < N; i++) {
      var lp = (cur - delay[i]) / SPAN; lp = lp < 0 ? 0 : lp > 1 ? 1 : lp;
      var e = easeIO(lp);
      var px = sx[i] * W * 0.55, py = sy[i] * H * 0.55, pz = sz0[i] * L;
      var qx = tx[i] * L, qy = ty[i] * L, qz = tz[i] * L, dx = qx - px, dy = qy - py;
      var arc = Math.sin(Math.PI * e) * bow[i], amp = ((1 - e) * 16 + e * 0.6) * idle;
      var x = px + dx * e - dy * arc + Math.sin(t * 0.7 + ph[i]) * amp;
      var y = py + dy * e + dx * arc + Math.cos(t * 0.6 + ph[i] * 1.3) * amp;
      var z = pz + (qz - pz) * e;
      var x1 = x * cr + z * sr, z1 = -x * sr + z * cr;
      var y2 = y * ct - z1 * st, z2 = y * st + z1 * ct;
      var s = f / (f - z2);
      X[i] = cx + x1 * s; Y[i] = cy + y2 * s;
      var n1x = nx[i] * cr + nz[i] * sr, n1z = -nx[i] * sr + nz[i] * cr;
      var n2y = ny[i] * ct - n1z * st, n2z = ny[i] * st + n1z * ct;
      var diff = Math.max(0, n1x * LX + n2y * LY + n2z * LZ);
      var lum = 0.28 + 0.72 * diff;
      if (n2z < 0.02) lum *= 0.3;
      lum += 0.12 * (s - 1) * 4;
      lum = 0.6 + (lum - 0.6) * e;
      var lv = Math.floor(lum * NL); lv = lv < 0 ? 0 : lv > NL - 1 ? NL - 1 : lv;
      bins[lv][cnt[lv]++] = i;
    }
    ctx.globalAlpha = 0.55 + 0.45 * Math.min(1, cur * 1.6);
    for (var v = 0; v < NL; v++) {
      ctx.fillStyle = colors[v];
      var arr = bins[v], c = cnt[v];
      for (var q = 0; q < c; q++) { var j = arr[q], sz = psz[j]; ctx.fillRect(X[j] - sz / 2, Y[j] - sz / 2, sz, sz); }
    }
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
})();

/* scrubbed headline: each word rises into place exactly as the scroll moves (no timers) */
(function () {
  var h = document.querySelector('.lm-h[data-split]'), track = document.querySelector('.lm-track');
  if (!h || !track) return;
  var words = h.textContent.trim().split(/\s+/), reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  h.setAttribute('aria-label', h.textContent.trim()); h.textContent = '';
  var els = words.map(function (w, i) {
    var l = document.createElement('span'); l.className = 'lm-l'; l.style.setProperty('--l', i); l.setAttribute('aria-hidden', 'true');
    var s = document.createElement('span'); s.className = 'lm-w'; s.textContent = w; l.appendChild(s); h.appendChild(l); return s;
  });
  var cur = reduce ? 1 : 0, target = cur;
  function read() {
    if (reduce) return;
    var r = track.getBoundingClientRect(), max = r.height - window.innerHeight;
    target = max > 0 ? Math.min(1, Math.max(0, -r.top / max)) : 0;
  }
  read(); window.addEventListener('scroll', read, { passive: true });
  function tick() {
    requestAnimationFrame(tick);
    cur += (target - cur) * (reduce ? 1 : 0.12);
    var n = els.length;
    for (var i = 0; i < n; i++) {
      var a = 0.04 + i * 0.16, b = a + 0.2;               // each word owns a slice of the scroll
      var p = Math.min(1, Math.max(0, (cur - a) / (b - a)));
      var e = 1 - Math.pow(1 - p, 3);
      els[i].style.transform = 'translate3d(0,' + ((1 - e) * 105) + '%,0)';
      els[i].style.opacity = e;
    }
  }
  requestAnimationFrame(tick);
})();
