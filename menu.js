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

// The lists are an index: one large line to a row. Pointing at a row that is too long for the screen takes it quickly to its end, where it waits;
// a row that fits goes round like a ticker. Both slide home afterwards. On a touch screen the row just opened does the same. Pressing a row opens its words
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const top of document.querySelectorAll(".chron summary")) {
    const run = top.querySelector(".run"), d = top.parentElement; let move = 0, on = false;
    const bare = () => run.querySelectorAll(".again-row").forEach((el) => el.remove());
    const at = () => new DOMMatrix(getComputedStyle(run).transform).m41;
    const go = () => {
      if (on) return;
      const x = move ? at() : 0; if (move) move.cancel(); bare(); on = true; top.classList.remove("back"); top.classList.add("going");
      const over = run.getBoundingClientRect().right + parseFloat(getComputedStyle(top.querySelector(".line")).paddingLeft) - document.documentElement.clientWidth;
      if (over > 0) { // too long for the screen: straight to its end, where it waits
        move = run.animate([{ transform: `translateX(${x}px)` }, { transform: `translateX(${-over}px)` }], { duration: Math.min(1300, 450 + over * 1.1), easing: "cubic-bezier(.45,0,.2,1)", fill: "forwards" });
        return;
      }
      const gap = parseFloat(getComputedStyle(run).fontSize) * .9, one = run.scrollWidth + gap, words = run.innerHTML;
      for (let n = Math.ceil(innerWidth / one); n > 0; n--) { const el = document.createElement("span"); el.className = "again-row"; el.ariaHidden = "true"; el.style.marginLeft = gap + "px"; el.innerHTML = words; run.append(el); }
      move = run.animate([{ transform: "none" }, { transform: `translateX(${-one}px)` }], { duration: one / (90 + innerWidth * .07) * 1000, iterations: Infinity });
      move.currentTime = Math.max(0, -x / one) * move.effect.getTiming().duration; move.one = one;
    };
    const stop = () => {
      if (!on) return;
      on = false; const x = at(), near = move.one && x < -move.one / 2 ? -move.one : 0; // home is whichever start of the line is closer
      move.cancel(); top.classList.remove("going"); top.classList.toggle("back", !near);
      const back = move = run.animate([{ transform: `translateX(${x}px)` }, { transform: `translateX(${near}px)` }], { duration: 600, easing: "cubic-bezier(.2,.7,.1,1)" });
      back.onfinish = () => { if (move === back) { move = 0; bare(); } };
    };
    top.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") go(); });
    top.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") stop(); });
    let touch = false; top.addEventListener("pointerdown", (e) => { touch = e.pointerType !== "mouse"; });
    d.addEventListener("toggle", () => { if (d.open && touch) go(); else if (!d.open && touch) { stop(); touch = false; } });
  }
})();
