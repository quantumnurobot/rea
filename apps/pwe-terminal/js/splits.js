// Adjustable column and row splits: drag a gutter to resize, double-click it
// to reset. Sizes are saved in localStorage ("pwe.layout").
const KEY = "pwe.layout";
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};
const save = (v) => localStorage.setItem(KEY, JSON.stringify(v));
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// name -> { css variable, unit, how to compute from the pointer, limits }
const SPLITS = {
  feed: {
    v: "--feed-w",
    unit: "px",
    calc: (e, box) => e.clientX - box.left,
    min: 260,
    max: (box) => box.width - 700,
  },
  side: {
    v: "--side-w",
    unit: "px",
    calc: (e, box) => box.right - e.clientX,
    min: 240,
    max: (box) => box.width - 700,
  },
  trades: {
    v: "--trades-h",
    unit: "px",
    calc: (e, box) => box.bottom - e.clientY,
    min: 60,
    max: (box) => box.height - 260,
  },
  quantum: {
    v: "--chart-pct",
    unit: "%",
    calc: (e, box) => ((e.clientX - box.left) / box.width) * 100,
    min: 20,
    max: () => 85,
  },
};

export function initSplits(root = document) {
  const sizes = load();
  const el = (name) => root.querySelector(`[data-split="${name}"]`);
  const apply = (name) => {
    const s = SPLITS[name];
    const g = el(name);
    if (!g) return;
    const host = g.parentElement;
    if (sizes[name] == null) host.style.removeProperty(s.v);
    else host.style.setProperty(s.v, sizes[name] + s.unit);
    window.dispatchEvent(new Event("resize")); // charts and canvas re-fit
  };
  for (const name of Object.keys(SPLITS)) {
    const g = el(name);
    if (!g) continue;
    apply(name);
    const s = SPLITS[name];
    g.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      g.setPointerCapture(e.pointerId);
      g.classList.add("dragging");
      document.body.classList.add("resizing");
      const move = (ev) => {
        const box = g.parentElement.getBoundingClientRect();
        sizes[name] = Math.round(
          clamp(s.calc(ev, box), s.min, Math.max(s.min, s.max(box))),
        );
        apply(name);
      };
      const up = () => {
        g.classList.remove("dragging");
        document.body.classList.remove("resizing");
        g.removeEventListener("pointermove", move);
        g.removeEventListener("pointerup", up);
        g.removeEventListener("pointercancel", up);
        save(sizes);
      };
      g.addEventListener("pointermove", move);
      g.addEventListener("pointerup", up);
      g.addEventListener("pointercancel", up);
    });
    g.addEventListener("dblclick", () => {
      delete sizes[name];
      save(sizes);
      apply(name);
    });
    // Keyboard: arrow keys move the split by 20 px (or 2%).
    g.addEventListener("keydown", (e) => {
      const step = s.unit === "%" ? 2 : 20;
      const dir =
        { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key] || 0;
      if (!dir) return;
      e.preventDefault();
      const box = g.parentElement.getBoundingClientRect();
      const cur =
        sizes[name] ??
        (name === "feed"
          ? g.previousElementSibling.getBoundingClientRect().width
          : name === "side"
            ? g.nextElementSibling.getBoundingClientRect().width
            : name === "trades"
              ? g.nextElementSibling.getBoundingClientRect().height
              : (g.previousElementSibling.getBoundingClientRect().width /
                  box.width) *
                100);
      // For the side panel and trades, moving right/down makes them smaller.
      const sign = name === "side" || name === "trades" ? -1 : 1;
      sizes[name] = Math.round(
        clamp(cur + dir * step * sign, s.min, Math.max(s.min, s.max(box))),
      );
      apply(name);
      save(sizes);
    });
  }
}
