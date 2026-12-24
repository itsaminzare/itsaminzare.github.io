// One button opens the menu over the whole page. Choosing a word, pressing Escape or clicking the blur closes it.
(() => {
  const menu = document.getElementById("menu"), open = document.querySelector(".menu-open");
  if (!menu || !open) return;
  const close = () => { if (menu.open) menu.close(); };
  let resting = []; // nothing moves behind the blur while the menu is open, which keeps it light
  open.addEventListener("click", () => { resting = [...document.querySelectorAll("video")].filter((v) => !v.paused); resting.forEach((v) => v.pause()); menu.showModal(); });
  menu.addEventListener("close", () => { resting.forEach((v) => v.play().catch(() => {})); });
  menu.addEventListener("click", close); // every click inside ends here: a word, Close, or the space around them
  // The page stays put behind the menu. Its scrollbar is left alone: hiding it would widen the page and make everything jump
  for (const e of ["wheel", "touchmove"]) menu.addEventListener(e, (ev) => { if (!ev.ctrlKey && !(ev.touches?.length > 1)) ev.preventDefault(); }, { passive: false });
  menu.addEventListener("keydown", (ev) => { if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(ev.key) || (ev.key === " " && ev.target.tagName !== "BUTTON")) ev.preventDefault(); });
  const strip = () => document.documentElement.classList.toggle("moved", scrollY > 24); // the strip behind the button
  addEventListener("scroll", strip, { passive: true }); strip();
})();
