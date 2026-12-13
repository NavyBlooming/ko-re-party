import { DurableObject } from "cloudflare:workers";
import PAGE from "./page.js";

// 買い物リストのチェック状態。1つの部屋（party）に全員がつながる
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS checks (id TEXT PRIMARY KEY, done INTEGER NOT NULL)");
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS qty (id TEXT PRIMARY KEY, n INTEGER NOT NULL)");
  }
  all() {
    const o = {};
    for (const r of this.ctx.storage.sql.exec("SELECT id, done FROM checks")) o[r.id] = !!r.done;
    return o;
  }
  allQty() {
    const o = {};
    for (const r of this.ctx.storage.sql.exec("SELECT id, n FROM qty")) o[r.id] = r.n;
    return o;
  }
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.send(JSON.stringify({ t: "all", checks: this.all(), qty: this.allQty() }));
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, msg) {
    if (typeof msg !== "string" || msg.length > 200) return;
    let m;
    try { m = JSON.parse(msg); } catch { return; }
    if (m.t === "qty") {
      if (typeof m.id !== "string" || !/^[a-z0-9_-]{1,32}$/.test(m.id)) return;
      if (!Number.isInteger(m.n) || m.n < 0 || m.n > 20) return;
      this.ctx.storage.sql.exec(
        "INSERT INTO qty (id, n) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET n = excluded.n",
        m.id, m.n);
      const out = JSON.stringify({ t: "qty", id: m.id, n: m.n });
      for (const w of this.ctx.getWebSockets()) { try { w.send(out); } catch {} }
      return;
    }
    if (typeof m.id !== "string" || !/^[a-z0-9_-]{1,32}$/.test(m.id) || typeof m.done !== "boolean") return;
    const n = this.ctx.storage.sql.exec("SELECT COUNT(*) AS n FROM checks").one().n;
    if (n >= 200 && !(m.id in this.all())) return;
    this.ctx.storage.sql.exec(
      "INSERT INTO checks (id, done) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET done = excluded.done",
      m.id, m.done ? 1 : 0);
    const out = JSON.stringify({ t: "set", id: m.id, done: m.done });
    for (const w of this.ctx.getWebSockets()) { try { w.send(out); } catch {} }
  }
  webSocketClose(ws, code) {
    try { ws.close(code, ""); } catch {}
  }
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    // 合言葉は置かない。前に配った /<文字列> の URL も同じページになる
    if (url.pathname === "/ws" || url.pathname.endsWith("/ws")) {
      if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected WebSocket", { status: 426 });
      return env.ROOM.getByName("party").fetch(req);
    }
    return new Response(PAGE, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
  },
};
