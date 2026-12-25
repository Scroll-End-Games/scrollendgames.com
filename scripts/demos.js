// Runs every demo on the page: only while it is in view, never while the page is hidden, and not at all when the visitor's
// device asks for less motion, until they press the button. Without this file the pictures in the page stay.
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)"); let on = !calm.matches; const demos = [];
  for (const box of document.querySelectorAll("[data-demo]")) {
    const make = (window.SE_DEMOS || {})[box.dataset.demo]; if (!make) continue;
    const canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true");
    const entry = { box, seen: false, demo: null };
    entry.demo = make(canvas, box.dataset, () => { entry.demo?.draw(); box.classList.add("live"); });
    if (box.dataset.demo === "slatefall") box.classList.add("live");
    box.append(canvas); demos.push(entry);
    new ResizeObserver(() => { const r = Math.min(2, devicePixelRatio || 1), w = Math.round(box.clientWidth * r), h = Math.round(box.clientHeight * r); if (!w || !h || (canvas.width === w && canvas.height === h)) return; entry.demo.size(w, h, r); entry.demo.draw(); }).observe(box);
    new IntersectionObserver(([e]) => { entry.seen = e.isIntersecting; }, { rootMargin: "40px" }).observe(box);
  }
  let last = 0;
  const frame = (t) => { const dt = Math.min(50, t - last); last = t; if (on) for (const d of demos) if (d.seen) { d.demo.step(dt); d.demo.draw(); } requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  const buttons = document.querySelectorAll("[data-motion]");
  const say = () => { for (const b of buttons) { b.hidden = !demos.length; b.textContent = on ? "Pause the games" : "Let them play"; } document.documentElement.classList.toggle("still", !on); };
  for (const b of buttons) b.addEventListener("click", () => { on = !on; say(); });
  calm.addEventListener("change", () => { on = !calm.matches; say(); }); say();
  for (const b of document.querySelectorAll("[data-turn-side]")) { b.hidden = false; b.addEventListener("click", () => { const e = demos.find((d) => d.box.id === b.dataset.turnSide); if (!e) return; e.dark = !(e.dark ?? true); e.demo.side(e.dark ? "dark" : "light"); b.textContent = e.dark ? "See the light side" : "See the dark side"; }); }
})();
