// The only file that talks to J7 Tracker (docs.j7tracker.io, read 2026-12-24).
//
// It can do two things: renew its own login, and listen to the post feed.
// J7's login also opens its trading calls and has no read-only version, so
// the limits are kept here: fixed addresses, and `send` lets through nothing
// but the three messages the feed needs. Nothing that buys, sells, creates or
// submits exists in this app.

export const FEEDS = ["https://nyc.j7tracker.io", "https://dfw.j7tracker.io"];
export const LOGIN = "https://core.j7tracker.io/api/auth/refresh";
const PATH = "/socket.io/?EIO=4&transport=websocket";
const COOKIE = "__Host-j7_rt";

const RENEW_EARLY_MS = 6 * 3_600_000; // half of a token's 12 hours
const RETRY_MS = 60_000;
const SILENT_MS = 75_000; // J7 pings every 30 s
const BUSY_MS = 5 * 60_000; // "Too many connections"
const REFUSED_MS = 30 * 60_000; // a brand new token was refused

// Accepts the bare value, or "__Host-j7_rt=value; …" as browsers copy it.
export function cleanLogin(v) {
  const s = String(v || "").trim();
  const t = s.match(/(?:^|[;\s])__Host-j7_rt=([^;\s]+)/)?.[1] ?? s;
  return /^[^\s;,]+$/.test(t) ? t : "";
}

// The login J7 gives a browser is one cookie. It changes on every renewal and
// an old one ends the session, so the newest must be stored before use.
export async function renew(login, fetcher) {
  const res = await fetcher(LOGIN, {
    method: "POST",
    redirect: "manual",
    headers: {
      // J7's docs ask scripts to send exactly these.
      Origin: "https://j7tracker.io",
      "X-J7-Auth": "1",
      Cookie: `${COOKIE}=${login}`,
    },
  });
  if (res.status === 401) return { ended: true };
  if (!res.ok) throw new Error(`J7 login error ${res.status}`);
  const body = await res.json();
  if (!body?.token) throw new Error("J7 login error: no token");
  const next = res.headers
    .getSetCookie()
    .map((c) => c.match(new RegExp(`^${COOKIE}=([^;]+)`))?.[1])
    .find(Boolean);
  return {
    token: body.token,
    until: Number(body.expiresAt) || null,
    login: next || login,
  };
}

const why = (msg) => {
  const m = String(msg || "").toLowerCase();
  if (/disabled/.test(m)) return "disabled";
  if (/too.?many/.test(m)) return "too_many";
  if (/invalid|unknown.?user|session/.test(m)) return "bad_token";
  return "down";
};

// deps: { open(url) -> Promise<{ send, close, onmessage, onclose }>, fetcher,
// store: { get(), set(record) }, posts, now() }
// The stored record: { secret, login, stopped }. `secret` marks which typed-in
// login the renewed one came from, so typing a new one takes over.
export class J7 {
  constructor(deps) {
    Object.assign(this, deps);
    this.now ||= () => Date.now();
    this.state = "connecting";
    this.token = null;
    this.until = null;
    this.renewAt = 0;
    this.nextTry = 0;
    this.host = 0;
    this.sock = null;
    this.heardAt = 0; // any message
    this.gotPost = false; // since this connection opened
  }

  status() {
    return {
      state: this.state === "open" && this.gotPost ? "live" : this.state,
      until: this.until,
      lastAt: this.posts.lastAt || null,
    };
  }

  drop(state) {
    const s = this.sock;
    this.sock = null;
    this.gotPost = false;
    this.state = state;
    if (s) {
      s.onmessage = s.onclose = null;
      try {
        s.close();
      } catch {
        /* already closed */
      }
    }
  }

  // The kill switch: no connection and no login renewals until start().
  async stop() {
    const r = (await this.store.get()) || {};
    await this.store.set({ ...r, stopped: true });
    this.drop("stopped");
    this.token = null;
    this.until = null;
    this.posts.clear();
  }
  async start() {
    const r = (await this.store.get()) || {};
    await this.store.set({ ...r, stopped: false });
    this.nextTry = 0;
    this.state = "connecting";
  }

  // Called every half minute: does whatever is due, one call at a time.
  tick(secret) {
    this.running ||= this.step(secret).finally(() => (this.running = null));
    return this.running;
  }

  async step(typed) {
    const secret = cleanLogin(typed);
    const now = this.now();
    let r = (await this.store.get()) || {};
    if (r.stopped) return this.drop("stopped");
    if (!secret) return this.drop("setup");
    const mark = await fingerprint(secret);
    if (r.secret !== mark) {
      r = { secret: mark, login: secret, ended: false };
      await this.store.set(r);
      this.token = null;
      this.nextTry = 0;
      this.state = "connecting";
    }
    if (r.ended) return this.drop("login_ended");
    if (this.sock && now - this.heardAt > SILENT_MS) this.drop("down");
    if (now < this.nextTry) return;
    if (!this.token || now >= this.renewAt) {
      const ok = await this.login(r, now);
      if (!ok) return;
    }
    if (!this.sock && this.state !== "disabled") await this.connect();
  }

  async login(r, now) {
    let got;
    try {
      got = await renew(r.login, this.fetcher);
    } catch {
      this.nextTry = now + RETRY_MS;
      // Keep listening while the present token still counts.
      if (this.token && now < (this.until ?? 0)) return false;
      this.token = null;
      this.drop("down");
      return false;
    }
    // Stop may have been pressed while J7 was answering.
    const cur = (await this.store.get()) || {};
    if (got.ended) {
      await this.store.set({ ...cur, login: null, ended: true });
      this.token = null;
      this.until = null;
      this.drop(cur.stopped ? "stopped" : "login_ended");
      return false;
    }
    await this.store.set({ ...cur, login: got.login });
    if (cur.stopped) return false;
    this.token = got.token;
    this.renewedAt = now;
    this.until = got.until ?? now + 12 * 3_600_000;
    this.renewAt = Math.max(now + RETRY_MS, this.until - RENEW_EARLY_MS);
    return true;
  }

  async connect() {
    this.state = "connecting";
    const url = FEEDS[this.host++ % FEEDS.length] + PATH;
    let sock;
    try {
      sock = await this.open(url);
    } catch {
      return this.failed("down");
    }
    if (((await this.store.get()) || {}).stopped) return sock.close();
    this.sock = sock;
    this.heardAt = this.now();
    this.gotPost = false;
    sock.onclose = () => this.sock === sock && this.failed("down");
    sock.onmessage = (data) => this.sock === sock && this.read(data);
  }

  failed(kind) {
    const now = this.now();
    this.nextTry = now + (kind === "too_many" ? BUSY_MS : RETRY_MS / 2);
    if (kind === "bad_token") {
      // Renew it and try again, but don't keep renewing one J7 won't take.
      const fresh = now - this.renewedAt < REFUSED_MS;
      if (fresh) this.nextTry = now + REFUSED_MS;
      this.token = null;
      kind = fresh ? "refused" : "down";
    }
    this.drop(kind);
    if (kind === "disabled") this.nextTry = Infinity;
  }

  // Everything this app can say on the feed.
  send(kind) {
    const text = {
      pong: () => "3",
      hello: () => `40${JSON.stringify({ token: this.token })}`,
      join: () => `42${JSON.stringify(["user_connected", this.token])}`,
    }[kind]();
    this.sock?.send(text);
  }

  // Socket.IO v4 over a plain socket: "0" open, "2" ping, "40" joined, "44"
  // refused, "42[name, data]" an event.
  read(data) {
    if (typeof data !== "string") return;
    this.heardAt = this.now();
    if (data[0] === "0") return this.send("hello");
    if (data[0] === "2") return this.send("pong");
    if (data[0] === "1" || data.startsWith("41")) return this.failed("down");
    let body;
    try {
      body = JSON.parse(data.slice(2) || "null");
    } catch {
      return;
    }
    if (data.startsWith("44")) return this.failed(why(body?.message));
    if (data.startsWith("40")) {
      this.state = "open";
      return this.send("join");
    }
    if (data.startsWith("42") && Array.isArray(body))
      this.event(body[0], body[1]);
  }

  event(name, d) {
    const now = this.now();
    const add = (p) => {
      if (this.posts.add(p, now)) this.gotPost = true;
    };
    if (name === "initialTweets") for (const p of [d].flat()) add(p);
    else if (name === "tweet" || name === "tweet_update") add(d);
    else if (name === "external_message")
      if (/DELETION/.test(d?.type)) this.posts.remove(d.id);
      else add(d);
    else if (name === "tweet_deleted") this.posts.remove(d?.id);
    else if (name === "token_meta") this.posts.link(d?.id, d?.mint, now);
    else if (name === "auth_error") this.failed(why(d?.error));
  }
}

async function fingerprint(secret) {
  const h = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`pwe-j7:${secret}`),
  );
  return [...new Uint8Array(h)]
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
