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

// Nothing in the lists has to be pressed: the one row the reader is on is open, and it closes when they leave it. With a mouse that is the
// row under the pointer; on a touch screen, or before the mouse has moved, the row a little below the middle of the screen.
// The page is never scrolled for them. In each list every text gets the same height and the list keeps room for one, so as one row closes
// and the next opens the two cancel out: the reader is still on the row they reached, and nothing outside the list moves
(() => {
  const rows = [...document.querySelectorAll(".chron details")]; if (!rows.length) return;
  const lists = [...new Set(rows.map((r) => r.closest("ol")))];
  let on = null, at = null, tick = 0, hold = null, wide = 0;
  const fit = () => {
    if (innerWidth === wide) return; wide = innerWidth;
    for (const ol of lists) {
      const mine = rows.filter((r) => ol.contains(r)); ol.classList.add("sizing"); ol.style.minHeight = ""; ol.style.removeProperty("--h");
      mine.forEach((r) => { r.open = false; }); const shut = ol.getBoundingClientRect().height;
      mine.forEach((r) => { r.open = true; }); const h = Math.ceil(Math.max(...mine.map((r) => r.querySelector(".more").getBoundingClientRect().height)));
      ol.style.setProperty("--h", h + "px"); mine.forEach((r) => { r.open = r === mine[0]; }); const one = ol.getBoundingClientRect().height;
      ol.style.minHeight = Math.max(shut, one) + "px"; mine.forEach((r) => { r.open = r === on; }); ol.getBoundingClientRect(); ol.classList.remove("sizing");
    }
  };
  const turn = (d) => { if (d !== on) { on = d; rows.forEach((r) => { r.open = r === d; }); } };
  const look = () => {
    tick = 0; if (document.querySelector("dialog[open]")) return;
    if (hold !== null) { if (Math.abs(scrollY - hold) < 60) return; hold = null; } // what they pressed stays as it is until they move on
    const y = at ? at.y : innerHeight * .58;
    const has = (el) => { const b = el.getBoundingClientRect(); return b.top <= y && b.bottom > y; };
    const ol = !(at && at.gone) && lists.find(has); // the room under a list belongs to its last row
    turn(ol ? rows.find((r) => ol.contains(r) && has(r.parentElement)) || ol.lastElementChild.querySelector("details") : null);
  };
  const wake = () => { tick ||= requestAnimationFrame(look); };
  addEventListener("scroll", wake, { passive: true }); addEventListener("resize", () => { fit(); wake(); });
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { at = { y: e.clientY }; hold = null; wake(); } }, { passive: true });
  document.documentElement.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { at = { y: e.clientY, gone: true }; wake(); } });
  addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") at = null; }, { passive: true });
  // Pressing still works, for a finger and for the keyboard. A row the mouse has just opened is not shut again by a click on it
  rows.forEach((d) => d.firstElementChild.addEventListener("click", (e) => {
    e.preventDefault(); if (d === on && at && e.detail) return;
    hold = scrollY; turn(d === on ? null : d);
  }));
  fit(); document.fonts?.ready.then(() => { wide = 0; fit(); });
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  if (scrollY > 0) wake();
})();
