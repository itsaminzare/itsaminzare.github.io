// The roses and butterflies behind the page are two videos: one opens, then the other carries on from its last
// frame and repeats without a seam, so the stems, threads and wings never stop moving.
// They soften once you scroll past the opening, so the text over them stays easy to read.
(() => {
  const box = document.getElementById("roses");
  if (!box) return;
  const size = matchMedia("(orientation: portrait)").matches ? "tall" : "wide";
  const still = () => { const i = new Image(); i.alt = ""; i.src = `img/garden-${size}.webp?v=11`; box.replaceChildren(i); };
  const video = (part) => { const v = document.createElement("video"); v.muted = v.playsInline = true; v.tabIndex = -1; v.preload = "auto"; v.src = `img/garden-${size}-${part}.mp4?v=11`; return v; };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData) still();
  else {
    const opening = video("open"); box.append(opening);
    opening.play().catch((e) => { if (e.name === "NotAllowedError") still(); });
    let on = null;
    opening.addEventListener("timeupdate", () => { if (!on && opening.currentTime > 4) { on = video("loop"); on.loop = true; box.prepend(on); } }); // waits underneath
    opening.addEventListener("ended", () => {
      const gone = () => opening.remove();
      on.play().then(() => (on.requestVideoFrameCallback ? on.requestVideoFrameCallback(gone) : gone())).catch(() => {});
    });
  }
  // faded from the moment the first caption comes into view, and all the way down from there
  const fade = new IntersectionObserver(([e]) => box.classList.toggle("back", e.isIntersecting), { rootMargin: "1000000px 0px 60px 0px" });
  fade.observe(document.querySelector(".plates .cap"));
})();

// The project videos are 4K: only play one while a good part of it is on screen
(() => {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.intersectionRatio >= .2) e.target.play().catch(() => {}); else e.target.pause(); }), { threshold: [0, .2, .3] });
  document.querySelectorAll(".plate video").forEach((v) => { v.autoplay = false; io.observe(v); });
})();
