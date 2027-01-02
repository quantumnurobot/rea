// 📝 The bundle sign-up page (join.html): forex, memecoin or both, a few
// questions, then an email to Pak Won E with a CRM code in it. Rest-to-click
// works on every choice and button (dwell.js). Nothing is sent from here.

import { initDwell } from "./dwell.js?v=c6790072";
import { keepRef } from "./ref.js?v=c6790072";
import {
  CONTACT_EMAIL,
  MINE_KEY,
  PRODUCTS,
  QUESTIONS,
  emailText,
  mailto,
  missing,
  record,
} from "./signupcore.js?v=c6790072";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
const picked = { products: [], consent: false, ref: keepRef() };
const press = (b, on) => b.setAttribute("aria-pressed", String(on));

// ?want=forex or ?want=meme or ?want=both picks for them (for shared links).
const want = new URLSearchParams(location.search).get("want");
if (want === "both") picked.products = ["forex", "meme"];
else if (want in PRODUCTS) picked.products = [want];

for (const [id, p] of Object.entries(PRODUCTS)) {
  const b = el(
    "button",
    { type: "button", className: "option", id: `p-${id}` },
    el("b", { textContent: `${p.mark} ${p.what}` }),
    el("span", { textContent: `${p.name}. ${p.sub}` }),
  );
  b.dataset.dwell = "";
  press(b, picked.products.includes(id));
  b.addEventListener("click", () => {
    const on = !picked.products.includes(id);
    picked.products = on
      ? [...picked.products, id]
      : picked.products.filter((x) => x !== id);
    press(b, on);
  });
  $("products").append(b);
}

for (const q of QUESTIONS) {
  const box = el("div", { className: "options compact" });
  for (const [v, label] of q.options) {
    const b = el("button", {
      type: "button",
      className: "option",
      textContent: label,
    });
    b.dataset.dwell = "";
    press(b, false);
    b.addEventListener("click", () => {
      picked[q.id] = picked[q.id] === v ? "" : v;
      for (const o of box.children) press(o, false);
      press(b, picked[q.id] === v);
    });
    box.append(b);
  }
  $("questions").append(el("h2", { textContent: q.title }), box);
}

$("consent").addEventListener("click", () => {
  picked.consent = !picked.consent;
  press($("consent"), picked.consent);
  $("consent").querySelector("b").textContent = picked.consent ? "☑" : "☐";
});

const read = () =>
  record({
    ...picked,
    name: $("j-name").value,
    email: $("j-email").value,
    phone: $("j-phone").value,
    note: $("j-note").value,
  });

$("send").addEventListener("click", () => {
  const r = read();
  const need = missing(r, picked.consent);
  if (need.length) {
    $("problem").textContent = `Still needed: ${need.join(", ")}.`;
    $("problem").hidden = false;
    return;
  }
  $("problem").hidden = true;
  try {
    localStorage.setItem(MINE_KEY, JSON.stringify(r));
  } catch {
    // private browsing: nothing kept, still fine
  }
  const link = mailto(r);
  $("sent").hidden = false;
  $("go-meme").hidden = !r.products.includes("meme");
  $("go-forex").hidden = !r.products.includes("forex");
  if (link) {
    $("sent-title").textContent = "Your email is ready to send";
    $("sent-text").textContent =
      `Your email app should open with your sign-up addressed to ${CONTACT_EMAIL}. Press Send there to finish. If it doesn't open, copy your sign-up below and email it to ${CONTACT_EMAIL}.`;
    location.href = link;
  } else {
    $("sent-title").textContent = "Your sign-up is ready";
    $("sent-text").textContent =
      "Sending by email isn't switched on yet. Copy your sign-up and pass it to Pak Won E.";
  }
  $("sent-body").value = emailText(r);
  $("sent-body").hidden = false;
  $("copy").hidden = false;
  $("sent").scrollIntoView({ behavior: "smooth" });
});

$("copy").addEventListener("click", async () => {
  const b = $("copy");
  try {
    await navigator.clipboard.writeText($("sent-body").value);
    b.textContent = "Copied";
  } catch {
    $("sent-body").select();
    b.textContent = "Select the text and copy it";
  }
  setTimeout(() => (b.textContent = "Copy my sign-up"), 2500);
});

initDwell(document);
