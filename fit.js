// Sets the masthead name as wide as the page
(() => {
  const name = document.getElementById("name");
  if (!name) return;
  const fit = () => {
    name.style.fontSize = "100px";
    const box = name.parentElement, cs = getComputedStyle(box);
    const w = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    name.style.fontSize = (100 * w / name.getBoundingClientRect().width) * 0.995 + "px";
  };
  document.fonts.ready.then(fit);
  addEventListener("resize", fit);
})();

// Scrolling down holds the first screen still while the name slides down it, leaving a stack of cut-off copies behind;
// how far it has gone follows the scroll, and the page moves on at the very moment the stack is complete
(() => {
  const name = document.getElementById("name"), stage = document.querySelector(".stage"), pin = document.querySelector(".pin");
  if (!name || !pin || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const words = name.innerHTML.replace(/<\/?a\b[^>]*>/g, ""), movers = [...pin.querySelectorAll(".mast > *, .intro > *")], lowest = movers[movers.length - 1];
  let copies = [], far = 0, hold = 1, at = 0, tick = 0;
  const draw = () => {
    movers.forEach((m) => { m.style.transform = at ? `translateY(${(far * at).toFixed(1)}px)` : ""; });
    copies.forEach((c) => { c.el.style.transform = `translateY(${(-c.up * at).toFixed(1)}px)`; });
  };
  const goal = () => Math.min(1, Math.max(0, scrollY / hold));
  const step = () => { // glides after the scroll, so a mouse wheel's jumps come out smooth
    const to = goal(); at += (to - at) * .35; if (Math.abs(to - at) < .001) at = to;
    draw(); tick = at === to ? 0 : requestAnimationFrame(step);
  };
  const build = () => {
    copies.forEach((c) => c.el.remove()); copies = []; far = 0;
    const em = parseFloat(getComputedStyle(name).fontSize);
    movers.forEach((m) => { m.style.transform = ""; });
    const room = pin.offsetHeight - (lowest.getBoundingClientRect().bottom - pin.getBoundingClientRect().top) - 20;
    const n = Math.max(2, Math.min(14, Math.floor(room / em / .35)));
    for (let i = 0; i < n; i++) { // tall slices next to the name, thin ones at the top
      const tall = em * (.5 - .3 * i / (n - 1)), el = document.createElement("i"); far += tall;
      el.className = "again"; el.ariaHidden = "true"; el.innerHTML = words; el.style.height = tall - em * .02 + "px"; name.append(el); copies.push({ el, up: far });
    }
    hold = Math.max(1, stage.offsetHeight - pin.offsetHeight); at = goal(); draw();
  };
  document.fonts.ready.then(build);
  let width = innerWidth, high = innerHeight;
  addEventListener("resize", () => { if (innerWidth !== width || Math.abs(innerHeight - high) > 120) { width = innerWidth; high = innerHeight; build(); } });
  addEventListener("scroll", () => { tick ||= requestAnimationFrame(step); }, { passive: true });
})();
