// Bellek içi sahte Supabase istemcisi.
//
// Panel kodu gerçek `@supabase/supabase-js` API'siyle yazıldı; bu dosya aynı
// yüzeyi (from/select/filtre zinciri, rpc, functions.invoke, auth, realtime
// kanalları) taklit eder ve cevapları src/mock/areas/* altındaki demo
// verisinden üretir. Hiçbir ağ isteği yapılmaz.
import { uuid, MockError } from "./util";
import { ADMIN } from "./customers";

const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
const latency = () => sleep(90 + Math.random() * 220);
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

// ---------------------------------------------------------------- filtreler

function getPath(row, col) {
  // "value->>key", "meta->a->>b" gibi JSON yollarını destekle.
  if (!col.includes("->")) return row?.[col];
  const parts = col.split(/->>?/);
  let v = row?.[parts[0]];
  for (const p of parts.slice(1)) {
    if (v == null) return undefined;
    if (typeof v === "string") {
      try { v = JSON.parse(v); } catch { return undefined; }
    }
    v = v[p.replace(/^'|'$/g, "")];
  }
  return col.includes("->>") && v != null && typeof v !== "string" ? String(v) : v;
}

const norm = (v) => {
  if (v === "null") return null;
  if (v === "true") return true;
  if (v === "false") return false;
  return v;
};

function cmp(a, b) {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  const na = Number(a), nb = Number(b);
  if (typeof a === "number" || (typeof a === "string" && typeof b === "number")) {
    if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
  }
  if (typeof a === "boolean" || typeof b === "boolean") return Number(a) - Number(b);
  return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
}

function likeToRegex(pattern, flags) {
  const esc = String(pattern).replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/[%*]/g, ".*").replace(/_/g, ".");
  return new RegExp(`^${esc}$`, flags);
}

function parseList(v) {
  if (Array.isArray(v)) return v;
  const s = String(v).trim().replace(/^\(|\)$/g, "");
  if (!s) return [];
  return s.split(",").map((x) => norm(x.trim().replace(/^"|"$/g, "")));
}

function parseArrayLit(v) {
  if (Array.isArray(v)) return v;
  if (typeof v === "string") {
    const s = v.trim();
    if (s.startsWith("{")) return s.slice(1, -1).split(",").map((x) => x.trim().replace(/^"|"$/g, "")).filter(Boolean);
    if (s.startsWith("[")) { try { return JSON.parse(s); } catch { /* */ } }
  }
  return v;
}

function test(rowVal, op, val) {
  switch (op) {
    case "eq": return val === null ? rowVal == null : rowVal === val || String(rowVal) === String(val);
    case "neq": return !(rowVal === val || String(rowVal) === String(val));
    case "gt": return rowVal != null && cmp(rowVal, val) > 0;
    case "gte": return rowVal != null && cmp(rowVal, val) >= 0;
    case "lt": return rowVal != null && cmp(rowVal, val) < 0;
    case "lte": return rowVal != null && cmp(rowVal, val) <= 0;
    case "like": return rowVal != null && likeToRegex(val).test(String(rowVal));
    case "ilike": return rowVal != null && likeToRegex(val, "i").test(String(rowVal));
    case "is": {
      const v = norm(val);
      if (v === null) return rowVal == null;
      return rowVal === v;
    }
    case "in": return parseList(val).some((x) => x === rowVal || String(x) === String(rowVal));
    case "cs": {
      const want = parseArrayLit(val);
      if (Array.isArray(rowVal)) return (Array.isArray(want) ? want : [want]).every((w) => rowVal.includes(w));
      if (rowVal && typeof rowVal === "object" && want && typeof want === "object")
        return Object.entries(want).every(([k, v]) => JSON.stringify(rowVal[k]) === JSON.stringify(v));
      return false;
    }
    case "cd": {
      const want = parseArrayLit(val);
      return Array.isArray(rowVal) && rowVal.every((x) => want.includes(x));
    }
    case "ov": {
      const want = parseArrayLit(val);
      return Array.isArray(rowVal) && rowVal.some((x) => want.includes(x));
    }
    case "fts": case "plfts": case "phfts": case "wfts":
      return rowVal != null && String(rowVal).toLowerCase().includes(String(val).toLowerCase());
    default:
      return true;
  }
}

/** "a.eq.1,b.ilike.%x%,and(c.gt.2,d.lt.3)" → yüklem */
function parseOr(expr) {
  const parts = [];
  let depth = 0, cur = "";
  for (const ch of expr) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { parts.push(cur); cur = ""; } else cur += ch;
  }
  if (cur) parts.push(cur);
  const preds = parts.map((p) => {
    p = p.trim();
    const m = p.match(/^(and|or)\((.*)\)$/);
    if (m) {
      const inner = parseOr(m[2]);
      return m[1] === "or" ? inner : (row) => inner.all(row);
    }
    const [col, ...rest] = p.split(".");
    let op = rest.shift();
    let negate = false;
    if (op === "not") { negate = true; op = rest.shift(); }
    const val = norm(rest.join("."));
    return (row) => {
      const r = test(getPath(row, col), op, val);
      return negate ? !r : r;
    };
  });
  const any = (row) => preds.some((f) => f(row));
  any.all = (row) => preds.every((f) => f(row));
  return any;
}

// ---------------------------------------------------------------- select / embed

function splitTop(s) {
  const out = [];
  let depth = 0, cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const singular = (t) => t.replace(/ies$/, "y").replace(/s$/, "");

function parseSelect(cols) {
  if (!cols || cols.trim() === "*") return { all: true, embeds: [] };
  const embeds = [];
  for (const part of splitTop(cols)) {
    const m = part.match(/^(?:([\w]+):)?([\w]+)(?:![\w]+)?(?:!inner)?\((.*)\)$/s);
    if (m) embeds.push({ alias: m[1] || m[2], table: m[2], cols: m[3] });
  }
  return { all: true, embeds };
}

function resolveEmbeds(db, table, rows, select) {
  if (!select.embeds.length) return rows;
  return rows.map((row) => {
    const out = { ...row };
    for (const e of select.embeds) {
      if (row[e.alias] !== undefined && row[e.alias] !== null && typeof row[e.alias] === "object") continue;
      const target = db[e.table] || [];
      const fkKeys = [`${e.table}_id`, `${singular(e.table)}_id`, "user_id", "profile_id", "author_id", "customer_id"];
      const fk = fkKeys.find((k) => row[k] !== undefined);
      if (fk) {
        out[e.alias] = clone(target.find((t) => t.id === row[fk]) || null);
      } else {
        const back = `${singular(table)}_id`;
        out[e.alias] = clone(target.filter((t) => t[back] === row.id));
      }
    }
    return out;
  });
}

// ---------------------------------------------------------------- query builder

class Query {
  constructor(client, table) {
    this.c = client;
    this.table = table;
    this.op = "select";
    this.filters = [];
    this.orders = [];
    this.lim = null;
    this.rng = null;
    this.selectCols = null;
    this.selectOpts = {};
    this.returning = false;
    this.mode = null; // single | maybeSingle
    this.payload = null;
    this.opts = {};
  }

  // --- işlemler
  select(cols = "*", opts = {}) {
    if (this.op === "select") { this.selectCols = cols; this.selectOpts = opts || {}; }
    else { this.returning = true; this.selectCols = cols; }
    return this;
  }
  insert(rows, opts = {}) { this.op = "insert"; this.payload = rows; this.opts = opts || {}; return this; }
  upsert(rows, opts = {}) { this.op = "upsert"; this.payload = rows; this.opts = opts || {}; return this; }
  update(patch, opts = {}) { this.op = "update"; this.payload = patch; this.opts = opts || {}; return this; }
  delete(opts = {}) { this.op = "delete"; this.opts = opts || {}; return this; }

  // --- filtreler
  _f(col, op, val, negate = false) { this.filters.push({ col, op, val, negate }); return this; }
  eq(c, v) { return this._f(c, "eq", v); }
  neq(c, v) { return this._f(c, "neq", v); }
  gt(c, v) { return this._f(c, "gt", v); }
  gte(c, v) { return this._f(c, "gte", v); }
  lt(c, v) { return this._f(c, "lt", v); }
  lte(c, v) { return this._f(c, "lte", v); }
  like(c, v) { return this._f(c, "like", v); }
  ilike(c, v) { return this._f(c, "ilike", v); }
  is(c, v) { return this._f(c, "is", v); }
  in(c, v) { return this._f(c, "in", v); }
  contains(c, v) { return this._f(c, "cs", v); }
  containedBy(c, v) { return this._f(c, "cd", v); }
  overlaps(c, v) { return this._f(c, "ov", v); }
  textSearch(c, v) { return this._f(c, "fts", v); }
  match(obj) { Object.entries(obj || {}).forEach(([k, v]) => this.eq(k, v)); return this; }
  not(c, op, v) { return this._f(c, op, v, true); }
  filter(c, op, v) {
    if (op.startsWith("not.")) return this._f(c, op.slice(4), v, true);
    return this._f(c, op, v);
  }
  or(expr) { this.filters.push({ pred: parseOr(expr) }); return this; }

  // --- sıralama / sayfalama
  order(col, opts = {}) {
    if (opts.foreignTable || opts.referencedTable) return this;
    this.orders.push({ col, asc: opts.ascending !== false, nullsFirst: opts.nullsFirst });
    return this;
  }
  limit(n, opts = {}) { if (!opts.foreignTable && !opts.referencedTable) this.lim = n; return this; }
  range(a, b) { this.rng = [a, b]; return this; }
  single() { this.mode = "single"; return this; }
  maybeSingle() { this.mode = "maybeSingle"; return this; }
  abortSignal() { return this; }
  returns() { return this; }
  throwOnError() { this.throws = true; return this; }
  csv() { return this; }
  explain() { return this; }

  // --- çalıştırma
  _match(row) {
    return this.filters.every((f) => {
      if (f.pred) return f.pred(row);
      const r = test(getPath(row, f.col), f.op, f.val);
      return f.negate ? !r : r;
    });
  }

  async _run() {
    await latency();
    const db = this.c.db;
    const table = this.table;
    const handler = this.c.tableHooks[table];
    if (!db[table]) db[table] = [];
    const rows = db[table];

    if (this.op !== "select" && !this.c.isWriteAllowed()) {
      return { data: null, error: { code: "42501", message: "Bu sayfada yalnız görüntüleme yetkin var", details: null, hint: null }, status: 403 };
    }

    let result = [];
    let count = null;

    if (this.op === "select") {
      let list = rows.filter((r) => this._match(r));
      for (const o of [...this.orders].reverse()) {
        list = [...list].sort((a, b) => {
          const va = getPath(a, o.col), vb = getPath(b, o.col);
          if (va == null || vb == null) {
            if (va == null && vb == null) return 0;
            const nf = o.nullsFirst ?? !o.asc;
            return (va == null ? -1 : 1) * (nf ? 1 : -1);
          }
          const c = cmp(va, vb);
          return o.asc ? c : -c;
        });
      }
      count = list.length;
      if (this.rng) list = list.slice(this.rng[0], this.rng[1] + 1);
      if (this.lim != null) list = list.slice(0, this.lim);
      result = list;
      if (this.selectOpts.head) result = null;
    } else if (this.op === "insert" || this.op === "upsert") {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload];
      const conflict = (this.opts.onConflict || "id").split(",").map((s) => s.trim());
      for (const raw of items) {
        const item = clone(raw);
        let existing = null;
        if (this.op === "upsert") {
          existing = rows.find((r) => conflict.every((k) => item[k] !== undefined && String(r[k]) === String(item[k])));
        }
        if (existing) {
          if (!this.opts.ignoreDuplicates) Object.assign(existing, item, { updated_at: item.updated_at ?? new Date().toISOString() });
          result.push(existing);
        } else {
          const row = {
            id: item.id ?? (typeof rows[0]?.id === "number" ? Math.max(0, ...rows.map((r) => +r.id || 0)) + 1 : uuid()),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            ...item,
          };
          rows.unshift(row);
          result.push(row);
        }
      }
    } else if (this.op === "update") {
      for (const r of rows) if (this._match(r)) { Object.assign(r, clone(this.payload)); result.push(r); }
    } else if (this.op === "delete") {
      const keep = [];
      for (const r of rows) (this._match(r) ? result : keep).push(r);
      db[table] = keep;
    }

    if (handler) handler(this.op, result, db);
    if (this.op !== "select") this.c._emit(table, this.op, result);

    let data = result == null ? null : clone(result);
    if (data && this.selectCols != null) data = resolveEmbeds(db, table, data, parseSelect(this.selectCols));
    if (this.op !== "select" && !this.returning) data = null;
    if (this.selectOpts.count && this.op === "select") count = count ?? 0;

    if (this.mode) {
      if (!data || data.length === 0) {
        if (this.mode === "single") return { data: null, error: { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned" }, count, status: 406 };
        return { data: null, error: null, count, status: 200 };
      }
      data = data[0];
    }
    return { data, error: null, count: this.selectOpts.count ? count : null, status: 200, statusText: "OK" };
  }

  then(res, rej) {
    return this._run().then((r) => {
      if (this.throws && r.error) throw r.error;
      return r;
    }).then(res, rej);
  }
  catch(fn) { return this.then(undefined, fn); }
  finally(fn) { return this.then((v) => { fn?.(); return v; }, (e) => { fn?.(); throw e; }); }
}

// ---------------------------------------------------------------- RPC sonucu

class RpcCall {
  constructor(client, name, args, opts) {
    this.c = client; this.name = name; this.args = args || {}; this.opts = opts || {}; this.mode = null;
  }
  select() { return this; }
  single() { this.mode = "single"; return this; }
  maybeSingle() { this.mode = "maybeSingle"; return this; }
  order() { return this; }
  limit() { return this; }
  eq() { return this; }
  abortSignal() { return this; }
  throwOnError() { this.throws = true; return this; }
  async _run() {
    await latency();
    const h = this.c.rpcHandlers[this.name];
    if (!h) {
      console.warn(`[demo] RPC tanımsız: ${this.name}`, this.args);
      return { data: null, error: null };
    }
    try {
      let data = await h(clone(this.args), this.c.ctx);
      data = clone(data);
      if (this.mode && Array.isArray(data)) data = data[0] ?? null;
      return { data: data === undefined ? null : data, error: null, count: null, status: 200 };
    } catch (e) {
      return { data: null, error: { message: e.message, code: e.code || "P0001", details: null, hint: null } };
    }
  }
  then(res, rej) {
    return this._run().then((r) => { if (this.throws && r.error) throw r.error; return r; }).then(res, rej);
  }
  catch(fn) { return this.then(undefined, fn); }
}

// ---------------------------------------------------------------- realtime (sessiz)

function makeChannel(client, name) {
  const listeners = [];
  const ch = {
    topic: `realtime:${name}`,
    state: "closed",
    on(type, filter, cb) {
      listeners.push({ type, filter: filter || {}, cb: typeof filter === "function" ? filter : cb });
      return ch;
    },
    subscribe(cb) {
      ch.state = "joined";
      setTimeout(() => {
        cb?.("SUBSCRIBED");
        listeners.filter((l) => l.type === "presence" && l.filter.event === "sync").forEach((l) => l.cb?.());
      }, 30);
      return ch;
    },
    unsubscribe() { ch.state = "closed"; return Promise.resolve("ok"); },
    presenceState() { return {}; },
    track() { return Promise.resolve("ok"); },
    untrack() { return Promise.resolve("ok"); },
    send() { return Promise.resolve("ok"); },
    _listeners: listeners,
  };
  client.channels.push(ch);
  return ch;
}

// ---------------------------------------------------------------- istemci

const AUTH_KEY = "maliscups-demo-auth";

export function createMockClient({ tables, rpc, functions, tableHooks = {}, isWriteAllowed = () => true }) {
  const authListeners = new Set();
  const user = {
    id: ADMIN.id,
    email: ADMIN.email,
    aud: "authenticated",
    role: "authenticated",
    user_metadata: { first_name: ADMIN.first_name, last_name: ADMIN.last_name, name: `${ADMIN.first_name} ${ADMIN.last_name}` },
    app_metadata: { provider: "email" },
    created_at: "2025-03-01T09:00:00.000Z",
  };
  const isIn = () => {
    try { return localStorage.getItem(AUTH_KEY) !== "out"; } catch { return true; }
  };
  const session = () => ({
    access_token: "demo-token",
    refresh_token: "demo-refresh",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user,
  });
  const fire = (evt) => authListeners.forEach((cb) => setTimeout(() => cb(evt, isIn() ? session() : null), 0));

  const client = {
    db: tables,
    rpcHandlers: rpc,
    fnHandlers: functions,
    tableHooks,
    isWriteAllowed,
    channels: [],
    ctx: null,
    _emit(table, op, rows) {
      const ev = { insert: "INSERT", upsert: "UPDATE", update: "UPDATE", delete: "DELETE" }[op];
      for (const ch of client.channels) {
        for (const l of ch._listeners) {
          if (l.type !== "postgres_changes") continue;
          if (l.filter.table && l.filter.table !== table) continue;
          if (l.filter.event && l.filter.event !== "*" && l.filter.event !== ev) continue;
          for (const r of rows) setTimeout(() => l.cb?.({ eventType: ev, new: op === "delete" ? {} : clone(r), old: clone(r), table, schema: "public" }), 10);
        }
      }
    },

    from(table) { return new Query(client, table); },
    schema() { return client; },
    rpc(name, args, opts) { return new RpcCall(client, name, args, opts); },

    functions: {
      async invoke(name, opts = {}) {
        await latency();
        const h = functions[name];
        let body = opts.body;
        if (typeof body === "string") { try { body = JSON.parse(body); } catch { /* */ } }
        if (!h) {
          console.warn(`[demo] Edge function tanımsız: ${name}`, body);
          return { data: { ok: true, success: true }, error: null };
        }
        try {
          const data = await h(body || {}, client.ctx, opts);
          return { data: clone(data), error: null };
        } catch (e) {
          const err = new Error(e.message);
          err.context = { json: async () => ({ error: e.message }) };
          return { data: null, error: err };
        }
      },
    },

    auth: {
      async getSession() { return { data: { session: isIn() ? session() : null }, error: null }; },
      async getUser() { return { data: { user: isIn() ? user : null }, error: null }; },
      async signInWithPassword({ email, password } = {}) {
        await sleep(450);
        if (!email || !password) return { data: { user: null, session: null }, error: { message: "E-posta ve şifre gerekli" } };
        try { localStorage.setItem(AUTH_KEY, "in"); } catch { /* */ }
        fire("SIGNED_IN");
        return { data: { user, session: session() }, error: null };
      },
      async signOut() {
        try { localStorage.setItem(AUTH_KEY, "out"); } catch { /* */ }
        fire("SIGNED_OUT");
        return { error: null };
      },
      onAuthStateChange(cb) {
        authListeners.add(cb);
        return { data: { subscription: { unsubscribe: () => authListeners.delete(cb) } } };
      },
      async refreshSession() { return { data: { session: session(), user }, error: null }; },
      async updateUser(attrs) { Object.assign(user, attrs); return { data: { user }, error: null }; },
      async resetPasswordForEmail() { return { data: {}, error: null }; },
    },

    storage: {
      from() {
        return {
          async upload(path) { return { data: { path }, error: null }; },
          async createSignedUrl(path) { return { data: { signedUrl: path }, error: null }; },
          getPublicUrl(path) { return { data: { publicUrl: path } }; },
          async remove() { return { data: [], error: null }; },
          async list() { return { data: [], error: null }; },
        };
      },
    },

    channel(name) { return makeChannel(client, name); },
    removeChannel(ch) {
      client.channels = client.channels.filter((c) => c !== ch);
      return Promise.resolve("ok");
    },
    removeAllChannels() { client.channels = []; return Promise.resolve([]); },
    getChannels() { return client.channels; },
  };

  client.ctx = {
    db: tables,
    user,
    MockError,
    /** RPC içinden başka bir RPC'yi çağırmak için. */
    call: (name, args) => rpc[name]?.(args || {}, client.ctx),
    /** RPC içinden realtime postgres_changes olayı yayınla: emit("profiles", "update", [row]). */
    emit: (table, op, rows) => client._emit(table, op, rows),
  };
  return client;
}
