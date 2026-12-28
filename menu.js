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
  // A white strip lies behind the button once the page has moved. A black one with the same word in white lies over it and slides in
  // from the left as you read; it is full at the end. Nothing is blended with the page, which phones cannot keep up with
  const add = (cls, where) => { const el = document.createElement("i"); el.className = cls; el.ariaHidden = "true"; open[where](el); return el; };
  add("ink", "before"); const full = document.createElement("b"), word = document.createElement("span"); word.textContent = "Menu"; full.append(word); add("ink full", "after").append(full);
  let drawn = -1, quiet = 0, tick = 0;
  const strip = () => {
    const page = document.documentElement, far = page.scrollHeight - innerHeight - 60, read = far > 0 ? Math.min(1, Math.max(0, scrollY / far)) : 0;
    if (read === drawn) return false;
    drawn = read; page.classList.toggle("moved", scrollY > 24);
    const out = (100 - read * 100).toFixed(2); full.style.transform = `translate3d(-${out}%,0,0)`; word.style.transform = `translate3d(${out}%,0,0)`;
    return true;
  };
  // Followed frame by frame until the page has come to rest, not only when the browser reports a scroll
  const follow = () => { quiet = strip() ? 0 : quiet + 1; tick = quiet < 30 ? requestAnimationFrame(follow) : 0; };
  const wake = () => { quiet = 0; tick ||= requestAnimationFrame(follow); };
  for (const e of ["scroll", "touchmove", "resize", "pageshow"]) addEventListener(e, wake, { passive: true });
  new ResizeObserver(wake).observe(document.body); strip();
})();

// An upright phone has its own tall project videos, and stills to match; turning the phone picks again
(() => {
  const phone = matchMedia("(max-width: 760px)"), all = [...document.querySelectorAll("video[data-phone]")].map((v) => [v, v.poster]);
  const pick = () => all.forEach(([v, wide]) => { v.poster = phone.matches ? v.dataset.phone : wide; });
  phone.addEventListener("change", () => { pick(); all.forEach(([v]) => { const on = !v.paused; v.load(); if (on) v.play().catch(() => {}); }); });
  if (phone.matches) pick();
})();

// Nothing in the lists has to be pressed: a row opens by itself once the reader has scrolled down to it. It stays open, so the page never
// shrinks under them, and a row someone presses is theirs to open or close
(() => {
  const rows = new Set(document.querySelectorAll(".chron details")); let tick = 0;
  if (!rows.size) return;
  const open = (d, now) => { d.classList.toggle("now", !!now); d.open = true; rows.delete(d); };
  const look = (now) => { tick = 0; const line = innerHeight * .78; for (const d of rows) { if (d.getBoundingClientRect().top > line) break; open(d, now); } };
  rows.forEach((d) => d.firstElementChild.addEventListener("click", () => { d.classList.remove("now"); rows.delete(d); }));
  const wake = () => { tick ||= requestAnimationFrame(() => look()); };
  addEventListener("scroll", wake, { passive: true }); addEventListener("resize", wake);
  // A word in the menu can lead past the lists: those on the way are opened first, or its place would move while the page is on its way there
  const ahead = (hash) => { const to = hash.length > 1 && document.getElementById(hash.slice(1)); if (to) for (const d of rows) if (d.compareDocumentPosition(to) & Node.DOCUMENT_POSITION_FOLLOWING) open(d, true); return to; };
  document.addEventListener("click", (e) => { const a = e.target.closest?.('a[href^="#"]'); if (a) ahead(a.hash); }, true);
  const to = ahead(location.hash); if (to) to.scrollIntoView({ behavior: "instant" });
  if (scrollY > 0) look(true);
})();
