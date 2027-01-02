// 📝 The PWE bundle sign-up (join.html) and the CRM (crm.html) share these.
// A sign-up is one plain record. join.html turns it into an email with a
// "CRM code" line; crm.html reads that code back in. Nothing here talks to
// any server.

// Where sign-ups go (Eugenius, Jan 2 2027: his pakwone.com mailbox, read in
// Outlook). Empty would make the Send button offer Copy instead of email.
export const CONTACT_EMAIL = "pakwone@pakwone.com";

export const PRODUCTS = {
  forex: {
    mark: "💱",
    what: "Forex auto trading",
    name: "PWE Auto Trading",
    sub: "Currency pairs, automatic, starting on paper",
  },
  meme: {
    mark: "🪙",
    what: "Memecoin auto trading",
    name: "PWE Terminal",
    sub: "Solana and Base memecoins, automatic, starting with practice money",
  },
};

// Each question has one answer. ids are what the CRM keeps.
export const QUESTIONS = [
  {
    id: "exp",
    title: "How much have you traded?",
    options: [
      ["new", "New to trading"],
      ["some", "Some, by hand"],
      ["pro", "Experienced"],
    ],
  },
  {
    id: "start",
    title: "How do you want to start?",
    options: [
      ["practice", "Practice money only"],
      ["later", "Practice first, real money later"],
      ["soon", "Real money soon"],
    ],
  },
  {
    id: "amount",
    title: "If you go live one day, about how much would you start with?",
    options: [
      ["none", "Not sure yet"],
      ["u500", "Under $500"],
      ["500-5k", "$500 to $5,000"],
      ["5k+", "Over $5,000"],
    ],
  },
  {
    id: "data",
    title: "Which market data do you want to trade on?",
    options: [
      ["sim", "Simulated (practice only)"],
      ["free", "Free real feeds (Kraken, GeckoTerminal, DEX Screener)"],
      ["broker", "My own broker or data account (OANDA, IBKR, Alpha Vantage)"],
    ],
  },
  {
    id: "reach",
    title: "How should we reach you?",
    options: [
      ["email", "Email"],
      ["call", "Phone call"],
      ["text", "Text message"],
    ],
  },
  {
    id: "heard",
    title: "Where did you hear about PWE?",
    options: [
      ["x", "X (Twitter)"],
      ["craigslist", "Craigslist"],
      ["friend", "A friend"],
      ["other", "Somewhere else"],
    ],
  },
];

export const STAGES = ["New", "Contacted", "Practicing", "Live", "Closed"];
export const CRM_KEY = "pwe.crm";
export const MINE_KEY = "pwe.signup.mine";

const labelOf = (qid, v) =>
  QUESTIONS.find((q) => q.id === qid)?.options.find((o) => o[0] === v)?.[1] ||
  "";
export const productsText = (list = []) =>
  list.length
    ? list.map((p) => PRODUCTS[p]?.what || p).join(" + ")
    : "No product picked";

const clean = (v, max = 200) =>
  String(v ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);

// Makes a tidy record from whatever was typed or pasted.
export function record(raw = {}) {
  const r = {
    id:
      clean(raw.id, 40) ||
      `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    at: clean(raw.at, 40) || new Date().toISOString(),
    name: clean(raw.name, 80),
    email: clean(raw.email, 120),
    phone: clean(raw.phone, 40),
    products: (Array.isArray(raw.products) ? raw.products : [])
      .filter((p) => p in PRODUCTS)
      .filter((p, i, a) => a.indexOf(p) === i),
    note: clean(raw.note, 500),
    ref: String(raw.ref ?? "")
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "")
      .slice(0, 30),
    stage: STAGES.includes(raw.stage) ? raw.stage : "New",
  };
  for (const q of QUESTIONS) {
    const v = clean(raw[q.id], 20);
    r[q.id] = q.options.some((o) => o[0] === v) ? v : "";
  }
  return r;
}

// What's missing before a sign-up can go, in plain words. Empty = ready.
export function missing(r, consent) {
  const out = [];
  if (!r.products.length) out.push("pick forex, memecoin or both");
  if (!r.name) out.push("your name");
  if (!r.email && !r.phone) out.push("an email or a phone number");
  if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email))
    out.push("a full email address");
  if (!consent) out.push("the OK to contact you");
  return out;
}

const b64 = (s) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const unb64 = (s) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

const KEEP = [
  "id",
  "at",
  "name",
  "email",
  "phone",
  "products",
  "note",
  "ref",
  ...QUESTIONS.map((q) => q.id),
];
export function encode(r) {
  const o = {};
  for (const k of KEEP) o[k] = r[k];
  return `PWE1:${b64(JSON.stringify(o))}`;
}

// Every CRM code found in a pasted email (or several), as records.
// A mail app may break the long code line, so a code can run on over line
// breaks; when that longer read doesn't decode, fewer lines are tried.
export function decodeAll(text = "") {
  const out = [];
  const tryCode = (code) => {
    try {
      const r = record(JSON.parse(unb64(code)));
      return r.name || r.email || r.phone ? r : null;
    } catch {
      return null;
    }
  };
  const CODE = /PWE1:([A-Za-z0-9_-]{8,6000}(?:[ \t]*\r?\n[ \t>]*[A-Za-z0-9_-]+)*)/g;
  for (const m of String(text).matchAll(CODE)) {
    const lines = m[1].split(/\r?\n/).map((l) => l.replace(/[\s>]/g, ""));
    let r = null;
    for (let n = lines.length; n >= 1 && !r; n--) r = tryCode(lines.slice(0, n).join(""));
    if (r) out.push(r);
  }
  return out;
}

// The email a sign-up sends, in words a person reads, plus the code.
export function emailText(r) {
  const lines = [
    "New PWE sign-up",
    "",
    `Wants: ${productsText(r.products)}`,
    `Name: ${r.name}`,
    `Email: ${r.email || "-"}`,
    `Phone: ${r.phone || "-"}`,
  ];
  for (const q of QUESTIONS)
    lines.push(`${q.title} ${labelOf(q.id, r[q.id]) || "-"}`);
  if (r.note) lines.push(`Note: ${r.note}`);
  if (r.ref) lines.push(`Referred by: ${r.ref}`);
  lines.push(
    "",
    "They said OK to be contacted about PWE.",
    "",
    "CRM code (paste this email into the PWE CRM to add them):",
    encode(r),
  );
  return lines.join("\n");
}
export const emailSubject = (r) =>
  `PWE sign-up: ${r.name || "someone"} (${productsText(r.products)})`;

export function mailto(r, to = CONTACT_EMAIL) {
  if (!to) return "";
  return `mailto:${to}?subject=${encodeURIComponent(emailSubject(r))}&body=${encodeURIComponent(emailText(r))}`;
}

export const answerText = labelOf;

// CRM list: add new ones, keep the stage of ones already there.
export function merge(list, add) {
  const have = new Map(list.map((r) => [r.id, r]));
  let added = 0;
  for (const r of add) {
    if (have.has(r.id)) continue;
    have.set(r.id, r);
    added++;
  }
  return { list: [...have.values()], added };
}

export function toCsv(list) {
  const cols = [
    "at",
    "stage",
    "ref",
    "name",
    "email",
    "phone",
    "products",
    ...QUESTIONS.map((q) => q.id),
    "note",
  ];
  const cell = (v) => {
    let s = Array.isArray(v)
      ? v.map((p) => PRODUCTS[p]?.what || p).join(" + ")
      : String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // keep spreadsheets from running it
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = list.map((r) =>
    cols
      .map((c) =>
        cell(QUESTIONS.some((q) => q.id === c) ? labelOf(c, r[c]) : r[c]),
      )
      .join(","),
  );
  return [cols.join(","), ...rows].join("\n");
}

export function load(storage = globalThis.localStorage, key = CRM_KEY) {
  try {
    const v = JSON.parse(storage.getItem(key) || "[]");
    return Array.isArray(v) ? v.map(record) : [];
  } catch {
    return [];
  }
}
export function save(list, storage = globalThis.localStorage, key = CRM_KEY) {
  try {
    storage.setItem(key, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}
