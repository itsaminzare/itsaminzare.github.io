// The artwork behind a page: oleanders and butterflies on the front page, one green flower for Gower Street (both garden.js),
// northern lights for EthnoCode (aurora.js); "data-art" on the box says which. They open by themselves when the page loads.
// After that, how far they are open follows the scroll: wide open at the top, shut at the very end, a little either way for
// every small scroll in between. Their movement never depends on it, so they are alive at every stage.
(() => {
  const box = document.getElementById("roses");
  if (!box) return;
  const art = box.dataset.art || "garden", FAINT = { garden: .17, flower: .22, aurora: .34 }[art], WIDE = 17, FULL = 9.5; // seconds of opening: to the last thread, and to the last petal
  const upright = matchMedia("(orientation: portrait)"), menu = document.getElementById("menu"), caption = document.querySelector(".plates .cap, .hero figcaption");
  const still = () => { const i = new Image(); i.alt = ""; i.src = `img/${art}-${upright.matches ? "tall" : "wide"}.webp?v=16`; box.replaceChildren(i); };

  // How far down the page we are, 0 to 1, and how faint the garden is there, so the words over it stay easy to read
  let fadeEnd = 1, bottom = 1, down = 0;
  const place = () => {
    down = Math.min(1, Math.max(0, scrollY / bottom));
    const x = Math.min(1, Math.max(0, scrollY / fadeEnd)); box.style.opacity = (1 - (1 - FAINT) * x * x * (3 - 2 * x)).toFixed(3);
  };
  const measure = () => { bottom = Math.max(1, document.documentElement.scrollHeight - innerHeight - 4); fadeEnd = Math.max(200, caption.getBoundingClientRect().top + scrollY - innerHeight * .9); place(); };
  // Measured again when the page changes size, but not when a phone only hides its address bar
  let width = innerWidth; addEventListener("resize", () => { if (innerWidth !== width) { width = innerWidth; measure(); } });
  new ResizeObserver(measure).observe(document.body); addEventListener("load", measure); measure();
  let due = 0; addEventListener("scroll", () => { due ||= requestAnimationFrame(() => { due = 0; place(); }); }, { passive: true });

  if (matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData) { still(); upright.addEventListener("change", still); return; }

  let garden = null, tick = 0, last = 0, age = 0, growth = 0, clock = 0, seen = 0, beat = 0, pace = 16;
  const plant = () => {
    cancelAnimationFrame(tick); garden?.end(); garden = null;
    const canvas = document.createElement("canvas"), mine = garden = (art === "aurora" ? window.makeAurora?.(canvas, upright.matches) : window.makeGarden?.(canvas, upright.matches, art === "flower")) || null;
    if (!mine) return still(); seen = beat = 0; pace = 16;
    canvas.addEventListener("webglcontextlost", () => { if (garden === mine) { cancelAnimationFrame(tick); garden = null; still(); } });
    mine.paint(growth, clock); box.replaceChildren(canvas); last = 0; tick = requestAnimationFrame(frame);
  };
  const frame = (now) => {
    tick = requestAnimationFrame(frame);
    // A device that cannot keep up gets the still picture instead of a slow page
    if (beat && !menu?.open) pace += (Math.min(100, now - beat) - pace) * .05; beat = now;
    if (++seen > 40 && pace > 40) { cancelAnimationFrame(tick); const g = garden; garden = null; still(); return g.end(); }
    if (now - last < 31) return; // 30 a second is plenty, and leaves the scrolling itself room
    const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now; age = Math.min(WIDE, age + dt); clock += dt;
    const open = Math.min(age, FULL * (1 - down) + (WIDE - FULL) * Math.max(0, 1 - down * 10) ** 2), was = growth;
    growth += (open - growth) * (1 - Math.exp(-dt / .11)); if (Math.abs(open - growth) < .004) growth = open;
    if (growth < .03 && was < .03 && open < .03) return; // shut: nothing to draw
    garden.paint(growth, clock, dt);
  };
  upright.addEventListener("change", () => { age = WIDE; plant(); }); // turning a phone swaps in the garden arranged for that shape
  requestAnimationFrame(() => setTimeout(plant)); // after the page itself has appeared
})();

// A project video plays the whole time any of it is on screen, moving or not, and rests once it has gone
(() => {
  const plates = [...document.querySelectorAll(".plate video")], menu = document.getElementById("menu"), seen = new Set();
  const play = () => { seen.forEach((v) => { if (v.paused) v.play().catch(() => {}); }); };
  const io = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) seen.add(e.target); else { seen.delete(e.target); e.target.pause(); } }); play(); });
  plates.forEach((v) => { v.autoplay = false; io.observe(v); });
})();
