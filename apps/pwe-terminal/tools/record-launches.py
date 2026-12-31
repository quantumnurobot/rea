#!/usr/bin/env python3
"""Records brand-new pump.fun launches from their first seconds, for replaying
🏁 Begin on real launches.  python3 tools/record-launches.py <out folder> <minutes>

record-trades.py picks 14 listed coins an hour, so few of them are caught in
their first 2 minutes, where Begin buys. This one starts from the launch
itself: PumpPortal's free websocket announces every new pump.fun coin as it is
created (no key needed for new launches), and launches are picked at random as
they arrive, before anyone knows how they will do. Each one is then followed
for FOLLOW_S seconds through GeckoTerminal's public trades (300 per request),
like record-trades.py, inside the same free limit: one request every GAP s.
PumpPortal's migration events say when a coin leaves its bonding curve, so a
coin that stops trading on the curve because it graduated is not mistaken for
a dead one: its new pool is looked up and followed.

Data only: nothing is traded, signed or sent, and no key is used.

<out>/<start>.jsonl.gz, one JSON line each, readable like record-trades.py's:
  {"coin", "at", "token", "name", "born", "dev", "dev_sol", "mc_sol", "liq": 0,
   "pool": null, "src": "pumpportal"}          a launch, when PumpPortal said so
  {"pool": coin, "at", "id", "dex"}            the pool its trades are read from
  [coin, time, price, usd, 1 buy / 0 sell]     coin = number in this file
  {"gap", "from", "to"}                        trades missed in between
  {"migrated": coin, "at"}                     it left the bonding curve
  {"end": coin, "at", "why"}                   no longer followed
"""
import base64
import datetime
import gzip
import json
import os
import queue
import random
import socket
import ssl
import struct
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://api.geckoterminal.com/api/v2/networks/solana"
PUMP_WS = "wss://pumpportal.fun/api/data"
GAP = 3.4  # seconds between GeckoTerminal requests (its free limit)
FOLLOW_S = 15 * 60  # how long each launch is followed
FIRST_S = 40  # first look, so GeckoTerminal has had time to index it
MAX_OPEN = 25  # launches followed at once
PICK = 0.25  # share of announced launches taken while there is room
MIN_ASK_S, MAX_ASK_S = 12, 120
refused = 0


# ---------- PumpPortal: a small websocket client (standard library only) ----------
class Socket:
    def __init__(self, url):
        u = urllib.parse.urlsplit(url)
        raw = socket.create_connection((u.hostname, u.port or 443), timeout=30)
        self.s = ssl.create_default_context().wrap_socket(raw, server_hostname=u.hostname)
        key = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall(
            (
                f"GET {u.path or '/'} HTTP/1.1\r\nHost: {u.hostname}\r\n"
                "Upgrade: websocket\r\nConnection: Upgrade\r\n"
                f"Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n"
                "User-Agent: launch-recorder\r\n\r\n"
            ).encode()
        )
        head = b""
        while b"\r\n\r\n" not in head:
            chunk = self.s.recv(1)
            if not chunk:
                raise OSError("closed during handshake")
            head += chunk
        if b" 101 " not in head.split(b"\r\n", 1)[0]:
            raise OSError("websocket refused: " + head.split(b"\r\n", 1)[0].decode(errors="replace"))
        self.s.settimeout(90)

    def _exact(self, n):
        out = b""
        while len(out) < n:
            chunk = self.s.recv(n - len(out))
            if not chunk:
                raise OSError("closed")
            out += chunk
        return out

    def send(self, text, op=1):
        data = text.encode() if isinstance(text, str) else text
        mask = os.urandom(4)
        n = len(data)
        head = bytes([0x80 | op])
        if n < 126:
            head += bytes([0x80 | n])
        elif n < 65536:
            head += bytes([0x80 | 126]) + struct.pack(">H", n)
        else:
            head += bytes([0x80 | 127]) + struct.pack(">Q", n)
        self.s.sendall(head + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(data)))

    def recv(self):
        """The next text message, answering pings on the way."""
        parts = b""
        while True:
            b1, b2 = self._exact(2)
            op, n = b1 & 0x0F, b2 & 0x7F
            if n == 126:
                n = struct.unpack(">H", self._exact(2))[0]
            elif n == 127:
                n = struct.unpack(">Q", self._exact(8))[0]
            mask = self._exact(4) if b2 & 0x80 else None
            data = self._exact(n)
            if mask:
                data = bytes(b ^ mask[i % 4] for i, b in enumerate(data))
            if op == 8:
                raise OSError("closed by server")
            if op == 9:
                self.send(data, op=10)
                continue
            if op in (0, 1, 2):
                parts += data
                if b1 & 0x80:
                    return parts.decode(errors="replace")

    def close(self):
        try:
            self.s.close()
        except OSError:
            pass


def listen(events, stop):
    """PumpPortal's new launches and migrations, into the events queue."""
    wait = 2
    while not stop.is_set():
        ws = None
        try:
            ws = Socket(PUMP_WS)
            ws.send(json.dumps({"method": "subscribeNewToken"}))
            ws.send(json.dumps({"method": "subscribeMigration"}))
            wait = 2
            while not stop.is_set():
                try:
                    m = json.loads(ws.recv())
                except ValueError:
                    continue
                if isinstance(m, dict) and m.get("mint"):
                    events.put((time.time(), m))
        except OSError as e:
            print(f"PumpPortal: {e}; again in {wait}s", flush=True)
        finally:
            if ws:
                ws.close()
        stop.wait(wait)
        wait = min(wait * 2, 60)


# ---------- GeckoTerminal ----------
def get(path):
    global refused
    for wait in (6, 15, 30):
        time.sleep(GAP)
        try:
            req = urllib.request.Request(
                f"{API}/{path}",
                headers={"accept": "application/json", "user-agent": "launch-recorder"},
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


def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def find_pool(mint, after_migration=False):
    """The pool to read a launch's trades from: the bonding curve at first,
    the newest other pool after a migration."""
    rows = get(f"tokens/{mint}/pools?page=1")
    if not rows:
        return None
    def dex(p):
        return ((p.get("relationships") or {}).get("dex") or {}).get("data", {}).get("id", "")
    if after_migration:
        rows = [p for p in rows if "pump-fun" != dex(p)] or rows
        rows.sort(key=lambda p: p["attributes"].get("pool_created_at") or "", reverse=True)
    else:
        rows.sort(key=lambda p: ("pump" not in dex(p), p["attributes"].get("pool_created_at") or ""))
    p = rows[0]
    return {"id": p["attributes"]["address"], "dex": dex(p)}


# ---------- one recording file ----------
def run(out, end, events):
    start = int(time.time())
    name = os.path.join(out, f"{start}.jsonl.gz")
    coins = []  # every launch picked in this file
    kept = missed = 0
    with gzip.open(name + ".part", "wt") as f:
        put = lambda x: f.write(json.dumps(x, separators=(",", ":")) + "\n")
        by_mint = {}
        while time.time() < end or any(c["open"] for c in coins):
            # New launches and migrations that came in.
            while True:
                try:
                    seen, m = events.get_nowait()
                except queue.Empty:
                    break
                kind = m.get("txType")
                c = by_mint.get(m["mint"])
                if kind == "migrate" or (c and m.get("pool") not in (None, "pump")):
                    if c and c["open"] and not c["migrated"]:
                        c["migrated"] = True
                        c["pool"] = None  # look up its new pool
                        c["next"] = seen + 20
                        put({"migrated": c["i"], "at": int(seen)})
                    continue
                if kind != "create" or c or time.time() >= end:
                    continue
                if sum(x["open"] for x in coins) >= MAX_OPEN or random.random() > PICK:
                    continue
                c = {
                    "i": len(coins), "mint": m["mint"], "born": seen, "pool": None,
                    "open": True, "migrated": False, "next": seen + FIRST_S,
                    "last": 0, "seen": set(), "tries": 0,
                }
                coins.append(c)
                by_mint[c["mint"]] = c
                put({
                    "coin": c["i"], "at": int(seen), "token": c["mint"],
                    "name": f"{m.get('symbol') or m.get('name') or '?'} / SOL",
                    "born": datetime.datetime.fromtimestamp(seen, datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                    "dev": m.get("traderPublicKey"), "dev_sol": num(m.get("solAmount")),
                    "mc_sol": num(m.get("marketCapSol")), "liq": 0, "pool": None,
                    "src": "pumpportal",
                })
            open_ = [c for c in coins if c["open"]]
            if not open_:
                time.sleep(1)
                continue
            c = min(open_, key=lambda x: x["next"])
            now = time.time()
            if c["next"] > now:
                time.sleep(min(1, c["next"] - now))
                continue
            if now - c["born"] > FOLLOW_S + 60:  # one last read is done below
                c["open"] = False
                put({"end": c["i"], "at": int(now), "why": "followed long enough"})
                continue
            if not c["pool"]:
                p = find_pool(c["mint"], c["migrated"])
                c["tries"] += 1
                if p:
                    c["pool"] = p["id"]
                    put({"pool": c["i"], "at": int(time.time()), **p})
                elif c["tries"] >= 6:
                    c["open"] = False
                    put({"end": c["i"], "at": int(time.time()), "why": "GeckoTerminal never listed it"})
                else:
                    c["next"] = time.time() + 30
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
                buy = a["to_token_address"] == c["mint"]
                px = float(a["price_to_in_usd" if buy else "price_from_in_usd"] or 0)
                if px > 0:
                    new.append([c["i"], stamp(a["block_timestamp"]), px, round(float(a["volume_in_usd"] or 0), 2), int(buy)])
            new.sort(key=lambda t: t[1])
            if c["last"] and rows and len(new) >= len(rows):
                put({"gap": c["i"], "from": c["last"], "to": new[0][1] if new else int(now)})
                missed += 1
            for t in new:
                put(t)
            kept += len(new)
            c["seen"] |= {r["id"] for r in rows}
            if new:
                c["last"] = max(c["last"], new[-1][1])
            if now - c["born"] > FOLLOW_S:
                c["open"] = False
                put({"end": c["i"], "at": int(now), "why": "followed long enough"})
                continue
            times = sorted(stamp(r["attributes"]["block_timestamp"]) for r in rows)
            # Ask again when about 200 new trades should be in.
            per = (now - times[0]) / len(times) if times else 60
            c["next"] = now + min(MAX_ASK_S, max(MIN_ASK_S, 200 * per))
    os.replace(name + ".part", name)
    print(f"{start}: {len(coins)} launches, {kept} trades, {missed} gaps, {refused} refusals so far", flush=True)


def main():
    out, minutes = sys.argv[1], float(sys.argv[2])
    os.makedirs(out, exist_ok=True)
    stop_at = time.time() + minutes * 60
    events = queue.Queue()
    stop = threading.Event()
    threading.Thread(target=listen, args=(events, stop), daemon=True).start()
    try:
        # One file an hour; launches still followed at the hour's end finish
        # in that file, so the next one starts up to FOLLOW_S later.
        while time.time() < stop_at - FOLLOW_S - 120:
            run(out, min(stop_at - FOLLOW_S - 60, time.time() + 3600), events)
    finally:
        stop.set()


main()
