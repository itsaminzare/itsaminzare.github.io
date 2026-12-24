// The roses behind the page: a small video that plays once on arrival and then rests on its last frame.
// They fade back once you scroll past the opening, so the text over them stays easy to read.
(() => {
  const v = document.getElementById("roses");
  if (!v) return;
  const size = matchMedia("(orientation: portrait)").matches ? "tall" : "wide";
  const still = () => { v.poster = `img/roses-${size}.webp`; v.removeAttribute("src"); v.load(); }; // a picture instead
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData) still();
  else { v.src = `img/roses-${size}.mp4`; v.play().catch((e) => { if (e.name === "NotAllowedError") still(); }); }
  const fade = new IntersectionObserver(([e]) => v.classList.toggle("back", !e.isIntersecting), { rootMargin: "0px 0px -45% 0px" });
  fade.observe(document.querySelector(".opening"));
})();

// The project videos are 4K: only play one while a good part of it is on screen
(() => {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.intersectionRatio >= .2) e.target.play().catch(() => {}); else e.target.pause(); }), { threshold: [0, .2, .3] });
  document.querySelectorAll(".plate video").forEach((v) => { v.autoplay = false; io.observe(v); });
})();
