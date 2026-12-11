// Builds one self-contained HTML page that runs the whole desk (simulator mode) in the
// browser, with no server. Output: dist/pwe-memecoin-auto-trading.html
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const MODULES = [
  "src/config.mjs",
  "src/util.mjs",
  "src/market/token.mjs",
  "src/market/macro.mjs",
  "src/engine/memeScout.mjs",
  "src/broker/paperBroker.mjs",
  "src/engine/tradeErp.mjs",
  "src/engine/bars.mjs",
  "src/engine/pweStrategies.mjs",
  "src/engine/strategyFolder.mjs",
  "src/engine/pakwoneCode.mjs",
  "src/engine/sentiment.mjs",
  "src/engine/ltSelect.mjs",
  "src/engine/autoLab.mjs",
  "src/market/simFeed.mjs",
  "src/engine/memeSkill.mjs",
  "src/engine/activeDetector.mjs",
  "src/engine/newPairsFast.mjs",
  "src/engine/stalk.mjs",
  "src/engine/hermes.mjs",
  "src/engine/sidekick.mjs",
  "src/engine/jev.mjs",
  "src/desk.mjs",
  "src/sim/simLab.mjs",
];

let engine = "";
for (const m of MODULES) {
  const src = await readFile(path.join(root, m), "utf8");
  engine += `// ---- ${m}\n${src
    .replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, "")
    .replace(/^export\s+/gm, "")}\n`;
}

const page = await readFile(path.join(root, "src/web/index.html"), "utf8");
const local = `
const desk = new Desk({ feed: new SimFeed({ seed: Math.floor(Math.random() * 1e6) }) });
let paused = false;
let speed = 2;
let drawFn = null;
desk.simTick(900); // open mid-session, all three Pulse columns filled
const actions = {
  buy: (a) => desk.quickBuy(a.tokenId, a.preset),
  buyPct: (a) => desk.buyPct(a.tokenId, a.pct),
  sell: (a) => desk.sell(a.tokenId, a.fraction ?? 1),
  limit: (a) => desk.limitBuy(a.tokenId, a),
  sniper: (a) => desk.sniper(a.tokenId, a.side ?? 'buy'),
  cancel: (a) => desk.broker.cancel(a.orderId),
  auto: () => desk.toggleAuto(),
  preset: (a) => desk.setPreset(a.index),
  strategy: (a) => desk.jev.toggle(a.id),
  strategySelect: (a) => desk.strategySelect(a),
  hermesPlays: (a) => desk.hermesPlays(a),
  eyesOpen: (a) => desk.eyesOpen(a),
  optimize: () => desk.jev.maybeOptimize(desk.broker.closed.filter((t) => t.managed), true),
  erpRule: (a) => desk.erpRule(a.rule),
  armBest: () => desk.armBest(),
  newAccount: (a) => desk.newAccount(a),
  switchAccount: (a) => desk.switchAccount(a.name),
  watch: (a) => desk.toggleWatch(a.tokenId),
  skill: (a) => desk.jev.toggleSkill(a.rule),
  lab: (a) => desk.labAction(a),
  ltMode: (a) => desk.setLtMode(a.on),
  focus: (a) => desk.setFocus(a.on),
  hideCoin: (a) => desk.hideCoin(a),
  blacklistDev: (a) => desk.blacklistDev(a),
  guard: (a) => desk.setGuard(a),
  activeMode: (a) => desk.setActiveMode(a.on),
  activeApply: (a) => desk.applyActive(a.params),
  devCheck: (a) => desk.devCheck(a),
  launch: (a) => desk.launchCoin(a),
  devSell: (a) => desk.devSell(a.tokenId, a.fraction ?? 1),
  stalkFollow: (a) => desk.stalkFollow(a),
  stalkLt: (a) => desk.stalkLt(a),
  hermesResearch: (a) => desk.hermesResearch(a),
  analyze: (a) => { try { return desk.analyzeCoin(a); } catch (e) { return { error: e.message }; } },
  hermesBudget: (a) => desk.hermesBudget(a),
  radarOn: (a) => desk.radarOn(a),
  pause: () => (paused = !paused),
  speed: () => (speed = speed >= 16 ? 1 : speed * 2),
};
const push = () => {
  if (!drawFn) return;
  drawFn({ ...desk.snapshot(), paused });
  const sp = document.getElementById('spd');
  if (sp) sp.textContent = 'Speed ' + speed + 'x';
  const pa = document.getElementById('pause');
  if (pa) pa.textContent = paused ? 'Resume' : 'Pause';
};
window.PWE_LOCAL = {
  SimRun,
  simCsv,
  act: (a) => { const r = actions[a.type]?.(a); push(); return r; },
  subscribe: (fn) => { drawFn = fn; push(); },
  tape: (id) => desk.chartData(id),
  search: (q) => desk.search(q),
  csv: () => desk.journalCsv(),
};
document.addEventListener('DOMContentLoaded', () => {
  const opt = document.getElementById('opt');
  const sp = document.createElement('button');
  sp.type = 'button';
  sp.id = 'spd';
  sp.onclick = () => window.PWE_LOCAL.act({ type: 'speed' });
  opt.after(sp);
  const f = document.querySelector('footer');
  f.textContent = 'Paper trading only, on a simulated market: every coin, wallet and trade here is simulated, and nothing places a real order. Results are not evidence of live performance. Not financial advice.';
  push();
});
setInterval(() => { if (!paused) desk.simTick(speed); push(); }, 1000);
`;

const html = page.replace(
  "<script>",
  `<script>\n{\n${engine}\n${local}\n}\n</script>\n<script>`,
);
for (const must of ["PWE_LOCAL", "class Desk", "local.subscribe(draw)"]) {
  if (!html.includes(must)) throw new Error(`build step missing: ${must}`);
}
await mkdir(path.join(root, "dist"), { recursive: true });
const out = path.join(root, "dist/pwe-memecoin-auto-trading.html");
await writeFile(out, html);
console.log(out);
