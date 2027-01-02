// 📇 The PWE CRM (crm.html): bundle sign-ups by stage, forex / memecoin /
// both. Kept in this browser (localStorage pwe.crm). Rest-to-click on every
// button (dwell.js). Remove takes two rests so it never happens by accident.

import { initDwell } from "./dwell.js?v=c6790072";
import { cleanRef } from "./ref.js?v=c6790072";
import {
  PRODUCTS,
  QUESTIONS,
  STAGES,
  answerText,
  decodeAll,
  load,
  merge,
  missing,
  productsText,
  record,
  save,
  toCsv,
} from "./signupcore.js?v=c6790072";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
const dwellBtn = (text, onclick, extra = {}) => {
  const b = el("button", {
    type: "button",
    textContent: text,
    onclick,
    ...extra,
  });
  b.dataset.dwell = "";
  return b;
};

let list = load();
let show = "all";
let byRef = ""; // 🤝 one referrer's people only, "" = everyone
let sure = ""; // id waiting for a second rest on Remove

const FILTERS = [
  ["all", "Everyone"],
  ["forex", "💱 Forex"],
  ["meme", "🪙 Memecoin"],
  ["both", "Both"],
];
const fits = (r) =>
  (!byRef || (byRef === "-" ? !r.ref : r.ref === byRef)) &&
  (show === "all" ||
    (show === "both" ? r.products.length === 2 : r.products.includes(show)));

function paintFilters() {
  $("filters").replaceChildren(
    ...FILTERS.map(([id, label]) => {
      const b = dwellBtn(
        label,
        () => {
          show = id;
          paint();
        },
        { className: "option" },
      );
      b.setAttribute("aria-pressed", String(show === id));
      return b;
    }),
  );
  // 🤝 Referrers with their counts, when anyone came in by a referral link.
  const counts = new Map();
  for (const r of list) if (r.ref) counts.set(r.ref, (counts.get(r.ref) || 0) + 1);
  const none = list.filter((r) => !r.ref).length;
  const refs = [["", `🤝 All referrers`], ...[...counts].sort((a, b) => b[1] - a[1]).map(([c, n]) => [c, `${c} · ${n}`])];
  if (counts.size) refs.push(["-", `No referrer · ${none}`]);
  $("ref-filters").hidden = !counts.size;
  $("ref-filters").replaceChildren(
    ...refs.map(([code, label]) => {
      const b = dwellBtn(
        label,
        () => {
          byRef = code;
          paint();
        },
        { className: "option" },
      );
      b.setAttribute("aria-pressed", String(byRef === code));
      return b;
    }),
  );
}

const when = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(+d)
    ? ""
    : d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

function card(r) {
  const i = STAGES.indexOf(r.stage);
  const facts = QUESTIONS.map((q) => answerText(q.id, r[q.id])).filter(Boolean);
  const moves = el(
    "div",
    { className: "moves" },
    dwellBtn("‹", () => move(r, -1), { disabled: i <= 0, title: "" }),
    dwellBtn("›", () => move(r, 1), { disabled: i >= STAGES.length - 1 }),
    dwellBtn(sure === r.id ? "Sure? Remove" : "✕", () => remove(r), {
      className: sure === r.id ? "sure" : "",
    }),
  );
  return el(
    "div",
    { className: "person" },
    el("b", { textContent: r.name || "(no name)" }),
    el("div", { className: "tags", textContent: productsText(r.products) }),
    el("div", {
      className: "meta",
      textContent: [r.email, r.phone].filter(Boolean).join(" · "),
    }),
    el("div", { className: "meta", textContent: facts.join(" · ") }),
    r.note ? el("div", { className: "meta", textContent: `“${r.note}”` }) : "",
    r.ref ? el("div", { className: "tags", textContent: `🤝 Referred by ${r.ref}` }) : "",
    el("div", { className: "meta", textContent: when(r.at) }),
    moves,
  );
}

function paint() {
  paintFilters();
  const shown = list.filter(fits);
  $("count").textContent = `${shown.length} of ${list.length} people`;
  $("stages").replaceChildren(
    ...STAGES.map((s) => {
      const people = shown
        .filter((r) => r.stage === s)
        .sort((a, b) => String(b.at).localeCompare(String(a.at)));
      return el(
        "section",
        { className: "stage" },
        el("h2", { textContent: `${s} · ${people.length}` }),
        ...people.map(card),
      );
    }),
  );
}

function keep() {
  save(list);
  paint();
}
function move(r, by) {
  const i = STAGES.indexOf(r.stage) + by;
  if (i < 0 || i >= STAGES.length) return;
  r.stage = STAGES[i];
  sure = "";
  keep();
}
function remove(r) {
  if (sure !== r.id) {
    sure = r.id;
    paint();
    return;
  }
  list = list.filter((x) => x.id !== r.id);
  sure = "";
  keep();
}

$("paste-add").addEventListener("click", () => {
  const found = decodeAll($("paste").value);
  const { list: next, added } = merge(list, found);
  list = next;
  keep();
  $("paste-said").textContent = found.length
    ? `Added ${added} ${added === 1 ? "person" : "people"}${found.length > added ? `, ${found.length - added} already here` : ""}.`
    : "No PWE sign-up code found in that text.";
  if (added) $("paste").value = "";
});

// By-hand add: products picked with the same rest-to-click buttons.
const addPicked = [];
for (const [id, p] of Object.entries(PRODUCTS)) {
  const b = dwellBtn(
    `${p.mark} ${p.what}`,
    () => {
      const at = addPicked.indexOf(id);
      if (at >= 0) addPicked.splice(at, 1);
      else addPicked.push(id);
      b.setAttribute("aria-pressed", String(addPicked.includes(id)));
    },
    { className: "option" },
  );
  b.setAttribute("aria-pressed", "false");
  $("add-products").append(b);
}
$("add").addEventListener("click", () => {
  const r = record({
    products: addPicked,
    name: $("a-name").value,
    email: $("a-email").value,
    phone: $("a-phone").value,
    note: $("a-note").value,
  });
  const need = missing(r, true);
  if (need.length) {
    $("add-said").textContent = `Still needed: ${need.join(", ")}.`;
    return;
  }
  list.push(r);
  keep();
  for (const f of ["a-name", "a-email", "a-phone", "a-note"]) $(f).value = "";
  $("add-said").textContent = `Added ${r.name} to New.`;
});

$("csv").addEventListener("click", () => {
  const blob = new Blob([toCsv(list)], { type: "text/csv" });
  const a = el("a", {
    href: URL.createObjectURL(blob),
    download: `pwe-crm-${new Date().toISOString().slice(0, 10)}.csv`,
  });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});

// Another tab (the sign-up page or a second CRM tab) changed the list.
addEventListener("storage", (e) => {
  if (e.key === "pwe.crm") {
    list = load();
    paint();
  }
});

// 🤝 Referral links for the public site, from a name or a short code.
const SITE = "https://quantumnurobot.github.io/rea/";
$("ref-code").addEventListener("input", () => {
  const code = cleanRef($("ref-code").value);
  $("ref-copy").hidden = !code;
  $("ref-links").textContent = code
    ? `Sign-up: ${SITE}join.html?ref=${code}\nFree trial: ${SITE}trial.html?ref=${code}\nDemo: ${SITE}demo.html?ref=${code}`
    : "";
});
$("ref-copy").addEventListener("click", async () => {
  const code = cleanRef($("ref-code").value);
  const b = $("ref-copy");
  try {
    await navigator.clipboard.writeText(`${SITE}join.html?ref=${code}`);
    b.textContent = "Copied";
  } catch {
    b.textContent = "Select the link above and copy it";
  }
  setTimeout(() => (b.textContent = "Copy the sign-up link"), 2500);
});

paint();
initDwell(document);
