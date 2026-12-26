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

// Scrolling down leaves cut-off copies of the name above it, each showing less; scrolling back up folds them in again
(() => {
  const name = document.getElementById("name"), page = document.documentElement;
  if (!name || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const words = name.innerHTML.replace(/<\/?a\b[^>]*>/g, "");
  for (let i = 0; i < 8; i++) { const copy = document.createElement("i"); copy.className = "again"; copy.ariaHidden = "true"; copy.innerHTML = words; name.append(copy); }
  const size = () => page.style.setProperty("--name", parseFloat(getComputedStyle(name).fontSize) + "px");
  document.fonts.ready.then(size); addEventListener("resize", size);
  let last = scrollY;
  const turn = () => {
    const y = scrollY;
    if (y > last && y > 4) page.classList.add("echo"); else if (y < last && y < 60) page.classList.remove("echo");
    last = y;
  };
  if (last > 4) page.classList.add("echo");
  addEventListener("scroll", turn, { passive: true });
})();
