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
// how far it has gone follows the scroll. The name moves down and the page then moves up, so the one runs into the other:
// over the last part (TURN) the name slows down while the whole screen gathers speed, and lets go exactly as fast as the page scrolls.
// On a phone the name is three lines, and each of them leaves its own stack
(() => {
  const name = document.getElementById("name"), stage = document.querySelector(".stage"), pin = document.querySelector(".pin"), phone = matchMedia("(max-width: 760px)");
  if (!name || !pin || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const rest = [...pin.querySelectorAll(".mast > :not(.name), .intro > *")], lowest = rest[rest.length - 1], [first, last] = [...(name.querySelector("a") || name).children], middle = first.querySelector("span");
  const whole = name.innerHTML.replace(/<\/?a\b[^>]*>/g, "");
  const TURN = .34, grown = (t) => (t < 1 - TURN ? t : t - (t - 1 + TURN) ** 2 / (2 * TURN)) / (1 - TURN / 2), lifted = (t) => Math.max(0, t - 1 + TURN) ** 2 / (2 * TURN);
  let parts = [], copies = [], hold = 1, at = 0, tick = 0;
  const put = (el, y) => { el.style.transform = at ? `translate3d(0,${y.toFixed(2)}px,0)` : ""; };
  const draw = () => { const g = grown(at); [...parts, ...copies].forEach(([el, y]) => put(el, y * g)); put(pin, -hold * lifted(at)); };
  const goal = () => Math.min(1, Math.max(0, scrollY / hold));
  const step = () => { // glides after the scroll, so a mouse wheel's jumps come out smooth
    const to = goal(); at += (to - at) * .35; if (Math.abs(to - at) < .0002) at = to;
    draw(); tick = at === to ? 0 : requestAnimationFrame(step);
  };
  const build = () => {
    copies.forEach(([el]) => el.remove()); copies = []; [pin, name, first, middle, last, ...rest].forEach((el) => { el.style.transform = ""; });
    const em = parseFloat(getComputedStyle(name).fontSize), top = name.getBoundingClientRect().top;
    const lines = phone.matches ? [["Mohammad", first], ["amin", middle], ["Zare", last]].map(([words, el]) => [words, el.getBoundingClientRect().top - top]) : [[whole, 0]];
    const room = (pin.offsetHeight - (lowest.getBoundingClientRect().bottom - pin.getBoundingClientRect().top) - 20) / lines.length;
    const n = Math.max(2, Math.min(14, Math.floor(room / em / .35))), slices = Array.from({ length: n }, (_, i) => em * (.5 - .3 * i / (n - 1))), stack = slices.reduce((a, b) => a + b, 0);
    lines.forEach(([words, y0], k) => { let up = 0;
      slices.forEach((tall) => { // tall slices next to the line, thin ones at the top
        const el = document.createElement("i"); up += tall; el.className = "again"; el.ariaHidden = "true"; el.innerHTML = words;
        el.style.top = y0 + "px"; el.style.height = tall - em * .02 + "px"; name.append(el);
        copies.push([el, phone.matches ? stack * (k + 1) - up : -up]);
      });
    });
    const far = stack * lines.length;
    parts = [...(phone.matches ? [[first, stack], [middle, stack], [last, far]] : [[name, far]]), ...rest.map((el) => [el, far])]; // the middle line sits inside the first, so it moves with it too
    hold = Math.max(1, stage.offsetHeight - pin.offsetHeight); stage.style.marginBottom = -hold * lifted(1) + "px"; at = goal(); draw(); // what follows comes up with it, leaving no gap
  };
  document.fonts.ready.then(build);
  let width = innerWidth, high = innerHeight;
  addEventListener("resize", () => { if (innerWidth !== width || Math.abs(innerHeight - high) > 120) { width = innerWidth; high = innerHeight; build(); } });
  addEventListener("scroll", () => { tick ||= requestAnimationFrame(step); }, { passive: true });
})();
