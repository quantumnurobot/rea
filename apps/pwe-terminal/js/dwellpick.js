// 🖱 Rest-to-click menus (Eugenius, 2026-12-31: the close method and trailing
// stop menus "for both"). A native <select> can't be opened by resting the
// mouse, so each marked one gets a hover menu in its place: resting on its
// button opens the menu, and resting about 1.5 s on a choice picks it (the
// choices carry data-dwell, so dwell.js clicks them and shows its circle).
// The <select> stays in the page, out of sight, and still sends its change
// event, so the code that reads it is unchanged. Plain words around it carry
// no tooltip, so nothing pops up when the mouse rests there.

export const PICK_SELECTOR = "select[data-dwellpick]";

const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

// The menu's choices, from the <select>'s options.
export function choicesOf(select) {
  return [...select.options].map((o) => ({
    value: o.value,
    text: o.textContent.trim(),
    on: o.value === select.value,
  }));
}

function paint(select) {
  const wrap = select.nextElementSibling;
  if (!wrap?.classList.contains("dp-wrap")) return;
  const list = choicesOf(select);
  const cur = list.find((c) => c.on) || list[0];
  wrap.querySelector(".dp-btn").textContent = `${cur?.text ?? ""} ▾`;
  const menu = wrap.querySelector(".dp-menu");
  const items = [...menu.querySelectorAll(".dp-item")];
  // Same choices: only the mark moves, so the choice under the resting mouse
  // stays the same element and isn't clicked again.
  if (
    items.length === list.length &&
    items.every((b, i) => b.dataset.value === list[i].value)
  ) {
    items.forEach((b, i) => {
      b.classList.toggle("on", list[i].on);
      b.setAttribute("aria-checked", String(list[i].on));
      b.textContent = list[i].text;
    });
    return;
  }
  menu.innerHTML =
    (select.dataset.dwellpick
      ? `<p class="dp-what">${esc(select.dataset.dwellpick)}</p>`
      : "") +
    list
      .map(
        (c) =>
          `<button type="button" class="dp-item${c.on ? " on" : ""}" data-dwell data-value="${esc(c.value)}" role="menuitemradio" aria-checked="${c.on}">${esc(c.text)}</button>`,
      )
      .join("");
}

// Places the menu under its button; fixed, so a bar that scrolls sideways
// doesn't cut it off.
function place(wrap) {
  const r = wrap.querySelector(".dp-btn").getBoundingClientRect();
  const menu = wrap.querySelector(".dp-menu");
  menu.style.left = `${Math.max(4, Math.min(r.left, innerWidth - 260))}px`;
  menu.style.top = `${r.bottom}px`;
}

function enhance(select) {
  if (select.dataset.dp) return;
  select.dataset.dp = "1";
  select.classList.add("dp-native");
  select.tabIndex = -1;
  select.removeAttribute("title");
  const wrap = document.createElement("span");
  wrap.className = "dp-wrap";
  wrap.innerHTML =
    `<button type="button" class="dp-btn" aria-haspopup="true"></button>` +
    `<span class="dp-menu" role="menu"></span>`;
  select.after(wrap);
  wrap.addEventListener("pointerenter", () => {
    paint(select);
    place(wrap);
  });
  wrap.addEventListener("focusin", () => place(wrap));
  wrap.addEventListener("click", (e) => {
    const item = e.target.closest?.(".dp-item");
    if (!item) return;
    if (select.value !== item.dataset.value) {
      select.value = item.dataset.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    paint(select);
    // The menu closes once the mouse leaves it.
  });
  select.addEventListener("change", () => paint(select));
  paint(select);
}

// Repaints every menu, for code that sets a <select>'s value directly.
export function refreshPicks(root = document) {
  for (const s of root.querySelectorAll(PICK_SELECTOR)) {
    enhance(s);
    paint(s);
  }
}

// Enhances the marked menus that are there now and any that are added later.
let watching = false;
export function initDwellPicks(root = document) {
  refreshPicks(root);
  if (watching || typeof MutationObserver === "undefined") return;
  watching = true;
  let due = false;
  new MutationObserver(() => {
    if (due) return;
    due = true;
    queueMicrotask(() => {
      due = false;
      for (const s of root.querySelectorAll(PICK_SELECTOR)) enhance(s);
    });
  }).observe(root.body || root, { childList: true, subtree: true });
}
