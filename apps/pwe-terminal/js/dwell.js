// 🖱 Rest-to-click (Eugenius: the apps built for him work without clicking).
// Resting the mouse still for about 1.5 s on a control marked data-dwell
// clicks it, and a small circle shows where. Plain text and labels carry no
// data-dwell, so resting there does nothing. A control that was just clicked
// this way waits until the mouse leaves it before it can click again.
// Marked controls also still work with an ordinary click.

let started = false;

export function initDwell(root = document, { ms = 1500, still = 6 } = {}) {
  if (started) return;
  started = true;
  let timer = null;
  let el = null;
  let done = null; // clicked by resting; not again until the mouse leaves it
  let x0 = 0;
  let y0 = 0;
  let ring = null;
  const clear = () => {
    clearTimeout(timer);
    timer = null;
    ring?.remove();
    ring = null;
  };
  const arm = (t, x, y) => {
    clear();
    el = t;
    x0 = x;
    y0 = y;
    ring = document.createElement("div");
    ring.className = "dwell-ring";
    ring.setAttribute("aria-hidden", "true");
    ring.style.left = `${x}px`;
    ring.style.top = `${y}px`;
    ring.style.setProperty("--dwell-ms", `${ms}ms`);
    document.body.appendChild(ring);
    timer = setTimeout(() => {
      const target = el;
      const at = ring;
      timer = null;
      ring = null;
      el = null;
      if (!target?.isConnected || target.disabled || target.hidden) {
        at?.remove();
        return;
      }
      done = target;
      // The small circle stays a moment where it clicked.
      at?.classList.add("hit");
      setTimeout(() => at?.remove(), 350);
      target.click();
    }, ms);
  };
  root.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      const t = e.target?.closest?.("[data-dwell]") || null;
      if (done && t !== done) done = null;
      if (!t || t === done) {
        if (el) {
          clear();
          el = null;
        }
        return;
      }
      if (t !== el) return arm(t, e.clientX, e.clientY);
      if (Math.hypot(e.clientX - x0, e.clientY - y0) > still)
        arm(t, e.clientX, e.clientY);
    },
    { passive: true },
  );
  // A real click or key press cancels the waiting one, so nothing clicks twice.
  for (const ev of ["pointerdown", "keydown"])
    root.addEventListener(
      ev,
      () => {
        if (el) {
          done = el;
          clear();
          el = null;
        }
      },
      true,
    );
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clear();
      el = null;
    }
  });
}
