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
// row under the pointer; on a touch screen, or before the mouse has moved, the row that has reached the middle of the screen
(() => {
  const rows = [...document.querySelectorAll(".chron details")]; if (!rows.length) return;
  let on = null, at = null, tick = 0, away = 0, pin = null, last = null, top = 0, until = 0, hold = null;
  const under = (y) => rows.find((r) => { const b = r.parentElement.getBoundingClientRect(); return b.top <= y && b.bottom > y; }) || null; // the whole row, its line included
  const place = (el) => el.getBoundingClientRect().top + scrollY;
  // A row closing above would pull everything up under the reader, on to the next row and the next. What they have reached is kept still instead
  const still = () => {
    if (!pin) return;
    const by = place(pin) - top; if (Math.abs(by) >= .5) { top += by; scrollBy({ top: by, behavior: "instant" }); }
    if (performance.now() < until) requestAnimationFrame(still); else pin = null;
  };
  const turn = (d) => {
    if (d === on) return;
    last = on; const was = on, y = at ? at.y : innerHeight * .45; on = d;
    const next = d || (was && was.getBoundingClientRect().bottom <= y + 1 && (was.closest("li").nextElementSibling || was.closest(".chron").nextElementSibling));
    const run = pin; pin = next || null; if (pin) { top = place(pin); until = performance.now() + 700; if (!run) requestAnimationFrame(still); }
    rows.forEach((r) => { r.open = r === d; });
  };
  const look = () => {
    tick = 0; if (away || document.querySelector("dialog[open]")) return;
    const y = at ? at.y : innerHeight * .45, d = at && at.gone ? null : under(y);
    if (hold) { if (d === hold.d) return; hold = null; } // pressed shut: it stays shut until they have left it
    // The row just left is not opened again by a wobble at its edge while things are still moving
    if (d && d === last && d !== on && performance.now() < until) { const b = d.parentElement.getBoundingClientRect(); if (Math.min(y - b.top, b.bottom - y) < 24) return void setTimeout(wake, 200); }
    turn(d);
  };
  const wake = () => { tick ||= requestAnimationFrame(look); };
  addEventListener("scroll", wake, { passive: true }); addEventListener("resize", wake);
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { at = { y: e.clientY }; wake(); } }, { passive: true });
  document.documentElement.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { at = { y: e.clientY, gone: true }; wake(); } });
  addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") at = null; }, { passive: true });
  // Pressing still works, for a finger and for the keyboard. A row the mouse has just opened is not shut again by a click on it
  rows.forEach((d) => d.firstElementChild.addEventListener("click", (e) => {
    e.preventDefault();
    if (d !== on) { hold = at ? null : { d: under(innerHeight * .45) }; turn(d); }
    else if (!at || !e.detail) { hold = { d }; turn(null); }
  }));
  // A word in the menu leads past the lists: they stay shut until the page has arrived
  const there = () => { clearTimeout(away); away = 0; wake(); };
  document.addEventListener("click", (e) => { if (e.target.closest?.('a[href^="#"]')) { clearTimeout(away); away = setTimeout(there, 2500); pin = null; on = null; rows.forEach((r) => { r.open = false; }); } }, true);
  addEventListener("scrollend", () => { if (away) there(); });
  if (scrollY > 0) wake();
})();
