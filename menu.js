// One button opens the menu over the whole page. Choosing a word, pressing Escape or clicking the blur closes it.
(() => {
  const menu = document.getElementById("menu"), open = document.querySelector(".menu-open");
  if (!menu || !open) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)"); let leaving = 0;
  // Closing plays the opening backwards at the same pace. The page behind never stops: flowers, butterflies and videos carry on under the blur
  const close = () => {
    if (!menu.open || leaving) return;
    if (still.matches) return menu.close();
    menu.classList.add("closing"); leaving = setTimeout(() => menu.close(), 640);
  };
  open.addEventListener("click", () => menu.showModal());
  menu.addEventListener("close", () => { clearTimeout(leaving); leaving = 0; menu.classList.remove("closing"); });
  menu.addEventListener("cancel", (ev) => { ev.preventDefault(); close(); }); // Escape
  menu.addEventListener("click", close); // every click inside ends here: a word, Close, or the space around them
  // The page stays put behind the menu. Its scrollbar is left alone: hiding it would widen the page and make everything jump
  for (const e of ["wheel", "touchmove"]) menu.addEventListener(e, (ev) => { if (!ev.ctrlKey && !(ev.touches?.length > 1)) ev.preventDefault(); }, { passive: false });
  menu.addEventListener("keydown", (ev) => { if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(ev.key) || (ev.key === " " && ev.target.tagName !== "BUTTON")) ev.preventDefault(); });
  // The strip behind the button shows once the page has moved, and fills with ink as far as you have read
  const ink = document.createElement("i"); ink.className = "ink"; ink.ariaHidden = "true"; open.before(ink);
  const strip = () => {
    const page = document.documentElement, far = page.scrollHeight - innerHeight, read = far > 0 ? Math.min(1, Math.max(0, scrollY / (far - 2))) : 0;
    page.classList.toggle("moved", scrollY > 24); ink.style.setProperty("--read", read.toFixed(4));
  };
  addEventListener("scroll", strip, { passive: true }); addEventListener("resize", strip); strip();
})();

// An upright phone has its own tall project videos, and stills to match; turning the phone picks again
(() => {
  const phone = matchMedia("(max-width: 760px)"), all = [...document.querySelectorAll("video[data-phone]")].map((v) => [v, v.poster]);
  const pick = () => all.forEach(([v, wide]) => { v.poster = phone.matches ? v.dataset.phone : wide; });
  phone.addEventListener("change", () => { pick(); all.forEach(([v]) => { const on = !v.paused; v.load(); if (on) v.play().catch(() => {}); }); });
  if (phone.matches) pick();
})();

// The boxes on the front page play while they are on the screen and rest when they are not
(() => {
  const boxes = document.querySelectorAll(".wall video");
  if (!boxes.length) return;
  const seen = new IntersectionObserver((list) => list.forEach(({ target: v, isIntersecting: on }) => on ? v.play().catch(() => {}) : v.pause()), { rootMargin: "200px" });
  boxes.forEach((v) => seen.observe(v));
})();
