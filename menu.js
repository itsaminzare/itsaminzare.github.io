// One button opens the menu over the whole page. Choosing a word, pressing Escape or clicking the blur closes it.
(() => {
  const menu = document.getElementById("menu"), open = document.querySelector(".menu-open");
  if (!menu || !open) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)"); let leaving = 0;
  // Closing plays the opening backwards at the same pace; videos and flowers wait until it is done, so nothing competes with it
  const close = () => {
    if (!menu.open || leaving) return;
    if (still.matches) return menu.close();
    menu.classList.add("closing"); leaving = setTimeout(() => menu.close(), 420);
  };
  let resting = []; // nothing moves behind the blur while the menu is open, which keeps it light
  const wake = () => { resting.forEach((v) => v.play().catch(() => {})); resting = []; };
  open.addEventListener("click", () => { resting = [...document.querySelectorAll("video")].filter((v) => !v.paused); resting.forEach((v) => v.pause()); menu.showModal(); });
  menu.addEventListener("close", () => { clearTimeout(leaving); leaving = 0; menu.classList.remove("closing"); wake(); });
  menu.addEventListener("cancel", (ev) => { ev.preventDefault(); close(); }); // Escape
  menu.addEventListener("click", close); // every click inside ends here: a word, Close, or the space around them
  // The page stays put behind the menu. Its scrollbar is left alone: hiding it would widen the page and make everything jump
  for (const e of ["wheel", "touchmove"]) menu.addEventListener(e, (ev) => { if (!ev.ctrlKey && !(ev.touches?.length > 1)) ev.preventDefault(); }, { passive: false });
  menu.addEventListener("keydown", (ev) => { if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(ev.key) || (ev.key === " " && ev.target.tagName !== "BUTTON")) ev.preventDefault(); });
  const strip = () => document.documentElement.classList.toggle("moved", scrollY > 24); // the strip behind the button
  addEventListener("scroll", strip, { passive: true }); strip();
})();

// An upright phone has its own tall project videos, and stills to match; turning the phone picks again
(() => {
  const phone = matchMedia("(max-width: 760px)"), all = [...document.querySelectorAll("video[data-phone]")].map((v) => [v, v.poster]);
  const pick = () => all.forEach(([v, wide]) => { v.poster = phone.matches ? v.dataset.phone : wide; });
  phone.addEventListener("change", () => { pick(); all.forEach(([v]) => { const on = !v.paused; v.load(); if (on) v.play().catch(() => {}); }); });
  if (phone.matches) pick();
})();
