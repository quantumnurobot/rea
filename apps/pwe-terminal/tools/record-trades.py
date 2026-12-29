#!/usr/bin/env python3
"""Records real Solana trades second by second, for replaying the terminal's
rules on 2-second candles.  python3 tools/record-trades.py <out folder> <minutes>

Each hour it picks COINS coins at random from GeckoTerminal's lists, so none is
chosen with hindsight, and reads their latest trades (300 per request). Busy
coins are asked more often. One request every GAP seconds keeps it inside the
free limit; it waits longer after a refusal.

<out>/<start>.jsonl.gz, one JSON line each:
  {"coin", "at", "name", "born", "h1", "liq"}   picked at this time
  [coin, time, price, usd, 1 buy / 0 sell]      coin = number in this file
  {"gap", "from", "to"}                         trades missed in between
"""
import datetime
import gzip
import json
import os
import random
import sys
import time
import urllib.error
import urllib.request

API = "https://api.geckoterminal.com/api/v2/networks/solana"
LISTS = ["trending_pools?duration=5m", "trending_pools?duration=1h", "new_pools", "pools"]
COINS = 14
GAP = 3.4
MIN_H1 = 4500  # USD traded in the last hour
STABLE = {"SOL", "USDC", "USDT", "WETH", "CBBTC", "WBTC", "JITOSOL", "USD1", "PYUSD"}
refused = 0


def get(path):
    global refused
    for wait in (6, 15, 30):
        time.sleep(GAP)
        try:
            req = urllib.request.Request(
                f"{API}/{path}",
                headers={"accept": "application/json", "user-agent": "trade-recorder"},
            )
            with urllib.request.urlopen(req, timeout=20) as r:
                return json.load(r).get("data") or []
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return []
            refused += e.code == 429
        except (OSError, ValueError):
            pass
        time.sleep(wait)
    return None


def stamp(text):
    return int(datetime.datetime.fromisoformat(text.replace("Z", "+00:00")).timestamp())


def pick():
    found = {}
    for path in LISTS:
        for p in get(path) or []:
            a = p["attributes"]
            h1 = float((a.get("volume_usd") or {}).get("h1") or 0)
            if h1 < MIN_H1 or a["name"].split(" / ")[0].upper() in STABLE:
                continue
            found[a["address"]] = {
                "pool": a["address"],
                "token": p["relationships"]["base_token"]["data"]["id"].split("_", 1)[1],
                "name": a["name"],
                "born": a.get("pool_created_at"),
                "h1": round(h1),
                "liq": round(float(a.get("reserve_in_usd") or 0)),
            }
    coins = sorted(found.values(), key=lambda c: c["pool"])
    return random.sample(coins, min(COINS, len(coins)))


def hour(out, end):
    coins = pick()
    if not coins:
        return time.sleep(60)
    start = int(time.time())
    name = os.path.join(out, f"{start}.jsonl.gz")
    kept = missed = 0
    with gzip.open(name + ".part", "wt") as f:
        put = lambda x: f.write(json.dumps(x, separators=(",", ":")) + "\n")
        for i, c in enumerate(coins):
            put({"coin": i, "at": start, **c})
            c.update(next=0, last=0, seen=set())
        while time.time() < end:
            i = min(range(len(coins)), key=lambda k: coins[k]["next"])
            c = coins[i]
            if c["next"] > time.time():
                time.sleep(min(2, c["next"] - time.time()))
                continue
            rows = get(f"pools/{c['pool']}/trades")
            now = time.time()
            if rows is None:
                c["next"] = now + 60
                continue
            new = []
            for r in rows:
                if r["id"] in c["seen"]:
                    continue
                a = r["attributes"]
                buy = a["to_token_address"] == c["token"]
                px = float(a["price_to_in_usd" if buy else "price_from_in_usd"] or 0)
                if px > 0:
                    new.append([i, stamp(a["block_timestamp"]), px, round(float(a["volume_in_usd"] or 0), 2), int(buy)])
            new.sort(key=lambda t: t[1])
            if c["last"] and rows and len(new) >= len(rows):
                put({"gap": i, "from": c["last"], "to": new[0][1] if new else int(now)})
                missed += 1
            for t in new:
                put(t)
            kept += len(new)
            c["seen"] = {r["id"] for r in rows}
            if new:
                c["last"] = max(c["last"], new[-1][1])
            times = sorted(stamp(r["attributes"]["block_timestamp"]) for r in rows)
            # Ask again when about 200 new trades should be in.
            per = (now - times[0]) / len(times) if times else 60
            c["next"] = now + min(300, max(12, 200 * per))
    os.replace(name + ".part", name)
    print(f"{start}: {len(coins)} coins, {kept} trades, {missed} gaps, {refused} refusals so far", flush=True)


def main():
    out, minutes = sys.argv[1], float(sys.argv[2])
    os.makedirs(out, exist_ok=True)
    stop = time.time() + minutes * 60
    while time.time() < stop - 60:
        hour(out, min(stop, time.time() + 3600))


main()
