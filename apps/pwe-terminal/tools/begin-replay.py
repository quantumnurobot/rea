#!/usr/bin/env python3
"""Replays 🏁 Begin's buy and sell rules on recorded real Solana trades.
python3 -I tools/begin-replay.py <folder> [<folder> ...] [--entry begin|prove]
    [--exits hold|playbook|parts] [--stop 0.4] [--size-sol 0.1634] [--no-long-hold]
    [--quiet-is-loss] [--list]   (python3 tools/begin-replay.py -h lists every setting)

Folders hold record-trades.py files (pwe-recordings branch) or record-launches.py
files (pwe-launches branch); both kinds can be mixed. Data only: nothing trades.

The rules, from js/agents.js, js/main.js, js/holdgain.js and js/guardrail.js:
  buy (--entry begin)   a coin at most --max-age seconds old (Begin: 2 minutes),
           seen --delay seconds after its birth, $3,000+ liquidity or a
           pump.fun coin, one try each, filled 2 s later at the next real trade.
  buy (--entry prove)   🏁 Begin, later: the coin proves itself first. It is
           --prove-min to --prove-max seconds old, at least --prove-trades
           trades in the last minute with --prove-buyers of them buys, within
           --prove-pullback of its best price so far and higher than a minute
           ago, and it passes the rug check. The first moment all of that holds
           is the entry, once per coin; the targets are measured from it.
  rug check (on with prove, --no-rug-check turns it off): no pool drain seen
           (zero-dollar prints far off the price), no 10-second fall of half or
           more, sells at most --rug-max-sells of the last 2 minutes' dollars,
           at least --rug-min-vol dollars traded in the last 5 minutes, and a dev
           buy of at most --rug-max-dev-sol SOL where the recording has it. The
           recordings can't show liquidity locks, mint or freeze authority, or
           holders, so those checks still need on-chain data.
  before TP1   stop loss --stop (Begin: -40%), time limit 10 minutes.
  hold     (Hold the gain, on by default) TP1 +50%, TP2 +100%, TP3 +150%,
           TP4 +243.75%; after each the stop gives back 40/30/20/12% of the
           best gain, never under break even / TP1 / TP2; long hold up to 30
           minutes while the price is over the buy and buyers make 45%+ of the
           last minute's trades.
  playbook take profit +150%, 25% drawdown after +100%, -40%, 10 minutes.
  parts    sell half at +50%, half the rest at +100%, the rest at +150%;
           break even after TP1, then TP1, then TP2.
  costs    every buy and every sell pays: the swap fee (pump.fun coins
           --pump-fee, 1.25% on the bonding curve and on new PumpSwap pools;
           others --dex-fee), price impact (the trade against the pool's SOL
           side: --pump-depth-sol for a pump.fun coin, half the recorded
           liquidity otherwise), --extra-slip, and the network fee (5,000
           lamports base plus --priority-sol priority fee and tip), besides the
           real price move during the 2 s fill delay.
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
BASE_FEE_SOL = 0.000005  # 5,000 lamports a signature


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
                                 liq=x.get("liq") or 0, dev_sol=x.get("dev_sol"))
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
        # When pool-drain prints first showed up, for the rug check before a buy.
        t["drain_at"] = None
        for x in raw:
            if x[2] == 0 and real:
                i = first_at(real, x[0])
                ref = real[i - 1][1] if i else real[0][1]
                if not (1 / 3 <= x[1] / ref <= 3):
                    t["drain_at"] = x[0]
                    break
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


def window(tr, i, secs):
    t = tr[i][0]
    k = i
    while k > 0 and t - tr[k - 1][0] <= secs:
        k -= 1
    return tr[k:i + 1]


def rug_why(t, tr, i, a):
    """Why the rug check stops a buy at trade i, or ''."""
    now = tr[i][0]
    if t["drain_at"] is not None and t["drain_at"] <= now:
        return "pool drained"
    if a.rug_max_dev_sol is not None and (t.get("dev_sol") or 0) > a.rug_max_dev_sol:
        return "big dev buy"
    last2 = window(tr, i, 120)
    vol = sum(x[2] for x in last2)
    if vol > 0 and sum(x[2] for x in last2 if not x[3]) / vol > a.rug_max_sells:
        return "sellers lead"
    if sum(x[2] for x in window(tr, i, 300)) < a.rug_min_vol:
        return "too little volume"
    return ""


def crash_at(t):
    """When the coin first fell by half or more within 10 seconds, or None."""
    if "crash_at" not in t:
        tr, t["crash_at"] = t["trades"], None
        top = collections.deque()  # (time, price), prices falling from the left
        for x in tr:
            while top and x[0] - top[0][0] > 10:
                top.popleft()
            while top and top[-1][1] <= x[1]:
                top.pop()
            top.append((x[0], x[1]))
            if x[1] <= 0.5 * top[0][1]:
                t["crash_at"] = x[0]
                break
    return t["crash_at"]


def crashed(t, tr, i):
    c = crash_at(t)
    return c is not None and c <= tr[i][0]


def proven(t, tr, born, a):
    """The first trade where the coin has proved itself, or None."""
    best = 0.0
    for i, x in enumerate(tr):
        best = max(best, x[1])
        age = x[0] - born
        if age < a.prove_min:
            continue
        if age > a.prove_max:
            return None
        last = window(tr, i, 60)
        if len(last) < a.prove_trades or sum(y[3] for y in last) / len(last) < a.prove_buyers:
            continue
        if x[1] < best * (1 - a.prove_pullback):
            continue
        ago = first_at(tr, x[0] - 60)
        if ago is None or not x[1] > tr[ago][1]:
            continue
        if a.rug_check:
            if crashed(t, tr, i):
                return None  # it already fell by half in seconds: never bought
            if rug_why(t, tr, i, a):
                continue
        return i
    return None


def side_cost(t, a):
    """What one buy or one sell costs, as a share of the trade."""
    pump = t["token"].endswith("pump")
    fee = a.pump_fee if pump else a.dex_fee
    depth_sol = a.pump_depth_sol if pump or not t["liq"] else t["liq"] / 2 / a.sol_usd
    impact = a.size_sol / (depth_sol + a.size_sol)
    network = (BASE_FEE_SOL + a.priority_sol) / a.size_sol
    return fee + impact + a.extra_slip + network


def run(t, a):
    tr, born = t["trades"], t["born"]
    if not tr or born is None:
        return None
    if not t["token"].endswith("pump") and t["liq"] < 3000:
        return None
    if a.entry == "prove":
        i = proven(t, tr, born, a)
        if i is None:
            return None
    else:
        i = first_at(tr, born + a.delay)
        if i is None or tr[i][0] - born > a.max_age:
            return None
        if a.rug_check and (crashed(t, tr, i) or rug_why(t, tr, i, a)):
            return None
    j = first_at(tr, tr[i][0] + 2, i)
    if j is None:
        return None
    raw = tr[j][1]
    cost = side_cost(t, a)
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
            elif px <= raw * (1 - a.stop):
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
                got += left * share * fpx / raw * (1 - cost)
                left -= left * share
                hit += 1
            if left <= 1e-9:
                reason = "all targets"
                break
            if px <= max(raw * (1 - a.stop), [0, raw, tps[0], tps[1]][hit]):
                trig = "stop"
            elif peak >= raw * 2 and px <= peak * 0.75:
                trig = "drawdown"
            elif tt - t_open >= 600:
                trig = "time limit"
        else:
            r = sum(1 for x in tps if peak >= x)
            if r == 0:
                if px <= raw * (1 - a.stop):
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
    got += left * px / raw * (1 - cost)
    note = " (liquidity pulled)" if lost and t["lp_pull"] else " (went quiet)" if quiet else ""
    if quiet and t["migrated"]:
        note += " (migrated)"
    return {"name": t["name"], "age": tr[j][0] - born, "ret": got / (1 + cost) - 1,
            "peak": peak / raw - 1, "reason": reason + note}


def main():
    p = argparse.ArgumentParser()
    p.add_argument("folders", nargs="+")
    p.add_argument("--entry", choices=["begin", "prove"], default="begin",
                   help="begin: the 2-minute snipe; prove: enter once the coin proves itself")
    p.add_argument("--delay", type=float, default=60, help="begin: seconds before a launch is seen")
    p.add_argument("--max-age", type=float, default=120, help="begin: oldest coin it buys, seconds")
    p.add_argument("--prove-min", type=float, default=300, help="prove: youngest coin it buys, seconds")
    p.add_argument("--prove-max", type=float, default=1800, help="prove: oldest coin it buys, seconds")
    p.add_argument("--prove-trades", type=int, default=10, help="prove: trades in the last minute")
    p.add_argument("--prove-buyers", type=float, default=0.5, help="prove: share of them that are buys")
    p.add_argument("--prove-pullback", type=float, default=0.3, help="prove: most it may be under its best price")
    p.add_argument("--rug-check", dest="rug_check", action="store_true", default=None)
    p.add_argument("--no-rug-check", dest="rug_check", action="store_false")
    p.add_argument("--rug-max-sells", type=float, default=0.6, help="share of the last 2 minutes' dollars")
    p.add_argument("--rug-min-vol", type=float, default=2000, help="dollars traded in the last 5 minutes")
    p.add_argument("--rug-max-dev-sol", type=float, default=2.0, help="dev buy at launch, SOL")
    p.add_argument("--exits", choices=["hold", "playbook", "parts"], default="hold")
    p.add_argument("--stop", type=float, default=0.4, help="stop loss before TP1 (Begin: 0.4 = -40%%)")
    p.add_argument("--pump-fee", type=float, default=0.0125, help="pump.fun swap fee a side")
    p.add_argument("--dex-fee", type=float, default=0.0025, help="other pools' swap fee a side")
    p.add_argument("--pump-depth-sol", type=float, default=30, help="SOL side of a pump.fun pool, for price impact")
    p.add_argument("--priority-sol", type=float, default=0.0005, help="priority fee and tip a trade, SOL")
    p.add_argument("--extra-slip", type=float, default=0.0, help="more slippage a side")
    p.add_argument("--size-sol", type=float, default=0.1634)
    p.add_argument("--sol-usd", type=float, default=180)
    p.add_argument("--no-long-hold", dest="long_hold", action="store_false")
    p.add_argument("--quiet-is-loss", action="store_true")
    p.add_argument("--list", action="store_true")
    a = p.parse_args()
    if a.rug_check is None:
        a.rug_check = a.entry == "prove"
    rows = [r for r in (run(t, a) for t in load(a.folders)) if r]
    if not rows:
        print("no recorded coin met the buy rules")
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
