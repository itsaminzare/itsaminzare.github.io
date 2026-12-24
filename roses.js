// The oleanders and butterflies behind the page are two videos: one opens, then the other carries on from its last
// frame and repeats without a seam, so the stems, threads and wings never stop moving.
// They soften as you scroll, so the text over them stays easy to read.
(() => {
  const box = document.getElementById("roses");
  if (!box) return;
  const upright = matchMedia("(orientation: portrait)"); let size = upright.matches ? "tall" : "wide", moving = false;
  const still = () => { const i = new Image(); i.alt = ""; i.src = `img/garden-${size}.webp?v=16`; box.replaceChildren(i); };
  const video = (part) => { const v = document.createElement("video"); v.muted = v.playsInline = true; v.tabIndex = -1; v.preload = "auto"; v.src = `img/garden-${size}-${part}.mp4?v=16`; return v; };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData) still();
  else {
    const opening = video("open"); box.append(opening); moving = true;
    opening.play().catch((e) => { if (e.name === "NotAllowedError") { moving = false; still(); } });
    let on = null;
    opening.addEventListener("timeupdate", () => { if (!on && opening.currentTime > 4) { on = video("loop"); on.loop = true; box.prepend(on); } }); // waits underneath
    opening.addEventListener("ended", () => {
      const gone = () => opening.remove();
      on.play().then(() => (on.requestVideoFrameCallback ? on.requestVideoFrameCallback(gone) : gone())).catch(() => {});
    });
  }
  // Turning a phone swaps in the garden drawn for that shape, already open
  upright.addEventListener("change", () => {
    size = upright.matches ? "tall" : "wide"; if (!moving) return still();
    const v = video("loop"); v.loop = true; box.replaceChildren(v); v.play().catch(() => {});
  });
  // The garden fades little by little as you scroll, and is at its faintest by the time the first caption is up.
  const FAINT = .17, caption = document.querySelector(".plates .cap"); let end = 1, due = 0;
  const fade = () => { due = 0; const x = Math.min(1, Math.max(0, scrollY / end)); box.style.opacity = (1 - (1 - FAINT) * x * x * (3 - 2 * x)).toFixed(3); };
  const measure = () => { end = Math.max(200, caption.getBoundingClientRect().top + scrollY - innerHeight * .9); fade(); };
  addEventListener("scroll", () => { due ||= requestAnimationFrame(fade); }, { passive: true });
  // Measured again when the width changes, but not when a phone only hides its address bar
  let width = innerWidth; addEventListener("resize", () => { if (innerWidth !== width) { width = innerWidth; measure(); } });
  addEventListener("load", measure); document.fonts.ready.then(measure); measure();
})();

// Smooth scrolling comes first: a project video starts only once the page has come to rest, one plays at a time,
// and the garden, faint by then, holds still while it does
(() => {
  const plates = [...document.querySelectorAll(".plate video")], box = document.getElementById("roses"), menu = document.getElementById("menu");
  if (!plates.length) return;
  const seen = new Map(), faint = () => !box || box.style.opacity < .6; let rest = 0; // near the top the garden always comes first
  const settle = () => {
    if (menu?.open) return;
    const best = plates.reduce((a, v) => ((seen.get(v) || 0) > (seen.get(a) || 0) ? v : a)), on = faint() && (seen.get(best) || 0) >= .2 ? best : null;
    plates.forEach((v) => { if (v !== on) v.pause(); });
    const garden = box?.lastElementChild; // the opening while it lasts, then the loop
    if (on) { box?.querySelectorAll("video").forEach((v) => v.pause()); on.play().catch(() => {}); }
    else if (garden?.paused && !garden.ended) garden.play().catch(() => {});
  };
  const wait = () => { clearTimeout(rest); rest = setTimeout(settle, 160); };
  const io = new IntersectionObserver((es) => { es.forEach((e) => { seen.set(e.target, e.intersectionRatio); if (!e.isIntersecting) e.target.pause(); }); wait(); }, { threshold: [0, .2, .4, .6, .8, 1] });
  plates.forEach((v) => { v.autoplay = false; v.pause(); io.observe(v); });
  addEventListener("scroll", () => {
    wait();
    if (box && faint()) box.querySelectorAll("video").forEach((v) => { if (!v.paused) v.pause(); }); // already faint: rest while the page moves
  }, { passive: true });
  menu?.addEventListener("close", wait);
})();
