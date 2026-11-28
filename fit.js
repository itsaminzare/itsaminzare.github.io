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
