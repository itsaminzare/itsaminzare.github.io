// One button opens the menu over the whole page. Choosing a word, pressing Escape or clicking the blur closes it.
(() => {
  const menu = document.getElementById("menu"), open = document.querySelector(".menu-open");
  if (!menu || !open) return;
  const close = () => { if (menu.open) menu.close(); };
  let resting = []; // nothing moves behind the blur while the menu is open, which keeps it light
  open.addEventListener("click", () => { resting = [...document.querySelectorAll("video")].filter((v) => !v.paused); resting.forEach((v) => v.pause()); document.documentElement.style.overflow = "hidden"; menu.showModal(); });
  menu.addEventListener("close", () => { document.documentElement.style.overflow = ""; resting.forEach((v) => v.play().catch(() => {})); });
  menu.addEventListener("click", close); // every click inside ends here: a word, Close, or the space around them
  const strip = () => document.documentElement.classList.toggle("moved", scrollY > 24); // the strip behind the button
  addEventListener("scroll", strip, { passive: true }); strip();
})();
