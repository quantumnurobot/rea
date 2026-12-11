// Browser terminal: serves one page plus a JSON/SSE API over the same desk.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { pollPweStalk } from "../engine/stalk.mjs";

const PAGE = fileURLToPath(new URL("./index.html", import.meta.url));

export function startWeb(
  desk,
  {
    port = 8787,
    host = "127.0.0.1",
    step,
    intervalMs = 1000,
    stalkUrl = null,
    stalkEveryMs = 10_000,
    hermesEveryMs = 3_000,
  } = {},
) {
  const clients = new Set();
  let paused = false;
  const push = () => {
    const data = `data: ${JSON.stringify({ ...desk.snapshot(), paused })}\n\n`;
    for (const res of clients) res.write(data);
  };
  let busy = false;
  const timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      if (!paused) await step();
    } finally {
      busy = false;
    }
    push();
  }, intervalMs);

  // PWE Stalk: read the PWE Stalk server's feed. The StalkChain key stays in that
  // server; this app and the page never see it.
  let stalkTimer = null;
  let hermesTimer = null;
  if (stalkUrl) {
    desk.stalk.source = {
      kind: "pwe-stalk",
      ok: false,
      error: "",
      lastT: null,
      url: stalkUrl,
    };
    const pull = async () => {
      try {
        desk.stalkIngest(await pollPweStalk(stalkUrl));
      } catch (e) {
        desk.stalkError(
          `can't read PWE Stalk at ${stalkUrl} (${e.message ?? e}). Is it running?`,
        );
      }
    };
    pull();
    stalkTimer = setInterval(pull, stalkEveryMs);
    // Hermes deep checks: one coin at a time through PWE Stalk's research endpoint
    if (!desk.hermes.simulated) {
      desk.hermes.source = "stalkchain";
      let busy = false;
      hermesTimer = setInterval(async () => {
        if (busy) return;
        const id = desk.hermes.nextLive();
        if (!id) return;
        busy = true;
        try {
          const r = await fetch(
            `${String(stalkUrl).replace(/\/$/, "")}/api/research/coin?mint=${encodeURIComponent(id)}`,
            { signal: AbortSignal.timeout(120_000) },
          );
          const data = await r.json().catch(() => ({}));
          if (r.ok) desk.hermesResult(id, data);
          else desk.hermesResult(id, null, data.error ?? `HTTP ${r.status}`);
        } catch (e) {
          desk.hermesResult(id, null, e.message ?? String(e));
        } finally {
          busy = false;
        }
      }, hermesEveryMs);
    }
  }

  const actions = {
    stalkFollow: (a) => desk.stalkFollow(a),
    stalkLt: (a) => desk.stalkLt(a),
    hermesResearch: (a) => desk.hermesResearch(a),
    analyze: async (a) => {
      if (stalkUrl && !desk.hermes.simulated) {
        const r = await fetch(
          `${String(stalkUrl).replace(/\/$/, "")}/api/research/coin?mint=${encodeURIComponent(a.tokenId)}`,
          { signal: AbortSignal.timeout(120_000) },
        );
        const data = await r.json().catch(() => ({}));
        if (!r.ok) return { error: data.error ?? `PWE Stalk HTTP ${r.status}` };
        return desk.analyzeCoin({
          tokenId: a.tokenId,
          parts: data.parts,
          source: "stalkchain",
        });
      }
      try {
        return desk.analyzeCoin(a);
      } catch (e) {
        return { error: e.message };
      }
    },
    hermesBudget: (a) => desk.hermesBudget(a),
    buy: (a) => desk.quickBuy(a.tokenId, a.preset),
    buyPct: (a) => desk.buyPct(a.tokenId, a.pct),
    sell: (a) => desk.sell(a.tokenId, a.fraction ?? 1),
    limit: (a) => desk.limitBuy(a.tokenId, a),
    sniper: (a) => desk.sniper(a.tokenId, a.side ?? "buy"),
    cancel: (a) => desk.broker.cancel(a.orderId),
    auto: () => desk.toggleAuto(),
    preset: (a) => desk.setPreset(a.index),
    strategy: (a) => desk.jev.toggle(a.id),
    strategySelect: (a) => desk.strategySelect(a),
    hermesPlays: (a) => desk.hermesPlays(a),
    eyesOpen: (a) => desk.eyesOpen(a),
    radarOn: (a) => desk.radarOn(a),
    optimize: () =>
      desk.jev.maybeOptimize(
        desk.broker.closed.filter((t) => t.managed),
        true,
      ),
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
    pause: () => (paused = !paused),
  };

  const server = http.createServer(async (req, res) => {
    try {
      if (
        req.method === "GET" &&
        (req.url === "/" || req.url === "/index.html")
      ) {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(await readFile(PAGE));
      } else if (req.method === "GET" && req.url === "/api/state") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ ...desk.snapshot(), paused }));
      } else if (req.method === "GET" && req.url.startsWith("/api/tape")) {
        const id = new URL(req.url, "http://x").searchParams.get("id");
        const rec = id ? desk.chartData(id) : null;
        res.writeHead(rec ? 200 : 404, { "content-type": "application/json" });
        res.end(JSON.stringify(rec));
      } else if (req.method === "GET" && req.url.startsWith("/api/search")) {
        const q = new URL(req.url, "http://x").searchParams.get("q") ?? "";
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(await desk.search(q.slice(0, 60))));
      } else if (req.method === "GET" && req.url.startsWith("/api/research/")) {
        // Research lookups run in PWE Stalk, which holds the StalkChain key.
        if (!stalkUrl) {
          res.writeHead(503, { "content-type": "application/json" });
          return res.end(
            JSON.stringify({
              error:
                "Research needs PWE Stalk: start it with your StalkChain key, then start this platform with --stalk on.",
            }),
          );
        }
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 150_000);
        try {
          const r = await fetch(
            `${String(stalkUrl).replace(/\/$/, "")}${req.url}`,
            { signal: ctl.signal, headers: { accept: "application/json" } },
          );
          const body = await r.text();
          res.writeHead(r.status, { "content-type": "application/json" });
          res.end(body);
        } catch (e) {
          res.writeHead(502, { "content-type": "application/json" });
          res.end(
            JSON.stringify({
              error: `Can't reach PWE Stalk at ${stalkUrl}. Is its window open?`,
            }),
          );
        } finally {
          clearTimeout(timer);
        }
      } else if (req.method === "GET" && req.url === "/api/journal.csv") {
        res.writeHead(200, {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": `attachment; filename="pwe-paper-journal.csv"`,
        });
        res.end(desk.journalCsv());
      } else if (req.method === "GET" && req.url === "/api/report") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(desk.report()));
      } else if (req.method === "GET" && req.url === "/events") {
        res.writeHead(200, {
          "content-type": "text/event-stream",
          "cache-control": "no-cache",
          connection: "keep-alive",
        });
        clients.add(res);
        res.write(`data: ${JSON.stringify(desk.snapshot())}\n\n`);
        req.on("close", () => clients.delete(res));
      } else if (req.method === "POST" && req.url === "/api/action") {
        let body = "";
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 10_000) throw new Error("body too large");
        }
        const a = JSON.parse(body || "{}");
        const fn = actions[a.type];
        if (!fn) {
          res.writeHead(400, { "content-type": "application/json" });
          res.end(
            JSON.stringify({ ok: false, error: `unknown action ${a.type}` }),
          );
          return;
        }
        const result = await fn(a);
        push();
        res.writeHead(200, { "content-type": "application/json" });
        res.end(
          JSON.stringify({
            ok: true,
            result:
              result && typeof result === "object"
                ? JSON.parse(
                    JSON.stringify(result, (k, v) =>
                      k === "position" || k === "trade" ? undefined : v,
                    ),
                  )
                : result,
          }),
        );
      } else {
        res.writeHead(404);
        res.end("not found");
      }
    } catch (err) {
      res.writeHead(500, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: String(err.message ?? err) }));
    }
  });
  server.listen(port, host);
  return {
    server,
    close: () =>
      new Promise((r) => {
        clearInterval(timer);
        if (stalkTimer) clearInterval(stalkTimer);
        if (hermesTimer) clearInterval(hermesTimer);
        for (const c of clients) c.end();
        server.close(r);
      }),
  };
}
