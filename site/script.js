(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var bar = document.getElementById('bar');
  function onScroll() { bar.classList.toggle('solid', window.scrollY > 40); }
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  /* the front lawn: a striped, mown lawn under an overgrown one you can mow away */
  var wrap = document.getElementById('lawnwrap'), cut = document.getElementById('cut'), cv = document.getElementById('shag'), mower = document.getElementById('mower');
  var chip = document.getElementById('chip'), chipText = document.getElementById('chip-text'), chipPct = document.getElementById('chip-pct'), all = document.getElementById('mow-all');
  var cc = cut.getContext('2d'), ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, CELL = 36, cols = 0, rows = 0, seen, seenCount = 0, finished = false, BR = 38;

  function rand(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function drawCut() {
    /* stripes that run toward a vanishing point, so the lawn reads as a front yard */
    var vx = W / 2, vy = -H * 0.9, bw = Math.max(90, W / 9), n = Math.ceil(W / bw) + 6;
    function xAt(k, y) { var bx = vx + k * bw; return vx + (bx - vx) * ((y - vy) / (H - vy)); }
    cc.setTransform(dpr, 0, 0, dpr, 0, 0); cc.clearRect(0, 0, W, H);
    for (var k = -n; k < n; k++) {
      cc.fillStyle = (k & 1) ? '#5f8a47' : '#76a05a';
      cc.beginPath(); cc.moveTo(xAt(k, 0), 0); cc.lineTo(xAt(k + 1, 0), 0); cc.lineTo(vx + (k + 1) * bw, H); cc.lineTo(vx + k * bw, H); cc.closePath(); cc.fill();
    }
    var g = cc.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(206,222,190,.45)'); g.addColorStop(.5, 'rgba(206,222,190,0)'); g.addColorStop(1, 'rgba(20,40,15,.18)');
    cc.fillStyle = g; cc.fillRect(0, 0, W, H);
  }

  function drawShag() {
    var r = rand(11), greens = ['#4d6e3e', '#5f8049', '#3a5a30', '#6d8f55', '#2f4a28', '#587a43'];
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#3f5f35'; ctx.fillRect(0, 0, W, H);
    ctx.lineCap = 'round';
    var n = Math.floor(W * H / 85);
    for (var i = 0; i < n; i++) {
      var x = r() * W, y = r() * H, len = 10 + r() * 20, a = (r() - 0.5) * 0.9;
      ctx.strokeStyle = r() < 0.05 ? '#b5ad60' : greens[Math.floor(r() * greens.length)];
      ctx.lineWidth = 1.2 + r() * 1.4;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a) * len, y - Math.cos(a) * len); ctx.stroke();
    }
    for (var d = 0; d < Math.floor(W / 110); d++) {
      var dx = r() * W, dy = r() * H;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(dx, dy, 3.6, 0, 7); ctx.fill();
      ctx.fillStyle = '#e3b83a'; ctx.beginPath(); ctx.arc(dx, dy, 1.6, 0, 7); ctx.fill();
    }
  }

  function size() {
    W = wrap.clientWidth; H = wrap.clientHeight; dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    BR = W < 700 ? 30 : 38;
    [cut, cv].forEach(function (c) { c.width = W * dpr; c.height = H * dpr; });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / CELL); rows = Math.ceil(H / CELL); seen = new Uint8Array(cols * rows); seenCount = 0;
    drawCut(); drawShag();
  }

  function mark(x, y) {
    var cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
    for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
      var a = cx + i, b = cy + j; if (a < 0 || b < 0 || a >= cols || b >= rows) continue;
      var k = b * cols + a; if (!seen[k]) { seen[k] = 1; seenCount++; }
    }
  }
  function pct() { return Math.min(100, Math.round(seenCount / (cols * rows) * 100)); }
  function cutLine(x0, y0, x1, y1) {
    ctx.globalCompositeOperation = 'destination-out'; ctx.lineWidth = BR * 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    var steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 24));
    for (var s = 0; s <= steps; s++) mark(x0 + (x1 - x0) * s / steps, y0 + (y1 - y0) * s / steps);
    var p = pct(); chipPct.textContent = p + '%';
    if (p >= 88 && !finished) finish(); else if (p > 0 && !finished) chipText.textContent = 'Keep going';
  }
  function finish() {
    if (finished) return; finished = true;
    cv.classList.add('done'); chip.classList.add('finished');
    chipText.textContent = 'Neat. That is the standard.'; chipPct.textContent = '100%'; mower.style.opacity = 0;
  }

  var last = null, demoRunning = false;
  function pos(e) { var b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
  cv.addEventListener('pointermove', function (e) {
    if (finished || demoRunning) return;
    if (e.pointerType !== 'mouse' && !(e.buttons || last)) return;
    var p = pos(e); if (last) cutLine(last[0], last[1], p[0], p[1]); else cutLine(p[0], p[1], p[0], p[1]); last = p;
  });
  cv.addEventListener('pointerdown', function (e) { last = pos(e); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { last = null; }); });
  all.addEventListener('click', finish);

  function demo() {
    var y0 = H * 0.2, rowsY = [y0, y0 + BR * 1.7, y0 + BR * 3.4], pts = [];
    rowsY.forEach(function (y, i) { var xa = i % 2 ? W + 40 : -40, xb = i % 2 ? -40 : W + 40; pts.push([xa, y], [xb, y]); });
    var seg = 0, t0 = null, speed = 1500, from = pts[0], to = pts[1], prev = null;
    demoRunning = true; mower.style.opacity = 1;
    function step(ts) {
      if (finished) { demoRunning = false; return; }
      if (t0 === null) t0 = ts;
      var dist = Math.hypot(to[0] - from[0], to[1] - from[1]), f = Math.min(1, (ts - t0) / 1000 * speed / dist);
      var x = from[0] + (to[0] - from[0]) * f, y = from[1] + (to[1] - from[1]) * f;
      if (prev) cutLine(prev[0], prev[1], x, y);
      prev = [x, y];
      mower.style.transform = 'translate(' + (x - 36) + 'px,' + (y - 22) + 'px) scaleX(' + (to[0] > from[0] ? 1 : -1) + ')';
      if (f >= 1) {
        seg += 2; if (seg >= pts.length - 1) { demoRunning = false; mower.style.opacity = 0; return; }
        from = pts[seg]; to = pts[seg + 1]; t0 = ts; prev = null;
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  size();
  var lastW = window.innerWidth;
  window.addEventListener('resize', function () { if (window.innerWidth !== lastW) { lastW = window.innerWidth; if (!finished) size(); else { size(); } } });
  if (reduce) finish(); else setTimeout(demo, 700);

  /* photos: files named img/photo-1.jpg to photo-8.jpg appear in a gallery */
  var found = [], pending = 8;
  for (var n = 1; n <= 8; n++) (function (i) {
    var im = new Image();
    im.onload = function () { found[i] = im; settle(); };
    im.onerror = function () { settle(); };
    im.src = 'img/photo-' + i + '.jpg';
  })(n);
  function settle() {
    if (--pending) return;
    var list = found.filter(Boolean); if (!list.length) return;
    var grid = document.getElementById('grid');
    list.forEach(function (im, i) { im.alt = 'A lawn in the Fernvale area, photo ' + (i + 1); im.loading = 'lazy'; grid.appendChild(im); });
    document.getElementById('gallery').hidden = false;
  }
})();
