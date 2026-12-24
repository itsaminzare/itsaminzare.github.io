// Butterflies behind the page. Each wing is drawn once, as dots like the roses, and then only moved and folded,
// 30 times a second. Some fly in as the roses open, others slip out from behind the open blooms;
// they wander, and now and then settle on a flower.
(() => {
  const canvas = document.getElementById("butterflies"), roses = document.getElementById("roses");
  if (!canvas) return;
  const ctx = canvas.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const R = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;

  // inner colour, outer colour, border, spots
  const KINDS = [
    ["#7fd4ff", "#1765d8", "#0a1633", "#ffffff"], ["#ffc04d", "#e8590c", "#241008", "#fff3d6"], ["#fff3a3", "#f2b705", "#5a3d05", "#fffbe0"],
    ["#d9b3ff", "#7a35d0", "#1e0b3a", "#ffe9ff"], ["#9ff0d0", "#0d9f7d", "#04261f", "#eafff7"], ["#ffb3c7", "#e0245e", "#33081a", "#ffeef3"],
    ["#ffffff", "#c9d6ea", "#39455c", "#7d8fb0"], ["#ff9d76", "#c81e1e", "#1d0606", "#ffd9a8"], ["#b9e769", "#4d9a1c", "#13270a", "#f7ffe0"],
  ];
  const W = 34, H = 46, DOT = 4; // one wing, in dots
  function wing([inner, outer, border, spot]) {
    const s = document.createElement("canvas"); s.width = W; s.height = H; const c = s.getContext("2d", { willReadFrequently: true });
    const part = (path, cx, cy, r, spots) => {
      c.save(); c.beginPath(); path(); c.closePath(); c.clip();
      const g = c.createRadialGradient(1, 22, 1, cx, cy, r); g.addColorStop(0, inner); g.addColorStop(.72, outer); g.addColorStop(1, outer); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.strokeStyle = border; c.globalAlpha = .55; c.lineWidth = .8;
      for (const [x, y] of spots.veins) { c.beginPath(); c.moveTo(0, 22); c.quadraticCurveTo(x * .5, (22 + y) / 2 - 1, x, y); c.stroke(); }
      c.globalAlpha = 1; c.lineWidth = 6.5; c.beginPath(); path(); c.stroke();
      c.fillStyle = spot; for (const [x, y, q] of spots.dots) { c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); }
      c.restore();
    };
    part(() => { c.moveTo(0, 23); c.bezierCurveTo(4, 27, 22, 25, 24, 31); c.bezierCurveTo(26, 39, 16, 46, 10, 42); c.bezierCurveTo(5, 38, 2, 31, 0, 25); }, 14, 33, 15,
      { veins: [[22, 32], [17, 41], [9, 41]], dots: [[21, 34, 1.1], [17, 39.5, 1.1], [11.5, 40.5, 1]] });
    part(() => { c.moveTo(0, 22); c.bezierCurveTo(5, 10, 18, 1, 31, 1); c.bezierCurveTo(35, 5, 32, 18, 25, 25); c.bezierCurveTo(18, 29, 5, 27, 0, 24); }, 20, 14, 21,
      { veins: [[31, 4], [31, 12], [27, 21], [17, 26]], dots: [[29.5, 5, 1.2], [30, 10, 1.2], [28.5, 15.5, 1.1], [26, 20.5, 1]] });
    const px = c.getImageData(0, 0, W, H).data, o = document.createElement("canvas"); o.width = W * DOT; o.height = H * DOT; const d = o.getContext("2d");
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, a = px[i + 3] / 255; if (a < .3) continue;
      d.fillStyle = `rgb(${px[i]},${px[i + 1]},${px[i + 2]})`; d.globalAlpha = .5; d.fillRect(x * DOT, y * DOT, DOT, DOT);
      d.globalAlpha = 1; d.beginPath(); d.arc((x + .5) * DOT, (y + .5) * DOT, DOT * .56, 0, TAU); d.fill();
    }
    return o;
  }
  const wings = KINDS.map(wing);

  // outlines of the open roses, in the picture's own pixels: x, y, x, y ...
  const WIDE = [[1280,300,1316,188,1332,152,1360,124,1500,124,1588,152,1692,204,1760,256,1852,416,1860,472,1852,504,1840,528,1816,548,1784,564,1712,572,1644,572,1492,568,1408,532,1316,428,1292,392,1280,348],[764,412,776,356,836,316,860,304,904,296,968,292,1064,292,1112,304,1160,340,1180,364,1196,400,1200,452,1192,504,1168,524,1140,544,1088,572,1008,576,960,576,892,564,860,556,820,532,788,504,768,484],[340,612,356,560,412,512,448,488,536,468,576,468,632,484,688,556,688,592,632,656,584,676,452,692,400,692,372,680,340,648],[124,704,184,660,228,652,284,648,276,704,260,728,236,744,164,748,132,744],[1252,684,1264,660,1300,660,1328,668,1368,692,1396,712,1472,824,1484,860,1484,896,1444,908,1368,896,1316,876,1288,864,1252,740]];
  const TALL = [[268,336,280,260,288,232,300,216,432,188,464,188,492,196,576,228,592,240,620,384,628,448,628,480,516,504,416,504,352,480,328,460,272,384],[60,700,80,656,108,604,140,576,236,556,276,556,316,564,356,584,440,632,444,676,440,736,396,772,372,784,212,820,168,820,120,808,64,760],[476,808,516,800,564,804,624,832,680,936,680,972,664,988,628,988,576,980,520,956,480,856],[24,1036,36,1020,64,996,104,988,136,988,180,1000,180,1044,172,1064,160,1088,124,1092,88,1092,32,1076]];
  let vw = 1, vh = 1, tall = false, perches = [], blooms = [], outside = null;
  function size() {
    vw = innerWidth; vh = innerHeight; tall = vh > vw; const dpr = Math.min(1.5, devicePixelRatio || 1);
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // where the open roses sit in the picture, carried through the same crop the page gives it
    const [pw, ph, at] = tall ? [720, 1440, [[470, 330], [190, 690], [560, 900], [100, 1110]]] : [1920, 1080, [[1500, 330], [900, 420], [1330, 760], [470, 590]]];
    const k = Math.max(vw / pw, vh / ph), X = (x) => vw - (pw - x) * k, Y = (y) => vh - (ph - y) * k;
    perches = at.map(([x, y]) => ({ x: X(x), y: Y(y), by: null }));
    outside = new Path2D(); outside.rect(-200, -200, vw + 400, vh + 400); blooms = [];
    for (const h of tall ? TALL : WIDE) {
      const path = new Path2D(); let sx = 0, sy = 0; const n = h.length / 2;
      for (let i = 0; i < n; i++) { const x = X(h[2 * i]), y = Y(h[2 * i + 1]); sx += x / n; sy += y / n; i ? path.lineTo(x, y) : path.moveTo(x, y); }
      path.closePath(); outside.addPath(path); if (sx > 20 && sx < vw - 20) blooms.push({ path, x: sx, y: sy });
    }
  }
  size();

  const n = tall ? 9 : 19;
  const open = () => !roses || !roses.currentSrc || !roses.getAttribute("src") || roses.ended || roses.currentTime > 9.5; // the blooms are full
  const flock = Array.from({ length: n }, (_, i) => {
    const side = Math.random() < .5, big = R(0, 1), hidden = !still && i % 2 === 1;
    return { img: wings[i % wings.length], size: (tall ? 15 : 20) + big * big * (tall ? 16 : 30), x: side ? -80 : vw + 80, y: R(.15, .95) * vh, a: side ? R(-.6, .6) : Math.PI + R(-.6, .6),
      v: R(55, 110), turn: 0, beat: R(0, TAU), rate: R(13, 19), glide: 0, hidden, out: null, wait: still ? 0 : hidden ? i * .55 : 4.5 + i * .4, seed: R(0, 99), to: null, rest: 0, tired: R(10, 45), show: 0 };
  });

  function move(b, dt, t) {
    if (b.wait > 0) {
      if (b.hidden && !open()) return;
      b.wait -= dt; if (b.wait > 0 || !b.hidden) return;
      b.out = blooms[Math.floor(R(0, blooms.length))]; if (b.out) { b.x = b.out.x; b.y = b.out.y; b.a = R(0, TAU); b.show = 1; }
    }
    b.show = Math.min(1, b.show + dt);
    if (b.out) { // still behind its rose: head straight out until every side of it is clear
      const q = b.size * 1.1, px = canvas.width / vw, inside = [[0, 0], [q, 0], [-q, 0], [0, q], [0, -q]].some(([x, y]) => ctx.isPointInPath(b.out.path, (b.x + x) * px, (b.y + y) * px));
      if (!inside) b.out = null;
      if (b.y > vh - 60) b.a = -Math.PI / 2;
      b.beat += dt * b.rate; b.fold = .56 + .44 * Math.cos(b.beat); b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt; return;
    }
    if (b.rest > 0) { // sitting on a flower, wings slowly opening and closing
      b.rest -= dt; b.beat += dt * 1.7; b.fold = .62 + .38 * Math.sin(b.beat);
      if (b.rest <= 0) { b.to.by = null; b.to = null; b.tired = R(25, 60); }
      return;
    }
    b.tired -= dt;
    if (b.tired < 0 && !b.to) { const p = perches.find((q) => !q.by && q.x > 30 && q.x < vw - 30 && Math.random() < .5); if (p) { p.by = b; b.to = p; } else b.tired = 4; }
    let goal = b.a + Math.sin(t * .9 + b.seed) * .9 + Math.sin(t * 2.3 + b.seed * 3) * .7, pull = 1.3, speed = b.v;
    const m = 60;
    if (b.to) {
      const dx = b.to.x - b.x, dy = b.to.y - b.y, d = Math.hypot(dx, dy); goal = Math.atan2(dy, dx); pull = 3.2; speed = Math.min(b.v, 22 + d * .9);
      if (d < 7) { b.rest = R(6, 14); b.beat = 0; return; }
    } else if (b.x < m || b.x > vw - m || b.y < m || b.y > vh - m) { goal = Math.atan2(vh / 2 - b.y, vw / 2 - b.x); pull = 2.2; }
    const diff = Math.atan2(Math.sin(goal - b.a), Math.cos(goal - b.a)); b.a += diff * Math.min(1, pull * dt);
    b.glide = Math.sin(t * .8 + b.seed * 5) > .72 ? Math.min(1, b.glide + dt * 5) : Math.max(0, b.glide - dt * 5);
    b.beat += dt * b.rate * (1 - .75 * b.glide);
    b.fold = .56 + .44 * Math.cos(b.beat);
    b.x += Math.cos(b.a) * speed * dt; b.y += Math.sin(b.a) * speed * dt + Math.sin(b.beat) * 26 * dt * (1 - b.glide); // each beat lifts a little
  }
  function draw(b) {
    if (b.wait > 0) return;
    const h = b.size * 1.35, w = b.size * Math.max(.1, b.fold ?? .9);
    ctx.save(); if (b.out) ctx.clip(outside, "evenodd"); ctx.globalAlpha = b.show; ctx.translate(b.x, b.y); ctx.rotate(b.a + Math.PI / 2 + Math.sin(b.beat * .5) * .06);
    ctx.drawImage(b.img, 0, -h * .5, w, h); ctx.scale(-1, 1); ctx.drawImage(b.img, 0, -h * .5, w, h);
    ctx.fillStyle = ctx.strokeStyle = "#1a1014"; ctx.beginPath(); ctx.ellipse(0, h * .02, Math.max(1, b.size * .05), h * .27, 0, 0, TAU); ctx.fill();
    ctx.lineWidth = Math.max(.6, b.size * .022); ctx.beginPath(); ctx.moveTo(0, -h * .22); ctx.quadraticCurveTo(-h * .04, -h * .42, -h * .13, -h * .48); ctx.moveTo(0, -h * .22); ctx.quadraticCurveTo(h * .04, -h * .42, h * .13, -h * .48); ctx.stroke();
    ctx.restore();
  }
  let last = 0, t = 0, raf = 0, timer = 0;
  const next = () => { timer = setTimeout(() => { raf = requestAnimationFrame(frame); }, 26); }; // sleep between frames
  function frame(now) {
    next(); const d = now - last; last = now;
    const dt = Math.min(d, 60) / 1000; t += dt; ctx.clearRect(0, 0, vw, vh); for (const b of flock) { move(b, dt, t); draw(b); }
  }
  if (still) { const place = () => { ctx.clearRect(0, 0, vw, vh); flock.forEach((b, i) => { b.show = 1; b.fold = .9; b.x = ((i * .618) % 1) * vw; b.y = ((i * .381 + .1) % 1) * vh; draw(b); }); }; place(); addEventListener("resize", () => { size(); place(); }); return; }
  const run = () => { cancelAnimationFrame(raf); clearTimeout(timer); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  document.addEventListener("visibilitychange", run); run();
  addEventListener("resize", () => { const w = vw, h = vh; flock.forEach((b) => { if (b.to) { b.to = null; b.rest = 0; } }); size(); flock.forEach((b) => { b.x *= vw / w; b.y *= vh / h; }); });
})();
