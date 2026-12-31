#!/usr/bin/env python3
"""Replays 🏁 Begin's buy and sell rules on recorded real Solana trades.
python3 -I tools/begin-replay.py <folder> [<folder> ...] [--delay 60] [--fee 0.01]
    [--exits hold|playbook|parts] [--max-age 120] [--size-sol 0.1634] [--no-long-hold]
    [--quiet-is-loss] [--list]

Folders hold record-trades.py files (pwe-recordings branch) or record-launches.py
files (pwe-launches branch); both kinds can be mixed. Data only: nothing trades.

The rules, from js/agents.js, js/main.js, js/holdgain.js and js/guardrail.js:
  buy      a coin at most --max-age seconds old (Begin: 2 minutes), seen
           --delay seconds after its birth, $3,000+ liquidity or a pump.fun
           coin, one try each, filled 2 s later at the next real trade.
  before TP1   stop loss -40%, time limit 10 minutes.
  hold     (Hold the gain, on by default) TP1 +50%, TP2 +100%, TP3 +150%,
           TP4 +243.75%; after each the stop gives back 40/30/20/12% of the
           best gain, never under break even / TP1 / TP2; long hold up to 30
           minutes while the price is over the buy and buyers make 45%+ of the
           last minute's trades.
  playbook take profit +150%, 25% drawdown after +100%, -40%, 10 minutes.
  parts    sell half at +50%, half the rest at +100%, the rest at +150%;
           break even after TP1, then TP1, then TP2.
  costs    --fee a side plus price impact of twice the trade's share of the pool.
Not replayed: the bundle check, forecast, Pakwone gate, mood, crowd checks,
green-candle entry, rug alarm, dev-sell exit and red-candle sell.

A coin that stops trading is valued at its last price, except when zero-dollar
prints far off the price follow its last trade (liquidity pulled): a total loss.
--quiet-is-loss counts every such coin as a total loss.
"""
import argparse
import collections
import datetime
import glob
import gzip
import json
import os
import statistics

TPK = [0.5, 1.0, 1.5]
TP4K = 1.5 * 1.625
GIVE = [0.4, 0.3, 0.2, 0.12]
PUMP_DEPTH_USD = 7500.0  # a fresh pump.fun curve, for price impact


def stamp(s):
    return int(datetime.datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()) if s else None


def load(folders):
    tok = collections.defaultdict(lambda: {"raw": set(), "win": [], "migrated": False})
    for folder in folders:
        for fn in sorted(glob.glob(os.path.join(folder, "*.jsonl.gz"))):
            meta = {}
            with gzip.open(fn, "rt") as fh:
                for line in fh:
                    x = json.loads(line)
                    if isinstance(x, list):
                        if x[0] in meta:
                            meta[x[0]]["raw"].add(tuple(x[1:]))
                    elif "coin" in x:
                        t = tok[x["token"]]
                        t.update(token=x["token"], name=x.get("name", "?"), born=stamp(x.get("born")),
                                 liq=x.get("liq") or 0)
                        t["win"].append((x["at"], x["at"] + 3600))
                        meta[x["coin"]] = t
                    elif "migrated" in x and x["migrated"] in meta:
                        meta[x["migrated"]]["migrated"] = True
                    elif "end" in x and x["end"] in meta:
                        w = meta[x["end"]]["win"]
                        w[-1] = (w[-1][0], x["at"])
    for t in tok.values():
        raw = sorted(t.pop("raw"))
        real = clean([x for x in raw if x[2] > 0])
        t["trades"] = real
        t["rec_end"] = max(e for _, e in t["win"]) if t["win"] else 0
        t["lp_pull"] = bool(real) and any(
            x[2] == 0 and x[0] >= real[-1][0] and not (1 / 3 <= x[1] / real[-1][1] <= 3) for x in raw)
    return [t for t in tok.values() if "token" in t]


def clean(tr):
    """Drops lone prints more than 5x off their neighbors."""
    out = []
    for i, x in enumerate(tr):
        w = sorted(y[1] for y in tr[max(0, i - 5):i + 6])
        m = w[len(w) // 2]
        if m > 0 and 0.2 <= x[1] / m <= 5:
            out.append(x)
    return out


def first_at(tr, t0, i0=0):
    for i in range(i0, len(tr)):
        if tr[i][0] >= t0:
            return i
    return None


def credible(tr, i, entry):
    t = tr[i][0]
    win = [x for x in tr[max(0, i - 400):i + 1] if t - x[0] <= 60]
    return tr[i][1] >= entry and len(win) >= 5 and sum(x[3] for x in win) / len(win) >= 0.45


def run(t, a):
    tr, born = t["trades"], t["born"]
    if not tr or born is None:
        return None
    if not t["token"].endswith("pump") and t["liq"] < 3000:
        return None
    i = first_at(tr, born + a.delay)
    if i is None or tr[i][0] - born > a.max_age:
        return None
    j = first_at(tr, tr[i][0] + 2, i)
    if j is None:
        return None
    raw = tr[j][1]
    liq = t["liq"] if t["liq"] > 0 else PUMP_DEPTH_USD
    impact = 2 * a.size_sol * a.sol_usd / liq
    t_open, peak, left, got, hit, limit = tr[j][0], raw, 1.0, 0.0, 0, 600
    tps = [raw * (1 + k) for k in TPK] + [raw * (1 + TP4K)]
    k, reason, px = j, None, raw
    while True:
        k += 1
        if k >= len(tr):
            reason, px = "data ended", tr[-1][1]
            break
        tt, px = tr[k][0], tr[k][1]
        lim = limit if a.exits == "hold" else 600
        if tt - t_open > lim + 20 and not (a.exits == "hold" and a.long_hold and lim < 1800 and credible(tr, k - 1, raw)):
            reason, px = "time limit", tr[k - 1][1]
            break
        peak = max(peak, px)
        trig = None
        if a.exits == "playbook":
            if px >= raw * 2.5:
                trig = "take profit"
            elif px <= raw * 0.6:
                trig = "stop loss"
            elif peak >= raw * 2 and px <= peak * 0.75:
                trig = "drawdown"
            elif tt - t_open >= 600:
                trig = "time limit"
        elif a.exits == "parts":
            while hit < 3 and px >= tps[hit]:
                m = first_at(tr, tt + 2, k)
                fpx = tr[m][1] if m is not None else px
                share = [0.5, 0.5, 1.0][hit]
                got += left * share * fpx / raw * (1 - a.fee - impact)
                left -= left * share
                hit += 1
            if left <= 1e-9:
                reason = "all targets"
                break
            if px <= max(raw * 0.6, [0, raw, tps[0], tps[1]][hit]):
                trig = "stop"
            elif peak >= raw * 2 and px <= peak * 0.75:
                trig = "drawdown"
            elif tt - t_open >= 600:
                trig = "time limit"
        else:
            r = sum(1 for x in tps if peak >= x)
            if r == 0:
                if px <= raw * 0.6:
                    trig = "stop loss"
            elif px <= max(peak - (peak - raw) * GIVE[r - 1], [0, raw, tps[0], tps[1], tps[1]][r]):
                trig = "hold stop"
            if not trig and tt - t_open >= limit:
                if a.long_hold and limit < 1800 and credible(tr, k, raw):
                    limit = min(1800, limit + 60)
                else:
                    trig = "time limit"
        if trig:
            m = first_at(tr, tt + 2, k)
            if m is not None:
                px = tr[m][1]
            reason = trig
            break
    quiet = reason == "data ended" and t["rec_end"] - tr[-1][0] > 120
    lost = quiet and (a.quiet_is_loss or t["lp_pull"])
    if lost:
        px = 0.0
    got += left * px / raw * (1 - a.fee - impact)
    note = " (liquidity pulled)" if lost and t["lp_pull"] else " (went quiet)" if quiet else ""
    if quiet and t["migrated"]:
        note += " (migrated)"
    return {"name": t["name"], "age": tr[j][0] - born, "ret": got / (1 + a.fee + impact) - 1,
            "peak": peak / raw - 1, "reason": reason + note}


def main():
    p = argparse.ArgumentParser()
    p.add_argument("folders", nargs="+")
    p.add_argument("--delay", type=float, default=60)
    p.add_argument("--fee", type=float, default=0.01)
    p.add_argument("--exits", choices=["hold", "playbook", "parts"], default="hold")
    p.add_argument("--max-age", type=float, default=120)
    p.add_argument("--size-sol", type=float, default=0.1634)
    p.add_argument("--sol-usd", type=float, default=180)
    p.add_argument("--no-long-hold", dest="long_hold", action="store_false")
    p.add_argument("--quiet-is-loss", action="store_true")
    p.add_argument("--list", action="store_true")
    a = p.parse_args()
    rows = [r for r in (run(t, a) for t in load(a.folders)) if r]
    if not rows:
        print("no coin was recorded young enough to buy")
        return
    rows.sort(key=lambda r: r["ret"])
    if a.list:
        for r in rows:
            print(f"{r['name'][:24]:24} age {r['age']:4.0f}s {100 * r['ret']:+7.1f}% peak {100 * r['peak']:+7.1f}%  {r['reason']}")
    n, won = len(rows), sum(r["ret"] > 0 for r in rows)
    print(f"{n} trades, {won} won ({100 * won / n:.0f}%), {100 * statistics.mean(r['ret'] for r in rows):+.1f}% a trade "
          f"(median {100 * statistics.median(r['ret'] for r in rows):+.1f}%), "
          f"{sum(r['ret'] for r in rows) * a.size_sol:+.3f} SOL at {a.size_sol} SOL a trade")


main()
