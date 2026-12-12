// BİLDİRİMLER, ANALİZ & KAMPANYALAR — demo verisi.
//
// Analiz RPC'leri tek bir deterministik "kafe modeli"nden üretilir: her TR
// günü için toplam kahve (büyüme trendi × haftanın günü × mevsim × gürültü),
// saatlere dağılımı (hafta içi / hafta sonu profili). Böylece seçilen tarih
// aralığı değişince grafik, saatlik dağılım, personel ve en sadık müşteriler
// birbiriyle tutarlı değişir; aynı aralık her çağrıda aynı sonucu verir.
//
// Tablolar: notification_drafts, scheduled_notifications, admin_notifications,
// push_campaigns (yalnız istatistik), campaigns, ai_reports.
import { rng, uuidFrom, uuid, daysAgo, hoursAgo, minutesAgo, IMAGES, MENU, BUSINESS, BRANCH_FACTOR } from "../util";
import { CUSTOMERS, STAFF, ADMIN } from "../customers";
// Müşteriler alanının okutma modeli (analytics_summary onu kullanıyor) — grafik,
// saatlik dağılım ve personel sayıları KPI kartlarıyla birebir tutarlı olsun.
import * as customersArea from "./customers";

// ============================================================ zaman yardımcıları
const TR = 3 * 3600 * 1000; // Türkiye saati: sabit UTC+3
const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
const trYmd = (ms) => new Date(ms + TR).toISOString().slice(0, 10);
const trHour = (ms) => new Date(ms + TR).getUTCHours();
const trDow = (ms) => new Date(ms + TR).getUTCDay(); // 0 = pazar
const dayStart = (ymd) => Date.parse(`${ymd}T00:00:00Z`) - TR;
const toMs = (v, dflt) => {
  if (v == null || v === "") return dflt;
  const t = new Date(v).getTime();
  return Number.isNaN(t) ? dflt : t;
};

/** Metin → 32-bit tohum (FNV-1a). */
function hash(str) {
  let h = 0x811c9dc5;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
const h01 = (str) => rng(hash(str))();
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));

// ============================================================ kafe modeli
// Haftanın günü çarpanı (0 = pazar).
const DOW_F = [1.12, 0.86, 0.9, 0.95, 1.0, 1.08, 1.24];
// Ay çarpanı (0 = ocak): yaz sıcağı ve tatil hafif düşük, eylül–aralık güçlü.
const MONTH_F = [0.94, 0.96, 1.0, 1.02, 1.03, 0.97, 0.9, 0.88, 1.05, 1.06, 1.04, 1.09];
// Saat ağırlıkları (TR, 07–22 açık).
const HOURS_WEEKDAY = { 7: 3, 8: 8, 9: 9, 10: 7, 11: 6, 12: 7, 13: 8, 14: 6, 15: 6, 16: 7, 17: 8, 18: 7, 19: 6, 20: 5, 21: 3, 22: 1.5 };
const HOURS_WEEKEND = { 8: 2, 9: 4, 10: 7, 11: 8, 12: 8, 13: 8, 14: 8, 15: 8, 16: 9, 17: 9, 18: 8, 19: 7, 20: 6, 21: 4, 22: 2 };
const sumW = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const W_WD = sumW(HOURS_WEEKDAY);
const W_WE = sumW(HOURS_WEEKEND);
const hourShare = (dow, h) => (dow === 0 || dow === 6 ? (HOURS_WEEKEND[h] || 0) / W_WE : (HOURS_WEEKDAY[h] || 0) / W_WD);

// Uygulama ~425 gün önce açıldı (ilk üye kaydı) — öncesinde okutma yok.
const LAUNCH_DAYS = 425;
const dayCache = new Map();

/** Bir TR gününde uygulama üzerinden satılan kahve (tam gün). */
function dayTotal(ymd) {
  if (dayCache.has(ymd)) return dayCache.get(ymd);
  const age = Math.round((dayStart(trYmd(Date.now())) - dayStart(ymd)) / DAY); // 0 = bugün
  let v = 0;
  if (age >= 0 && age <= LAUNCH_DAYS) {
    const base = 74 * (1 - 0.00105 * age) * (age > 400 ? (LAUNCH_DAYS - age) / 25 : 1);
    const d = new Date(`${ymd}T12:00:00Z`);
    const dow = d.getUTCDay();
    const mon = d.getUTCMonth();
    let special = 1;
    const md = ymd.slice(5);
    if (md >= "12-20" && md <= "12-31") special = 1.12; // yılbaşı bardakları
    if (md === "01-01") special = 0.55;
    if (md === "02-14") special = 1.18; // Kırmızı Aralık
    if (md === "10-31") special = 1.15; // Halloween
    const noise = 1 + (h01(`day:${ymd}`) - 0.5) * 0.26;
    v = Math.max(0, Math.round(base * DOW_F[dow] * MONTH_F[mon] * special * noise));
  }
  dayCache.set(ymd, v);
  return v;
}

/** [from, to) aralığını saat saat dolaşır: cb(ymd, trHour, dow, beklenenKahve). */
function walkHours(fromMs, toMsV, cb) {
  const now = Date.now();
  const end = Math.min(toMsV, now);
  if (!(end > fromMs)) return;
  let t = Math.floor(fromMs / HOUR) * HOUR;
  for (let i = 0; t < end && i < 24 * 800; i++, t += HOUR) {
    const a = Math.max(t, fromMs);
    const b = Math.min(t + HOUR, end);
    const frac = (b - a) / HOUR;
    if (frac <= 0) continue;
    const ymd = trYmd(t);
    const h = trHour(t);
    const dow = trDow(t);
    const ext = customersArea.scansBetween;
    const v = typeof ext === "function" ? ext(t, t + HOUR) * frac : dayTotal(ymd) * hourShare(dow, h) * frac;
    if (v > 0) cb(ymd, h, dow, v, t);
  }
}

/** [from, to) aralığında satılan kahve (yuvarlanmış). Diğer alanlar da kullanabilir. */
export function coffeesBetween(fromMs, toMsV) {
  let s = 0;
  walkHours(fromMs, toMsV, (_y, _h, _d, v) => { s += v; });
  return Math.round(s);
}

const membersAt = (ms) => CUSTOMERS.filter((c) => new Date(c.created_at).getTime() <= ms).length;
/** Aralıkta en az bir kez gelen / uygulamaya giren farklı kişi (doygunluk eğrisi). */
const uniqueIn = (fromMs, toMsV, tau, share) => {
  const days = Math.max(0.05, (Math.min(toMsV, Date.now()) - fromMs) / DAY);
  return Math.round(membersAt(toMsV) * (1 - Math.exp(-days / tau)) * share);
};
const argRange = (args) => {
  const to = toMs(args.p_to, Date.now());
  const from = toMs(args.p_from, to - 7 * DAY);
  return { from, to };
};

// ============================================================ analiz RPC'leri
function analyticsSeries(args) {
  const { from, to } = argRange(args);
  const bucket = args.p_bucket === "month" ? "month" : args.p_bucket === "hour" ? "hour" : "day";
  const acc = new Map();
  walkHours(from, to, (ymd, h, _d, v) => {
    const k = bucket === "month" ? ymd.slice(0, 7) : bucket === "hour" ? `${ymd}T${String(h).padStart(2, "0")}` : ymd;
    acc.set(k, (acc.get(k) || 0) + v);
  });
  return [...acc.entries()].map(([k, v]) => {
    const ms = bucket === "month" ? Date.parse(`${k}-01T00:00:00Z`) - TR : bucket === "hour" ? Date.parse(`${k}:00:00Z`) - TR : dayStart(k);
    return { bucket: new Date(ms).toISOString(), scans: Math.round(v) };
  });
}

function analyticsHourly(args) {
  const { from, to } = argRange(args);
  const acc = Array(24).fill(0);
  walkHours(from, to, (_y, h, _d, v) => { acc[h] += v; });
  return acc.map((v, hour) => ({ hour, scans: Math.round(v) })).filter((r) => r.scans > 0);
}

// Müdavim ağırlığı: toplam kahve + son görülme yakınlığı.
const LOYAL = CUSTOMERS.filter((c) => c.is_active && c.total_coffees > 0).map((c) => {
  const seen = (Date.now() - Math.max(Date.parse(c.last_seen_at), Date.parse(c.updated_at))) / DAY;
  return { c, w: Math.pow(c.total_coffees, 1.05) * (seen < 7 ? 1 : seen < 30 ? 0.45 : 0.1) };
});
const LOYAL_W = LOYAL.reduce((a, b) => a + b.w, 0);

function topUsers(args) {
  const { from, to } = argRange(args);
  const total = coffeesBetween(from, to);
  const days = Math.max(1, Math.ceil((Math.min(to, Date.now()) - from) / DAY));
  const key = `${trYmd(from)}:${trYmd(to)}`;
  // Günde ~1,6 kahveden fazlası gerçekçi değil: beklenen değer tavana yumuşakça
  // yaklaşır, sıralamayı sadakat (ağırlık) + küçük dönem gürültüsü belirler.
  const cap = days * 1.6 + 1;
  const maxW = LOYAL.reduce((m, x) => Math.max(m, x.w), 0) || 1;
  const rows = LOYAL.map(({ c, w }) => {
    const exp = (total * w) / LOYAL_W;
    const jitter = 0.82 + h01(`top:${c.id}:${key}`) * 0.18;
    const soft = cap * (1 - Math.exp(-exp / cap));
    return {
      user_id: c.id,
      first_name: c.first_name,
      last_name: c.last_name,
      email: c.email,
      scans: Math.round(soft * (0.55 + 0.45 * Math.sqrt(w / maxW)) * jitter + (days <= 2 && w / maxW > 0.5 ? 0.6 : 0)),
      _w: w * jitter,
    };
  }).filter((r) => r.scans > 0);
  rows.sort((a, b) => b.scans - a.scans || b._w - a._w);
  rows.forEach((r) => delete r._w);
  const lim = Number(args.p_limit) || 5;
  if (!rows.length && total > 0) {
    return LOYAL.slice(0, lim).map(({ c }, i) => ({ user_id: c.id, first_name: c.first_name, last_name: c.last_name, email: c.email, scans: Math.max(1, 2 - (i > 1 ? 1 : 0)) }));
  }
  return rows.slice(0, lim);
}

// Personel payları: [STAFF index, pay]. Ece (sosyal medya) arada kasaya geçer.
const STAFF_SHARE = [[1, 0.31], [2, 0.29], [3, 0.26], [0, 0.1], [4, 0.04]];

function analyticsStaff(args) {
  const { from, to } = argRange(args);
  const end = Math.min(to, Date.now());
  const coffees = coffeesBetween(from, to);
  const key = `${trYmd(from)}:${trYmd(to)}`;
  const freeTotal = Math.round(coffees * 0.085);
  const newMembers = CUSTOMERS.filter((c) => {
    const t = new Date(c.created_at).getTime();
    return t >= from && t < end;
  }).length;
  const atCounter = Math.round(newMembers * 0.72);
  const uniq = uniqueIn(from, to, 2.6, 0.92);
  const days = (end - from) / DAY;
  let assignedNew = 0;
  const staff = STAFF_SHARE.map(([idx, share], i) => {
    const s = STAFF[idx];
    const j = 0.85 + h01(`staff:${s.id}:${key}`) * 0.3;
    const c = Math.round(coffees * share * j);
    const free = Math.round(freeTotal * share * (0.8 + h01(`free:${s.id}:${key}`) * 0.4));
    const scans = Math.round(c / 1.11);
    const fresh = i === STAFF_SHARE.length - 1 ? Math.max(0, atCounter - assignedNew) : Math.min(atCounter - assignedNew, Math.round(atCounter * share * j));
    assignedNew += fresh;
    // Son okutma: bugünü kapsayan dönemde vardiyadakiler dakikalar önce.
    let last = null;
    if (scans > 0) {
      const lag = idx === 4 ? 2.3 * DAY : idx === 0 ? 5.5 * HOUR : (i * 23 + 6) * 60 * 1000;
      last = Math.max(from, end - lag);
      const h = trHour(last);
      if (h < 8 || h > 22) last = dayStart(trYmd(last)) + (21 - (i % 3)) * HOUR + (i * 11) * 60 * 1000;
      if (last >= end) last = end - (i + 2) * 7 * 60 * 1000;
    }
    return {
      staff_id: s.id,
      name: `${s.first_name} ${s.last_name}`,
      role: s.role === "admin" ? "admin" : "staff",
      scans,
      stamp_coffees: Math.max(0, c - free),
      free_coffees: free,
      birthdays: days >= 5 ? Math.round(coffees * 0.0035 * share * 3 * j) : 0,
      new_customers: Math.max(0, fresh),
      customers: Math.min(uniq, Math.round(uniq * Math.min(1, share * 1.9) * j)),
      last_scan_at: last ? new Date(last).toISOString() : null,
    };
  });
  staff.sort((a, b) => b.scans - a.scans);
  return { staff, unassigned: { scans: 0 }, window_min: 10 };
}

const PLATFORM = (c) => (c.platform === "ios" || c.platform === "android" ? c.platform : "unknown");
// %4 üyenin cihazı hiç kaydolmamış → "bilinmiyor".
const platOf = (c) => (h01(`plat:${c.id}`) < 0.04 ? "unknown" : PLATFORM(c));
const COUNTED_FROM = new Date(Date.now() - 400 * DAY).toISOString().slice(0, 10) + "T09:00:00.000Z";

function appOpens(args) {
  const { from, to } = argRange(args);
  const users = Math.max(0, uniqueIn(from, to, 2.1, 0.96));
  const iosShare = CUSTOMERS.filter((c) => c.platform === "ios").length / CUSTOMERS.length;
  const ios = Math.round(users * iosShare * (0.94 + h01(`op:${from}`) * 0.12));
  return { users, ios: Math.min(users, ios), android: Math.max(0, users - ios), counted_from: COUNTED_FROM };
}

function acquisition(args) {
  const { from, to } = argRange(args);
  const pf = toMs(args.p_prev_from, from - (to - from));
  const pt = toMs(args.p_prev_to, from);
  const bucket = ["hour", "day", "month"].includes(args.p_bucket) ? args.p_bucket : "day";
  const keyOf = (ms) => {
    const iso = new Date(ms + TR).toISOString();
    return bucket === "hour" ? iso.slice(0, 13) : bucket === "month" ? iso.slice(0, 7) : iso.slice(0, 10);
  };
  const count = (a, b) => {
    const r = { signups: 0, ios: 0, android: 0, unknown: 0 };
    for (const c of CUSTOMERS) {
      const t = new Date(c.created_at).getTime();
      if (t >= a && t < b) { r.signups++; r[platOf(c)]++; }
    }
    return r;
  };
  const series = new Map();
  const history = new Map();
  const all = { members: 0, ios: 0, android: 0, first: null };
  for (const c of CUSTOMERS) {
    const t = new Date(c.created_at).getTime();
    const p = platOf(c);
    all.members++;
    if (p !== "unknown") all[p]++;
    if (!all.first || t < new Date(all.first).getTime()) all.first = c.created_at;
    const day = trYmd(t);
    const hr = history.get(day) || { day, ios: 0, android: 0, unknown: 0 };
    hr[p]++;
    history.set(day, hr);
    if (t >= from && t < to) {
      const k = keyOf(t);
      const sr = series.get(k) || { bucket: k, ios: 0, android: 0, unknown: 0 };
      sr[p]++;
      series.set(k, sr);
    }
  }
  return {
    cur: count(from, to),
    prev: count(pf, pt),
    all_time: all,
    series: [...series.values()],
    history: [...history.values()].sort((a, b) => (a.day < b.day ? -1 : 1)),
  };
}

// ---------------------------------------------------------------- oyunlar
const GAME_DEF = {
  blok: { share: 0.22, score: [3800, 14000], round: 168, plays: 1 },
  blast: { share: 0.18, score: [2400, 9800], round: 142, plays: 1 },
  ninja: { share: 0.14, score: [260, 980], round: 74, plays: 1 },
  parrot: { share: 0.12, score: [48, 260], round: 41, plays: 1 },
  hit: { share: 0.1, score: [36, 155], round: 58, plays: 1 },
  piano: { share: 0.09, score: [180, 720], round: 63, plays: 1 },
  jungle: { share: 0.08, score: [900, 5200], round: 87, plays: 1 },
  savas: { share: 0.07, score: [1200, 6400], round: 121, plays: 1 },
};
const GAME_HOURS = [1, 0.5, 0.2, 0.1, 0, 0, 0.1, 0.6, 1.6, 2.2, 2.4, 2.6, 3.6, 3.9, 3.2, 3, 3.4, 3.8, 4.1, 4.6, 5.6, 6.4, 5.4, 3];
const GAME_HOURS_W = GAME_HOURS.reduce((a, b) => a + b, 0);
const GAMERS = CUSTOMERS.filter((c, i) => h01(`gamer:${c.id}`) < 0.55 || i < 3);

function gamesDetail(args) {
  const { from, to } = argRange(args);
  const coffees = coffeesBetween(from, to);
  const key = `${trYmd(from)}:${trYmd(to)}`;
  const totalPlays = Math.round(coffees * 1.45);
  const days = Math.max(0.1, (Math.min(to, Date.now()) - from) / DAY);
  const games = [];
  const sessions = [];
  const round_sessions = [];
  for (const [game, d] of Object.entries(GAME_DEF)) {
    const j = 0.8 + h01(`g:${game}:${key}`) * 0.4;
    const plays = Math.round(totalPlays * d.share * j);
    if (plays <= 0) continue;
    const players = Math.max(1, Math.min(plays, Math.round(GAMERS.length * d.share * 2.2 * (1 - Math.exp(-days / 6)) + 1)));
    const r = rng(hash(`top:${game}:${key}`));
    const picks = r.shuffle(GAMERS).slice(0, 3);
    const [lo, hi] = d.score;
    const top = picks.map((c, i) => ({
      user_id: c.id,
      first_name: c.first_name,
      last_name: c.last_name,
      email: c.email,
      score: Math.round(hi * (1 - i * 0.11) * (0.85 + r() * 0.15) * (days < 2 ? 0.7 : 1) + lo * 0.1),
      at: new Date(from + r() * (Math.min(to, Date.now()) - from)).toISOString(),
    })).sort((a, b) => b.score - a.score);
    const hours = GAME_HOURS.map((w, h) => Math.round((plays * w) / GAME_HOURS_W * (0.85 + h01(`gh:${game}:${h}:${key}`) * 0.3)));
    games.push({ game, plays, players, top, hours, median_round_s: d.round + Math.round((h01(`mr:${game}:${key}`) - 0.5) * 20) });
    const avgRounds = +(2.2 + h01(`ar:${game}`) * 2.6).toFixed(1);
    const nSess = Math.max(1, Math.round(plays / avgRounds));
    const median = Math.round(d.round * avgRounds * 0.8);
    const lt1 = Math.round(nSess * (d.round < 70 ? 0.24 : 0.14));
    const m1_3 = Math.round(nSess * 0.33);
    const gt10 = Math.round(nSess * (d.round > 120 ? 0.16 : 0.07));
    const m3_10 = Math.max(0, nSess - lt1 - m1_3 - gt10);
    sessions.push({
      game, sessions: nSess, median_s: median, avg_s: Math.round(median * 1.38), avg_rounds: avgRounds,
      no_play: Math.round(nSess * 0.09), exit_background: Math.round(nSess * 0.21), lt1, m1_3, m3_10, gt10,
    });
    round_sessions.push({ game, sessions: nSess, median_s: median, avg_s: Math.round(median * 1.3), avg_rounds: avgRounds, lt1, m1_3, m3_10, gt10 });
  }
  return { games, sessions, round_sessions };
}

// ---------------------------------------------------------------- blog
const BLOG_FALLBACK = [
  { id: "blog-sumatra", title: "Ethiopia Yirgacheffe: Toprak, Kakao ve Uzun Bir Bitiş", cover_image: IMAGES.latteMakaron },
  { id: "blog-espresso", title: "Evde Espresso Italiano Nasıl Demlenir?", cover_image: IMAGES.latteTatli },
  { id: "blog-cekirdek", title: "Çekirdekten Fincana: Monarch Kavurma Notları", cover_image: IMAGES.ucIyi },
  { id: "blog-yol", title: "Brewed with passion, served with love — Monarch'ın Yol Hikâyesi", cover_image: IMAGES.dondurmaTabela },
  { id: "blog-cheesecake", title: "Frambuazlı Cheesecake'in Yanına Hangi Kahve?", cover_image: IMAGES.tiramisuLatte },
  { id: "blog-frozen", title: "Berry Hibiscus Frozen: Kahvesiz Serinlik", cover_image: IMAGES.berryCheesecake },
];

function blogDetail(args, ctx) {
  const { from, to } = argRange(args);
  const key = `${trYmd(from)}:${trYmd(to)}`;
  const days = Math.max(0.2, (Math.min(to, Date.now()) - from) / DAY);
  const end = Math.min(to, Date.now());
  const src = (ctx.db.blog_posts || [])
    .filter((p) => p.is_published !== false && p.title && (!p.published_at || Date.parse(p.published_at) < end))
    .sort((a, b) => String(b.published_at || "").localeCompare(String(a.published_at || "")));
  const list = (src.length ? src : BLOG_FALLBACK).slice(0, 8);
  const visitors = Math.max(3, uniqueIn(from, to, 9, 0.42));
  const viewsTotal = visitors * (1.7 + days / 35);
  const pops = list.map((p, i) => (1 / (1 + i * 0.35)) * (0.7 + h01(`bp:${p.id}:${key}`) * 0.6));
  const popSum = pops.reduce((a, b) => a + b, 0);
  const posts = list.map((p, i) => {
    const pop = pops[i] / popSum;
    const views = Math.max(1, Math.round(viewsTotal * pop));
    const readers = Math.max(1, Math.min(views, Math.round(views * (days > 14 ? 0.62 : 0.84))));
    const read_rate = Math.round(28 + h01(`rr:${p.id}`) * 40);
    const avg_s = Math.round(70 + h01(`as:${p.id}`) * 150);
    return {
      post_id: p.id,
      title: p.title,
      cover_image: p.cover_image || p.image || IMAGES.ucIyi,
      views,
      readers,
      read_rate,
      avg_s,
      avg_depth: Math.min(96, read_rate + 18 + Math.round(h01(`ad:${p.id}`) * 12)),
      reactions: Math.round(readers * (0.08 + h01(`re:${p.id}`) * 0.12)),
    };
  }).sort((a, b) => b.views - a.views);
  const post_views = posts.reduce((a, p) => a + p.views, 0);
  const readers = Math.min(visitors, Math.round(visitors * 0.81));
  const w = (f) => Math.round(posts.reduce((a, p) => a + p[f] * p.views, 0) / Math.max(1, post_views));
  return {
    totals: {
      visitors, post_views, readers,
      completion_rate: w("read_rate"),
      median_s: Math.round(w("avg_s") * 0.82),
      avg_s: w("avg_s"),
      avg_depth: w("avg_depth"),
    },
    posts,
    sources: [
      { source: "home", n: Math.round(post_views * 0.46) },
      { source: "list", n: Math.round(post_views * 0.27) },
      { source: "link", n: Math.round(post_views * 0.17) },
      { source: "related", n: Math.round(post_views * 0.1) },
    ],
  };
}

// ============================================================ segmentler
const CATALOG = [
  { key: "never_scanned", title: "Kayıt olup hiç gelmeyenler",
    description: "Uygulamaya kayıt olmuş, en az N gündür hesabı olan ama hiç QR okutmamış kullanıcılar.",
    params: [{ key: "min_days", label: "En az kaç gündür kayıtlı", default: 14, min: 1, max: 365 }] },
  { key: "one_visit", title: "Tek kez gelip bir daha gelmeyenler",
    description: "Yalnızca bir gün QR okutmuş ve o ziyaretin üzerinden en az N gün geçmiş kullanıcılar.",
    params: [{ key: "min_days", label: "İlk ziyaretten bu yana en az (gün)", default: 7, min: 1, max: 180 }] },
  { key: "near_reward", title: "Kartı dolmak üzere olanlar",
    description: "Bedava kahveye en fazla N damga kalmış kullanıcılar.",
    params: [{ key: "stamps_left", label: "En fazla kalan damga", default: 1, min: 1, max: 5 }] },
  { key: "lapsed", title: "Gelmeyi bırakan müdavimler",
    description: "Son ziyareti min–max gün önce olan kullanıcılar (ör. 30–60, 60–90, 90–365).",
    params: [
      { key: "min_days", label: "Son ziyaret en az (gün önce)", default: 30, min: 7, max: 365 },
      { key: "max_days", label: "Son ziyaret en fazla (gün önce)", default: 60, min: 14, max: 730 },
    ] },
  { key: "regulars", title: "Sadık müdavimler",
    description: "Son 30 günde en az N farklı gün gelen kullanıcılar (teşekkür / sadakat kampanyası).",
    params: [{ key: "min_visits", label: "Son 30 günde en az ziyaret (gün)", default: 4, min: 2, max: 30 }] },
  { key: "all", title: "Tüm kullanıcılar", description: "Kampanya bildirimine izin veren herkes.", params: [] },
  { key: "churn_risk", title: "Kaybetme riski olan müdavimler (AI tahmini)",
    description: "Son 30 günde ziyaret sıklığı kendi alışkanlığına göre belirgin düşen ya da tipik ziyaret aralığını aşan düzenli müşteriler (gecelik risk puanı ≥ N).",
    params: [{ key: "min_score", label: "En az risk puanı (0–100)", default: 60, min: 30, max: 100 }] },
];
const CARD = 10;

function param(seg, params, key) {
  const d = CATALOG.find((s) => s.key === seg)?.params.find((p) => p.key === key);
  if (!d) return 0;
  const v = Number(params?.[key]);
  return clampN(Number.isFinite(v) && params?.[key] !== "" ? v : d.default, d.min, d.max);
}

// Risk puanı: düzenli müşteriler (≥ 12 kahve) "gecikme / tipik aralık" oranına
// göre sıralanır; ~%15 yüksek (≥ 60), ~%25 orta, kalanı düşük (Churn modülüyle aynı dağılım).
const RISK = (() => {
  const pool = CUSTOMERS.filter((c) => c.is_active && c.total_coffees >= 12).map((c) => {
    const joined = Math.max(14, (Date.now() - Date.parse(c.created_at)) / DAY);
    const typical = Math.max(2, Math.min(21, joined / Math.max(1, c.total_coffees / 1.4)));
    const since = (Date.now() - Date.parse(c.last_seen_at)) / DAY;
    return { id: c.id, raw: since / typical + h01(`risk:${c.id}`) * 0.15 };
  }).sort((a, b) => b.raw - a.raw);
  const m = new Map();
  pool.forEach((x, i) => {
    const q = i / pool.length;
    m.set(x.id, q < 0.15 ? Math.round(96 - (q / 0.15) * 34) : q < 0.4 ? Math.round(59 - ((q - 0.15) / 0.25) * 24) : Math.round(34 - ((q - 0.4) / 0.6) * 30));
  });
  return m;
})();

/** Müşterinin "ziyaret" özeti (son ziyaret, son 30 gündeki ziyaret günü, risk puanı). */
const VISIT = new Map(CUSTOMERS.map((c) => {
  const lastDays = c.total_coffees === 0 ? null : (Date.now() - new Date(c.last_seen_at).getTime()) / DAY;
  const ageDays = Math.max(1, (Date.now() - new Date(c.created_at).getTime()) / DAY);
  const perMonth = (c.total_coffees / ageDays) * 30;
  const days30 = lastDays == null || lastDays > 30 ? 0 : Math.max(1, Math.round(perMonth * 0.8 * (0.7 + h01(`v30:${c.id}`) * 0.6)));
  const risk = RISK.get(c.id) || 0;
  return [c.id, { lastDays, days30, risk, prefOff: h01(`pref:${c.id}`) < 0.06 }];
}));

/** Segmentteki müşteriler (kampanya + hedefli bildirim ortak). */
function segmentUsers(segment, params = {}, { pref } = {}) {
  if (!CATALOG.some((s) => s.key === segment)) throw new Error(`Bilinmeyen segment: ${segment}`);
  return CUSTOMERS.filter((c) => {
    const v = VISIT.get(c.id);
    if (!c.is_active) return false;
    if (pref && v.prefOff) return false;
    const age = (Date.now() - new Date(c.created_at).getTime()) / DAY;
    switch (segment) {
      case "never_scanned": return c.total_coffees === 0 && age >= param(segment, params, "min_days");
      case "one_visit": return c.total_coffees > 0 && c.total_coffees <= 2 && v.lastDays >= param(segment, params, "min_days");
      case "near_reward": return c.current_stamps > 0 && c.current_stamps >= CARD - param(segment, params, "stamps_left");
      case "lapsed": {
        const a = param(segment, params, "min_days");
        const b = Math.max(param(segment, params, "max_days"), a + 1);
        return v.lastDays != null && v.lastDays >= a && v.lastDays < b;
      }
      case "regulars": return v.days30 >= param(segment, params, "min_visits");
      case "churn_risk": return v.risk >= param(segment, params, "min_score");
      case "all": return true;
      default: return false;
    }
  });
}
const segmentCount = (segment, params, opts) => {
  try { return segmentUsers(segment, params, opts).length; } catch { return 0; }
};
const segTitle = (k) => CATALOG.find((s) => s.key === k)?.title || k;

// ============================================================ tekrar kuralı (TR saati)
function validateRule(r) {
  if (!r || typeof r !== "object") throw new Error("Geçersiz tekrar kuralı");
  if (!["daily", "weekly", "monthly", "yearly"].includes(r.freq)) throw new Error("Geçersiz tekrar sıklığı");
  if (!/^\d{2}:\d{2}$/.test(r.time || "")) throw new Error("Geçersiz saat (SS:DD olmalı)");
  if (r.freq === "weekly" && !(r.days || []).length) throw new Error("Haftalık tekrar için en az bir gün seç");
  if ((r.freq === "monthly" || r.freq === "yearly") && !(Number(r.day) >= 1 && Number(r.day) <= 31)) throw new Error("Ayın günü 1–31 arasında olmalı");
  if (r.freq === "yearly" && !(Number(r.month) >= 1 && Number(r.month) <= 12)) throw new Error("Ay 1–12 arasında olmalı");
  if (r.count != null && !(Number(r.count) >= 1)) throw new Error("Gönderim sayısı en az 1 olmalı");
}

/** Kurala göre `after` anından sonraki n gönderim (ISO). */
function nextRuns(rule, n = 4, after = Date.now(), done = 0) {
  validateRule(rule);
  const [hh, mm] = rule.time.split(":").map(Number);
  let remaining = rule.count ? Number(rule.count) - done : Infinity;
  const startMs = rule.start ? dayStart(rule.start) : -Infinity;
  const untilMs = rule.until ? dayStart(rule.until) + DAY : Infinity;
  const out = [];
  let ymd = trYmd(Math.max(after, startMs === -Infinity ? after : startMs));
  for (let i = 0; i < 800 && out.length < n && remaining > 0; i++) {
    const d = new Date(`${ymd}T12:00:00Z`);
    const dow = d.getUTCDay() || 7; // 1 = pzt … 7 = paz
    const dom = d.getUTCDate();
    const lastDom = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    const wantDay = Math.min(Number(rule.day) || 1, lastDom);
    let ok = false;
    if (rule.freq === "daily") ok = true;
    else if (rule.freq === "weekly") ok = (rule.days || []).map(Number).includes(dow);
    else if (rule.freq === "monthly") ok = dom === wantDay;
    else if (rule.freq === "yearly") ok = d.getUTCMonth() + 1 === Number(rule.month) && dom === wantDay;
    const at = dayStart(ymd) + hh * HOUR + mm * 60 * 1000;
    if (ok && at > after && at >= startMs) {
      if (at >= untilMs) break;
      out.push(new Date(at).toISOString());
      remaining--;
    }
    ymd = trYmd(dayStart(ymd) + DAY + HOUR);
  }
  return out;
}

// ============================================================ içerik (Monarch ekibi)
const R = rng(90210);
const NOW = Date.now();
const PUSH_TOTAL = Object.fromEntries(
  Object.entries({ users: 118, reachable: 127, devices: 139, ios: 54, android: 85, denied: 9, disabled: 6 }).map(([k, v]) => [k, Math.round(v * BRANCH_FACTOR)])
);
const LEGACY = 7;
const nowIso = () => new Date().toISOString();

// Gönderim geçmişi — en yeniden eskiye. d = kaç gün önce, h = saat (TR).
const HISTORY_SEED = [
  { dow: 1, nth: 0, h: 9.0, title: "Pazartesi enerjisi: Monarch Latte ☕", subtitle: "Haftaya güzel bir başlangıç", message: "Yeni haftaya kadifemsi bir Monarch Latte ile başla. Kasada QR'ını okut, damganı kap! 💚", image: IMAGES.yesilYilbasiBardak, launch: "/(tabs)/qr", schedule: true },
  { d: 2, h: 16.2, title: "Kırmızı Aralık bardakları geldi 🎄❤️", subtitle: "Yılbaşı koleksiyonu sınırlı sayıda", message: "Kırmızı-yeşil Kırmızı Aralık bardaklarımız şubelerde! Her sıcak içeceğe özel bardakla servis — stoklar bitmeden yetiş.", image: IMAGES.raspberryLatte, launch: "" },
  { d: 4, h: 12.1, title: "Kartın dolmak üzere! 🎁", message: "Bedava kahvene yalnızca 1 damga kaldı. Bugün uğra, bir sonraki Monarch Filtre Kahve bizden.", launch: "/(modals)/free-coffees", segment: 'near_reward {"stamps_left":1}' },
  { dow: 6, nth: 0, h: 10.0, title: "Hafta sonu kahvaltı keyfi 🥐", subtitle: "Cumartesi sabahları daha uzun", message: "Cumartesi sabahı Flat White ve Tiramisu ikilisi seni bekliyor. Pencere kenarı masalar senin için ayrıldı 😉", image: IMAGES.kardanAdamMocha, launch: "/(modals)/products", schedule: true },
  { d: 8, h: 18.5, title: "Blok Fırtınası şampiyonası başladı 🧱", message: "Aralık şampiyonasında ilk 3'e girenlere 3 bedava kahve! Liderlik tablosunda yerini al.", launch: "/games/blok-firtinasi" },
  { d: 11, h: 11.3, title: "Seni özledik 💚", message: "Bir süredir uğramadın. Sıcacık bir Caramel Macchiato için bu hafta kartına 2 damga ekledik!", image: IMAGES.dondurmaTabela, launch: "/(modals)/settings", segment: 'lapsed {"min_days":30,"max_days":60}' },
  { dow: 1, nth: 1, h: 9.0, title: "Pazartesi enerjisi: Monarch Latte ☕", message: "Haftanın ilk kahvesi Monarch Latte olsun. Uygulamadan QR'ını aç, sıra beklemeden damgala.", image: IMAGES.yesilYilbasiBardak, launch: "/(tabs)/qr", schedule: true },
  { d: 15, h: 14.7, title: "Yeni çekirdek: Ethiopia Yirgacheffe 🌏", subtitle: "Toprak, kakao ve baharat notaları", message: "Taze kavrulmuş Ethiopia Yirgacheffe çekirdeğimiz 250g paketlerle rafta. Filtre demlemede deneyin, fark edeceksiniz.", image: IMAGES.latteMakaron, launch: "/(modals)/products" },
  { d: 18, h: 17.0, title: "Kahve falın hazır mı? 🔮", message: "Fincanını kapat, falına bak! Uygulamadaki kahve falı bu hafta yeni yorumlarla güncellendi.", launch: "/fal/coffee/welcome" },
  { dow: 6, nth: 1, h: 10.0, title: "Hafta sonu kahvaltı keyfi 🥐", message: "Cumartesi sabahları Frambuazlı Cheesecake + Americano ikilisinde damgalar çift!", image: IMAGES.tiramisuLatte, launch: "/(modals)/products", schedule: true },
  { d: 23, h: 12.4, title: "Arkadaşını getir, ikiniz de kazanın 🤝", message: "Davet kodunla kaydolan her arkadaşın için ikinize de 1 damga. Kodun profilinde seni bekliyor.", launch: "/(modals)/invite" },
  { d: 27, h: 15.2, title: "Soğuk mu dedin? Berry Hibiscus Frozen 🍓", message: "Kış güneşinde bile ferahlatan Berry Hibiscus Frozen menüde kalıyor. Bugün denemeye ne dersin?", image: IMAGES.berryCheesecake, launch: "/(modals)/products" },
  { d: 30, h: 9.1, title: "Hoş geldin! İlk kahven için hazırız ☕", message: "Monarch ailesine katıldın ama henüz uğramadın. İlk QR'ında kartına 2 damga birden ekleniyor.", launch: "/(tabs)/qr", segment: 'never_scanned {"min_days":14}' },
  { d: 37, h: 19.0, title: "Halloween gecesi 🎃", subtitle: "Sadece bu akşam", message: "Bu akşam 18:00'den itibaren kostümle gelene sıcak içecek bizden! QR'ını okutmayı unutma.", image: IMAGES.dragonFruit, launch: "" },
  { d: 41, h: 11.0, title: "Coffee City'ye hoş geldin 🏙️", message: "Yeni Coffee City kampanyamızla her 5 kahvede sürpriz bir tatlı hediye. Detaylar uygulamada!", image: IMAGES.bubbleLatte, launch: "" },
  { d: 46, h: 13.3, title: "Espresso Italiano günü ☕🇮🇹", message: "Bugün tüm Espresso Italiano siparişlerinde ikinci shot bizden. Kasada QR'ını okutman yeterli.", image: IMAGES.latteTatli, launch: "/(tabs)/qr" },
  { d: 52, h: 10.5, title: "Sadık müdavimlerimize teşekkürler 💚", message: "Son ayda bizi en az 4 kez ziyaret ettin. Teşekkür olarak kartına 1 damga ekledik — afiyet olsun!", launch: "/(modals)/settings", segment: 'regulars {"min_visits":4}' },
  { d: 58, h: 16.0, title: "Raspberry Macaron & Dragon Fruit geri döndü 🥤", message: "En çok istenen iki soğuk içecek menüye geri döndü. Hangisi senin favorin? Bu hafta damgalar çift!", image: IMAGES.aralikBardaklar, launch: "/(modals)/products" },
];

const SEG_AUDIENCE = (seg) => {
  if (!seg || seg === "all") return null;
  const i = seg.indexOf(" ");
  const key = i < 0 ? seg : seg.slice(0, i);
  let p = {};
  try { p = i < 0 ? {} : JSON.parse(seg.slice(i + 1)); } catch { /* */ }
  return segmentCount(key, p, { pref: true });
};

const WEEKLY_MON = { id: uuidFrom(R), freq: "weekly", time: "09:00", days: [1] };
const WEEKLY_SAT = { id: uuidFrom(R), freq: "weekly", time: "10:00", days: [6] };

const push_campaigns = [];
const notifStats = new Map(); // broadcast_id → { total, read }
// Haftalık planlardan gelenler gerçekten pazartesi / cumartesi günlerine düşsün.
for (const s of HISTORY_SEED) {
  if (s.dow == null) continue;
  let d = ((trDow(NOW) - s.dow + 7) % 7) + 7 * s.nth;
  if (d === 0 && trHour(NOW) < s.h + 0.5) d = 7;
  s.d = d;
}
const admin_notifications = HISTORY_SEED.map((s, i) => {
  const r = rng(hash(`hist:${i}`));
  const created = NOW - s.d * DAY - ((NOW + TR) % DAY) + s.h * HOUR + (s.dow != null ? Math.floor(r() * 50) : Math.floor(r() * 600)) * 1000;
  const at = Math.min(created, NOW - 25 * 60 * 1000);
  const seg = s.segment || "all";
  const aud = SEG_AUDIENCE(seg);
  const id = uuidFrom(r);
  const pcId = uuidFrom(r);
  const targeted = aud == null ? PUSH_TOTAL.reachable - Math.floor(s.d / 9) : Math.max(1, Math.round(aud * 0.86));
  const invalid = aud == null ? 1 + Math.floor(r() * 3) : 0;
  const failed = r() < 0.25 ? 1 : 0;
  const legacy = aud == null ? LEGACY : Math.round(aud * 0.05);
  push_campaigns.push({
    id: pcId, status: "done", targeted, sent: targeted - invalid - failed, failed, invalid,
    receipts_ok: targeted - invalid - failed - 1, receipts_error: 1, legacy_users: legacy,
    errors: failed ? { DeviceNotRegistered: invalid, MessageRateExceeded: failed } : invalid ? { DeviceNotRegistered: invalid } : {},
    last_error: failed ? "MessageRateExceeded" : null,
  });
  const inApp = aud == null ? membersAt(at) - 4 : aud;
  const readRate = (s.segment ? 0.52 : 0.38) + r() * 0.18 - (s.d < 1 ? 0.2 : 0);
  notifStats.set(id, { total: inApp, read: Math.round(inApp * readRate) });
  return {
    id,
    type: "announcement",
    title: s.title,
    subtitle: s.subtitle || null,
    message: s.message,
    image: s.image || null,
    launch_url: s.launch || null,
    segment: seg,
    recipients_count: targeted - invalid - failed + legacy,
    in_app_count: inApp,
    push_campaign_id: pcId,
    schedule_id: s.schedule ? (s.title.startsWith("Pazartesi") ? WEEKLY_MON.id : WEEKLY_SAT.id) : null,
    sent_by: ADMIN.id,
    created_at: new Date(at).toISOString(),
  };
});

// ---------------------------------------------------------------- planlar
const lastRunOf = (prefix) => {
  const h = admin_notifications
    .filter((r) => r.schedule_id && r.title.startsWith(prefix))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))[0];
  return h ? { outcome: "sent", at: h.created_at, recipients: h.recipients_count } : null;
};
const schedRow = (id, payload, recurrence, status, extra = {}) => {
  const runs = recurrence ? nextRuns(recurrence, 1, Date.now(), extra.run_count || 0) : [];
  return {
    id,
    payload: { type: "announcement", saveInApp: true, segment: "all", segmentParams: {}, launchUrl: "", ...payload },
    recurrence,
    send_at: extra.send_at || runs[0] || new Date(Date.now() + 3 * DAY).toISOString(),
    status,
    run_count: 0,
    result: null,
    created_by: ADMIN.id,
    created_at: daysAgo(extra.createdDaysAgo ?? 30, 11),
    updated_at: daysAgo(extra.createdDaysAgo ?? 30, 11),
    ...extra,
  };
};
const tomorrowAt = (days, h, m = 0) => new Date(dayStart(trYmd(Date.now())) + days * DAY + h * HOUR + m * 60000).toISOString();

const scheduled_notifications = [
  schedRow(WEEKLY_MON.id, {
    title: "Pazartesi enerjisi: Monarch Latte ☕", subtitle: "Haftaya güzel bir başlangıç",
    message: "Yeni haftaya kadifemsi bir Monarch Latte ile başla. Kasada QR'ını okut, damganı kap! 💚",
    image: IMAGES.yesilYilbasiBardak, launchUrl: "/(tabs)/qr",
  }, { freq: "weekly", time: "09:00", days: [1] }, "pending", {
    run_count: 9, createdDaysAgo: 64,
    result: lastRunOf("Pazartesi"),
  }),
  schedRow(WEEKLY_SAT.id, {
    title: "Hafta sonu kahvaltı keyfi 🥐", subtitle: "Cumartesi sabahları daha uzun",
    message: "Cumartesi sabahı Flat White ve Tiramisu ikilisi seni bekliyor. Pencere kenarı masalar senin için ayrıldı 😉",
    image: IMAGES.kardanAdamMocha, launchUrl: "/(modals)/products",
  }, { freq: "weekly", time: "10:00", days: [6] }, "pending", {
    run_count: 6, createdDaysAgo: 45,
    result: lastRunOf("Hafta sonu"),
  }),
  schedRow(uuidFrom(R), {
    title: "Kırmızı Aralık haftası başlıyor ❤️🎄",
    message: "20 Aralık'tan itibaren tüm sıcak içecekler Kırmızı Aralık yılbaşı bardağında! Koleksiyonu tamamlayanlara sürpriz hediye.",
    image: IMAGES.aralikBardaklar, launchUrl: "",
  }, null, "pending", { send_at: tomorrowAt(13, 10, 30), createdDaysAgo: 3 }),
  schedRow(uuidFrom(R), {
    title: "Yeni yıl, yeni kart 🎉",
    message: "2027'nin ilk kahvesi Monarch'tan! 1 Ocak'ta ilk QR'ında kartına 2 damga birden ekleniyor.",
    image: IMAGES.aralikBardaklar, launchUrl: "/(tabs)/qr",
  }, null, "pending", { send_at: new Date(Date.parse("2027-01-01T09:00:00Z") - TR).toISOString(), createdDaysAgo: 2 }),
  schedRow(uuidFrom(R), {
    title: "Ay sonu çekirdek fırsatı ☕📦",
    message: "Ayın son günü Ethiopia Yirgacheffe ve Monarch House Blend 250g paketlerde %15 indirim. Evde de Monarch tadı!",
    image: IMAGES.latteMakaron, launchUrl: "/(modals)/products",
  }, { freq: "monthly", time: "11:00", day: 31 }, "pending", {
    run_count: 3, createdDaysAgo: 98,
    result: { outcome: "sent", at: new Date(Date.parse(`${trYmd(Date.now()).slice(0, 7)}-01T00:00:00Z`) - TR - DAY + 11 * HOUR + 4 * 60000).toISOString(), recipients: 131 },
  }),
  schedRow(uuidFrom(R), {
    title: "Akşam molası: Cold Brew saati 🌙",
    message: "Hafta içi 17:00–19:00 arası Cold Brew ve Iced Americano'da damgalar çift. İş çıkışı uğra!",
    image: IMAGES.dondurmaTabela, launchUrl: "/(modals)/products",
    segment: "regulars", segmentParams: { min_visits: 4 },
  }, { freq: "weekly", time: "16:30", days: [2, 4] }, "paused", {
    run_count: 12, createdDaysAgo: 120,
    result: { outcome: "sent", at: daysAgo(19, 16), recipients: 38 },
  }),
];

// ---------------------------------------------------------------- taslaklar
const draft = (d, payload) => {
  const at = daysAgo(d.days, d.h);
  return {
    id: uuidFrom(R),
    payload: {
      subtitle: "", image: "", launchUrl: "", saveInApp: true, segment: "all", segmentParams: {},
      timing: { mode: "now", sendAtLocal: "", rec: { freq: "weekly", time: "10:00", days: [1], day: 1, month: 1, start: "", end: "never", until: "", count: 10 } },
      ...payload,
    },
    created_by: ADMIN.id,
    created_at: daysAgo(d.days + 1, d.h),
    updated_at: at,
  };
};
const notification_drafts = [
  draft({ days: 0.1, h: 11 }, {
    title: "Kar yağdı, sıcak çikolata zamanı ❄️",
    subtitle: "White Chocolate Mocha ile ısın",
    message: "Dışarısı soğuk, içerisi Monarch sıcaklığında. White Chocolate Mocha'da bugün damgalar çift!",
    image: IMAGES.aralikBardaklar, launchUrl: "/(modals)/products",
  }),
  draft({ days: 1, h: 15 }, {
    title: "Yılbaşı hediye paketi 🎁",
    message: "Sevdiklerine Ethiopia Yirgacheffe + Kırmızı Aralık bardak hediye paketi. Şubelerde sınırlı sayıda!",
    image: IMAGES.latteMakaron,
    timing: { mode: "later", sendAtLocal: (() => { const d = new Date(Date.now() + 5 * DAY); d.setHours(12, 0, 0, 0); const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T12:00`; })(), rec: { freq: "weekly", time: "10:00", days: [1], day: 1, month: 1, start: "", end: "never", until: "", count: 10 } },
  }),
  draft({ days: 3, h: 10 }, {
    title: "Çarşamba tatlı molası 🍰",
    message: "Her çarşamba Frambuazlı Cheesecake yanında Americano %20 indirimli.",
    image: IMAGES.tiramisuLatte, launchUrl: "/(modals)/products",
    timing: { mode: "repeat", sendAtLocal: "", rec: { freq: "weekly", time: "14:00", days: [3], day: 1, month: 1, start: "", end: "count", until: "", count: 8 } },
  }),
  draft({ days: 6, h: 17 }, {
    title: "Bir kahve daha, bedava kahve! ☕",
    message: "Kartında 9 damga var — bir sonraki ziyaretinde kahven bizden.",
    segment: "near_reward", segmentParams: { stamps_left: 1 }, launchUrl: "/(modals)/free-coffees",
  }),
  draft({ days: 12, h: 13 }, {
    title: "Barista Ninja'da rekor kır 🥷",
    message: "",
    launchUrl: "/games/barista-ninja",
  }),
];

// ---------------------------------------------------------------- AI kampanyaları
const CAMP_COPY = {
  never_scanned: [
    { angle: "Hoş geldin hediyesi", title: "İlk kahven seni bekliyor ☕", message: "Monarch'a katıldın ama henüz tanışmadık! İlk QR'ında {gift}. Monarch Latte ile başlamaya ne dersin?" },
    { angle: "Merak uyandırma", title: "Kartın hâlâ bomboş 👀", message: "Dijital kartın ilk damgasını bekliyor. Bu hafta uğra, {gift} — Brewed with passion, served with love 💚" },
  ],
  one_visit: [
    { angle: "Tekrar davet", title: "Bir kahve daha içelim mi? ☕", message: "Geçen sefer seni ağırlamak çok güzeldi. Bu hafta tekrar uğra, {gift}." },
    { angle: "Ürün önerisi", title: "Bu sefer Flat White dene 🤎", message: "İlk ziyaretinden sonra seni özledik! Baristalarımızın favorisi Flat White seni bekliyor; {gift}." },
  ],
  near_reward: [
    { angle: "Az kaldı", title: "Bedava kahvene 1 adım! 🎁", message: "Kartın neredeyse dolu. Bir uğrayışta Monarch Filtre Kahve bizden; üstelik {gift}." },
    { angle: "Aciliyet", title: "Kartını bu hafta tamamla ⏳", message: "Son damgalar en tatlısı! Bu hafta gel, kartını doldur; {gift}." },
  ],
  lapsed: [
    { angle: "Özlem", title: "Seni özledik 💚", message: "Bir süredir yoksun, masan hâlâ yerinde. Sıcacık bir Caramel Macchiato için gel; {gift}." },
    { angle: "Yenilik", title: "Menüde yeni şeyler var 🍓", message: "Sen yokken Berry Hibiscus Frozen ve Tiramisu geldi! Tatmaya gel, {gift}." },
  ],
  regulars: [
    { angle: "Teşekkür", title: "İyi ki varsın ☕💚", message: "Bu ay bizi en çok ziyaret edenlerdensin. Küçük bir teşekkür: {gift}." },
    { angle: "Ayrıcalık", title: "Müdavimlere özel sürpriz 🎉", message: "Monarch müdavimlerine özel: {gift}. Bir sonraki Frambuazlı Cheesecake'ın yanına yakışır!" },
  ],
  churn_risk: [
    { angle: "Sıcak hatırlatma", title: "Kahven soğumadan gel ☕", message: "Son zamanlarda seni daha az görüyoruz. Masan, latten ve {gift} seni bekliyor 💚" },
    { angle: "Hediye odaklı", title: "Sana küçük bir hediyemiz var 🎁", message: "Seni özledik! Bu hafta uğrarsan {gift}. Brewed with passion, served with love, kahven bizde." },
  ],
  all: [
    { angle: "Kampanya duyurusu", title: "Coffee City başladı 🏙️", message: "Bu hafta tüm şubelerde Coffee City günleri: {gift}. QR'ını okutmayı unutma!" },
    { angle: "Mevsimsel", title: "Kırmızı Aralık bardakları geldi ❤️", message: "Yılbaşı koleksiyonu raflarda! Sıcak içeceğini Kırmızı Aralık bardağında al, {gift}." },
  ],
};
const giftText = (t, a, days) =>
  t === "stamps" ? `kartına ${a} damga hediye`
  : t === "free_coffee" ? `${a} bedava kahve hesabında`
  : t === "discount" ? `%${a} indirim ${days} gün geçerli`
  : "seni güzel bir fincan bekliyor";

let regenCount = 0;
function writeVariants(segment, reward_type, reward_amount, reward_valid_days, { note = "", alt = 0 } = {}) {
  const set = CAMP_COPY[segment] || CAMP_COPY.all;
  const gift = giftText(reward_type, reward_amount, reward_valid_days);
  const short = /kısa|kisa/i.test(note);
  const weekend = /hafta ?sonu/i.test(note);
  const prods = ["Monarch Latte", "Flat White", "White Chocolate Mocha", "Iced Latte", "Raspberry Macaron Iced Latte", "Cold Brew"];
  return set.map((v, i) => {
    let title = v.title;
    let message = v.message.replace("{gift}", gift);
    if (alt) {
      const p = prods[(alt + i) % prods.length];
      title = i === 0 ? `${p} keyfi seni bekliyor ☕` : `Bu hafta ${p} senden değil bizden 💚`;
      message = short
        ? `${p} seni bekliyor: ${gift}!`
        : `${message} Bugün ${p} denemeye ne dersin?`;
    } else if (short) {
      message = `${title.replace(/\s*[^\p{L}\p{N}]+$/u, "")}: ${gift}.`;
    }
    if (weekend) message = /hafta sonu/i.test(message) ? message : `${message} Hafta sonu görüşelim!`;
    return { key: i === 0 ? "A" : "B", angle: v.angle, title: title.slice(0, 60), message: message.slice(0, 180) };
  });
}

const results = (aud, holdoutPct, ab, rateA, rateB, rateH, final, perks = null) => {
  const hold = Math.floor((aud * holdoutPct) / 100);
  const recv = aud - hold;
  const v = {};
  const mk = (n, rate) => ({ recipients: n, converted: Math.round((n * rate) / 100), rate: n ? +((Math.round((n * rate) / 100) * 100) / n).toFixed(1) : 0 });
  if (ab) { v.A = mk(Math.ceil(recv / 2), rateA); v.B = mk(Math.floor(recv / 2), rateB); } else v.A = mk(recv, rateA);
  if (hold) v.holdout = mk(hold, rateH);
  return { final, variants: v, ...(perks != null ? { perks_used: perks } : {}), measured_at: nowIso() };
};

const REPORT_ID = uuidFrom(R);
const campRow = (o) => {
  const variants = writeVariants(o.segment, o.reward_type, o.reward_amount, o.reward_valid_days ?? 14);
  return {
    id: uuidFrom(R),
    report_id: o.report_id ?? null,
    recommendation_key: o.recommendation_key ?? null,
    name: o.name,
    segment: o.segment,
    segment_params: o.segment_params || { exclude_recent_days: 14 },
    variants: o.variants || variants,
    chosen_variant: o.chosen_variant || "A",
    ab_test: !!o.ab_test,
    holdout_pct: o.holdout_pct ?? 10,
    reward_type: o.reward_type,
    reward_amount: o.reward_amount,
    reward_valid_days: o.reward_valid_days ?? 14,
    measure_days: o.measure_days ?? 14,
    status: o.status,
    audience_count: o.audience_count,
    results: o.results || null,
    created_by: o.created_by === undefined ? ADMIN.id : o.created_by,
    sent_by: o.status === "sent" ? ADMIN.id : null,
    created_at: daysAgo(o.createdDaysAgo, 10),
    updated_at: daysAgo(o.sentDaysAgo ?? o.createdDaysAgo, 11),
    sent_at: o.status === "sent" ? daysAgo(o.sentDaysAgo, 11) : null,
  };
};

const campaigns = [
  campRow({
    name: "Kartı dolmak üzere olanlar — Aralık", segment: "near_reward", segment_params: { stamps_left: 2, exclude_recent_days: 14 },
    reward_type: "none", reward_amount: 0, status: "draft", audience_count: segmentCount("near_reward", { stamps_left: 2 }),
    createdDaysAgo: 1, report_id: REPORT_ID, recommendation_key: "near_reward_push", ab_test: true,
  }),
  campRow({
    name: "Seni özledik", segment: "churn_risk", segment_params: { min_score: 60, exclude_recent_days: 14 },
    reward_type: "stamps", reward_amount: 2, reward_valid_days: 10, status: "draft",
    audience_count: segmentCount("churn_risk", { min_score: 60 }), createdDaysAgo: 2, created_by: null,
  }),
  campRow({
    name: "Gelmeyi bırakan müdavimler (30–60 gün)", segment: "lapsed", segment_params: { min_days: 30, max_days: 60, exclude_recent_days: 14 },
    reward_type: "stamps", reward_amount: 2, status: "sent", audience_count: 21, ab_test: true, holdout_pct: 10,
    createdDaysAgo: 12, sentDaysAgo: 11, report_id: REPORT_ID, recommendation_key: "lapsed_stamps",
    results: results(21, 10, true, 31, 22, 6, false),
  }),
  campRow({
    name: "Seni özledik — Kasım", segment: "churn_risk", segment_params: { min_score: 65, exclude_recent_days: 14 },
    reward_type: "free_coffee", reward_amount: 1, reward_valid_days: 10, status: "sent", audience_count: 17, holdout_pct: 10,
    createdDaysAgo: 26, sentDaysAgo: 25, created_by: null, results: results(17, 10, false, 41, 0, 0, true),
  }),
  campRow({
    name: "Hiç gelmeyenlere hoş geldin", segment: "never_scanned", segment_params: { min_days: 14, exclude_recent_days: 14 },
    reward_type: "stamps", reward_amount: 2, status: "sent", audience_count: 14, holdout_pct: 0,
    createdDaysAgo: 31, sentDaysAgo: 30, results: results(14, 0, false, 29, 0, 0, true),
  }),
  campRow({
    name: "Sadık müdavimlere teşekkür", segment: "regulars", segment_params: { min_visits: 4, exclude_recent_days: 14 },
    reward_type: "discount", reward_amount: 15, reward_valid_days: 14, status: "sent", audience_count: 46, holdout_pct: 10, ab_test: true,
    createdDaysAgo: 53, sentDaysAgo: 52, results: results(46, 10, true, 72, 64, 58, true, 27),
  }),
  campRow({
    name: "Coffee City lansmanı", segment: "all", segment_params: { exclude_recent_days: 0 },
    reward_type: "none", reward_amount: 0, status: "sent", audience_count: 131, holdout_pct: 10,
    createdDaysAgo: 42, sentDaysAgo: 41, results: results(131, 10, false, 47, 0, 39, true),
  }),
];

// ---------------------------------------------------------------- AI raporu
function heatmap90() {
  const cells = new Map();
  walkHours(Date.now() - 90 * DAY, Date.now(), (_y, h, dow, v) => {
    const k = `${dow}-${h}`;
    cells.set(k, (cells.get(k) || 0) + v);
  });
  return [...cells.entries()].map(([k, v]) => {
    const [dow, hour] = k.split("-").map(Number);
    return { dow, hour, visits: Math.round(v / 1.15) };
  });
}

function buildReport({ trigger = "cron", createdAt = null, variant = 0 } = {}) {
  const now = Date.now();
  const monthStart = Date.parse(`${trYmd(now).slice(0, 7)}-01T00:00:00Z`) - TR;
  const prevMonthStart = Date.parse(`${trYmd(monthStart - DAY).slice(0, 7)}-01T00:00:00Z`) - TR;
  const lastMonth = coffeesBetween(prevMonthStart, monthStart);
  const monthBefore = coffeesBetween(Date.parse(`${trYmd(prevMonthStart - DAY).slice(0, 7)}-01T00:00:00Z`) - TR, prevMonthStart);
  const growth = monthBefore ? Math.round(((lastMonth - monthBefore) / monthBefore) * 100) : 0;
  const a = {
    lapsed: segmentCount("lapsed", { min_days: 30, max_days: 60 }),
    never: segmentCount("never_scanned", { min_days: 14 }),
    near: segmentCount("near_reward", { stamps_left: 2 }),
    regulars: segmentCount("regulars", { min_visits: 4 }),
    churn: segmentCount("churn_risk", { min_score: 60 }),
    one: segmentCount("one_visit", { min_days: 7 }),
  };
  const sat = Math.round(DOW_F[6] / DOW_F[1] * 100 - 100);
  const recs = [
    { key: "lapsed_stamps", title: "Gelmeyi bırakan müdavimleri geri kazan", segment: "lapsed", segment_params: { min_days: 30, max_days: 60, exclude_recent_days: 14 },
      reward_type: "stamps", reward_amount: 2, reward_valid_days: 14, timing: "Salı 10:30 (sabah kahvesi öncesi)", ab_test: true,
      why: `Son 30–60 gündür uğramayan ${a.lapsed} müdavim var; geçen ay aynı segmente giden 2 damgalı bildirim, kontrol grubuna göre 4 kat daha fazla geri dönüş getirdi.`,
      expected: `${Math.max(2, Math.round(a.lapsed * 0.27))}–${Math.max(3, Math.round(a.lapsed * 0.34))} kişinin 14 gün içinde geri gelmesi` },
    { key: "near_reward_push", title: "Kartı dolmak üzere olanlara hatırlatma", segment: "near_reward", segment_params: { stamps_left: 2, exclude_recent_days: 14 },
      reward_type: "none", reward_amount: 0, reward_valid_days: 14, timing: "Cuma 16:00", ab_test: true,
      why: `${a.near} kişinin bedava kahveye 1–2 damgası kaldı. Hediyesiz bir hatırlatma bile bu grupta ziyareti öne çekiyor; maliyeti sıfır.`,
      expected: "Hafta sonu ziyaretlerinde %8–12 artış" },
    { key: "never_welcome", title: "Kayıt olup hiç gelmeyenlere hoş geldin", segment: "never_scanned", segment_params: { min_days: 14, exclude_recent_days: 14 },
      reward_type: "free_coffee", reward_amount: 1, reward_valid_days: 10, timing: "Pazartesi 09:00", ab_test: false,
      why: `${a.never} üye uygulamayı indirip hiç QR okutmadı. İlk ziyareti tetiklemek için tek bedava kahve, yeni müşterinin ilk ay harcamasıyla kendini fazlasıyla amorti ediyor.`,
      expected: `${Math.max(2, Math.round(a.never * 0.25))} yeni müşterinin ilk ziyareti` },
    { key: "regulars_thanks", title: "Sadık müdavimlere yılbaşı teşekkürü", segment: "regulars", segment_params: { min_visits: 4, exclude_recent_days: 14 },
      reward_type: "discount", reward_amount: 15, reward_valid_days: 14, timing: "20 Aralık, Kırmızı Aralık haftası açılışı", ab_test: false,
      why: `Ayda 4+ kez gelen ${a.regulars} müdavim cironun yaklaşık %${55 + (variant % 5)}'ini getiriyor. Kırmızı Aralık bardaklarıyla birleşen %15 indirim, yılbaşı haftasında sepet tutarını yükseltir.`,
      expected: "Sepet başına +1 tatlı (Frambuazlı Cheesecake / Tiramisu)" },
  ].map((r) => ({ ...r, segment_title: segTitle(r.segment), audience: segmentCount(r.segment, r.segment_params) }));

  const report = {
    summary: `${trigger === "manual" ? "Güncel analiz" : `${new Date(prevMonthStart + TR + DAY).toLocaleDateString("tr-TR", { month: "long", timeZone: "UTC" }).replace(/^./, (x) => x.toLocaleUpperCase("tr-TR"))} özeti`}: uygulama üzerinden ${lastMonth.toLocaleString("tr-TR")} kahve satıldı (önceki aya göre ${growth >= 0 ? "+" : ""}%${growth}). Cumartesi günleri pazartesiye göre %${sat} daha yoğun; en kalabalık saatler hafta içi 08–10 ve 17–18. Kırmızı Aralık yılbaşı koleksiyonu ve soğuk havayla birlikte sıcak içecek payı yükseliyor. ${a.churn} müdavimde ziyaret sıklığı düşüyor — erken müdahale için doğru zaman.`,
    highlights: [
      { value: lastMonth.toLocaleString("tr-TR"), label: "kahve (geçen ay)", note: `${growth >= 0 ? "▲" : "▼"} %${Math.abs(growth)} önceki aya göre` },
      { value: String(membersAt(now)), label: "aktif üye", note: `${segmentCount("all", {})} kişi bildirim alıyor` },
      { value: `%${sat}`, label: "cumartesi farkı", note: "pazartesiye göre" },
      { value: String(a.churn), label: "risk altındaki müdavim", note: "ziyaret sıklığı belirgin düşen" },
    ],
    insights: [
      { impact: "high", title: "Müdavim kaybı erken sinyal veriyor", detail: `Ayda 4+ kez gelen müşterilerin ${a.churn}'inde son 30 günde ziyaret yarıya indi. Geçen ay "Seni özledik" kampanyası bu gruptan %41 geri dönüş aldı; kontrol grubunda bu oran %6'ydı.` },
      { impact: "high", title: "Hafta sonu öğleden sonra kapasite sınırında", detail: "Cumartesi 15–18 arası saatlik okutma hafta içi ortalamanın 1,6 katı. Bu saatlerde ikinci barista ve hazır Lemon Tart tabanı bekleme süresini düşürür." },
      { impact: "medium", title: "Tatlı + kahve ikilisi sepeti büyütüyor", detail: "Frambuazlı Cheesecake ve Tiramisu alanların %72'si yanında sıcak kahve alıyor. Çarşamba tatlı molası gibi ikili kampanyalar sakin günleri canlandırabilir." },
      { impact: "medium", title: "Kayıt olup gelmeyenler birikiyor", detail: `${a.never} üye uygulamayı indirmiş ama hiç QR okutmamış. Bunların çoğu kasada değil Instagram'dan (${BUSINESS.instagram}) gelmiş; hoş geldin hediyesi ilk ziyareti tetikler.` },
      { impact: "low", title: "Soğuk içecekler kışta da satıyor", detail: "Berry Hibiscus Frozen ve Iced Latte aralıkta bile soğuk içecek satışlarının %40'ını oluşturuyor; menüden kaldırmayın." },
    ],
    recommendations: recs,
    notes: "Kontrol grubu küçük (≤ 5 kişi) olan kampanyalarda dönüşüm farkı istatistiksel olarak kesin değildir.",
  };
  const created = createdAt || new Date(Date.parse(`${trYmd(now).slice(0, 7)}-01T06:05:00Z`) - TR + TR).toISOString();
  return {
    id: variant ? uuid() : REPORT_ID,
    period_month: trYmd(prevMonthStart),
    metrics: {
      coffees_last_month: lastMonth, coffees_prev_month: monthBefore, members: membersAt(now),
      segments: a, heatmap_90d: heatmap90(),
    },
    report,
    model: "gpt-4.1-mini",
    trigger,
    created_by: trigger === "manual" ? ADMIN.id : null,
    created_at: created,
  };
}

let ai_reports = null;
function reportsTable() {
  if (!ai_reports) {
    const prev = buildReport({ createdAt: daysAgo(36, 9) });
    prev.id = uuidFrom(rng(5150));
    ai_reports = [buildReport(), prev];
  }
  return ai_reports;
}

// ============================================================ edge: send-notification
function sendNotification(body, ctx) {
  const db = ctx.db;
  if (!body?.title?.trim?.() || !body?.message?.trim?.()) throw new ctx.MockError("Başlık ve mesaj zorunlu");
  if (body.testSelf) {
    const email = (body.testEmail || "").trim() || null;
    return { success: true, test: true, devices: email ? 1 : 2, recipients: 1, test_email: email };
  }
  const segment = body.segment || "all";
  const params = body.segmentParams || {};
  const payload = {
    type: body.type || "announcement",
    title: body.title, subtitle: body.subtitle || "", message: body.message, image: body.image || "",
    launchUrl: body.launchUrl || "", saveInApp: body.saveInApp !== false, segment, segmentParams: params,
    ...(body.title_en ? { title_en: body.title_en, message_en: body.message_en } : {}),
  };
  const dropDraft = () => {
    if (body.draftId) db.notification_drafts = (db.notification_drafts || []).filter((d) => d.id !== body.draftId);
  };

  // Zamanlanmış / tekrarlayan
  if (body.sendAt || body.recurrence) {
    let sendAt = body.sendAt;
    if (body.recurrence) {
      let runs;
      try { runs = nextRuns(body.recurrence, 1); } catch (e) { throw new ctx.MockError(e.message); }
      if (!runs.length) throw new ctx.MockError("Bu tekrar kuralına göre ileride gönderim yok (bitiş tarihini kontrol et)");
      sendAt = runs[0];
    }
    const list = (db.scheduled_notifications ||= []);
    let row = body.scheduleId ? list.find((r) => r.id === body.scheduleId) : null;
    if (row) {
      Object.assign(row, { payload, recurrence: body.recurrence || null, send_at: sendAt, updated_at: nowIso() });
    } else {
      row = {
        id: uuid(), payload, recurrence: body.recurrence || null, send_at: sendAt, status: "pending",
        run_count: 0, result: null, created_by: ctx.user.id, created_at: nowIso(), updated_at: nowIso(),
      };
      list.unshift(row);
    }
    dropDraft();
    return { success: true, scheduled: true, id: row.id, send_at: row.send_at, status: row.status };
  }

  // Hemen gönder
  if (body.idempotencyKey && (db.admin_notifications || []).some((r) => r.idempotency_key === body.idempotencyKey)) {
    throw Object.assign(new ctx.MockError("Bu bildirim zaten gönderildi"), { duplicate: true });
  }
  const aud = segment === "all" ? null : segmentCount(segment, params, { pref: true });
  const targeted = aud == null ? PUSH_TOTAL.reachable : Math.max(0, Math.round(aud * 0.86));
  const legacy = aud == null ? LEGACY : Math.round((aud || 0) * 0.05);
  const inApp = payload.saveInApp ? (aud == null ? membersAt(Date.now()) - 4 : aud) : 0;
  const pcId = uuid();
  (db.push_campaigns ||= []).unshift({
    id: pcId, status: "done", targeted, sent: Math.max(0, targeted - 1), failed: 0, invalid: targeted ? 1 : 0,
    receipts_ok: Math.max(0, targeted - 1), receipts_error: 0, legacy_users: legacy, errors: {}, last_error: null,
  });
  const id = uuid();
  const segStr = segment === "all" ? "all" : `${segment} ${JSON.stringify(params)}`;
  (db.admin_notifications ||= []).unshift({
    id, type: payload.type, title: payload.title, subtitle: payload.subtitle || null, message: payload.message,
    image: payload.image || null, launch_url: payload.launchUrl || null, segment: segStr,
    recipients_count: Math.max(0, targeted - 1) + legacy, in_app_count: inApp, push_campaign_id: pcId,
    schedule_id: null, sent_by: ctx.user.id, created_at: nowIso(), idempotency_key: body.idempotencyKey || null,
  });
  notifStats.set(id, { total: inApp, read: 0 });
  dropDraft();
  return { success: true, recipients: Math.max(0, targeted - 1) + legacy, in_app_count: inApp, queued: false, push_campaign_id: pcId, broadcast_id: id };
}

// ============================================================ edge: ai-campaigns
function aiCampaigns(body, ctx) {
  const db = ctx.db;
  const list = (db.campaigns ||= []);
  const find = (id) => {
    const c = list.find((x) => x.id === id);
    if (!c) throw new ctx.MockError("Kampanya bulunamadı");
    return c;
  };
  const audienceOf = (seg, params) => {
    const ex = Number(params?.exclude_recent_days ?? 14);
    const n = segmentCount(seg, params);
    return Math.max(0, n - (ex > 0 ? Math.round(n * 0.06) : 0));
  };
  switch (body.action) {
    case "generate_report": {
      reportsTable();
      const r = buildReport({ trigger: "manual", createdAt: nowIso(), variant: Date.now() });
      db.ai_reports = [r, ...(db.ai_reports || [])];
      return { success: true, report: r };
    }
    case "preview": {
      if (!CATALOG.some((s) => s.key === body.segment)) throw new ctx.MockError(`Bilinmeyen segment: ${body.segment}`);
      return { success: true, audience: audienceOf(body.segment, body.segment_params || {}) };
    }
    case "draft": {
      const segment = body.segment || "never_scanned";
      if (!CATALOG.some((s) => s.key === segment)) throw new ctx.MockError(`Bilinmeyen segment: ${segment}`);
      const rt = body.reward_type || "none";
      const amt = rt === "none" ? 0 : Number(body.reward_amount) || 1;
      const days = Number(body.reward_valid_days) || 14;
      const params = { exclude_recent_days: 14, ...(body.segment_params || {}) };
      for (const p of CATALOG.find((s) => s.key === segment).params) if (params[p.key] == null) params[p.key] = p.default;
      const c = {
        id: uuid(),
        report_id: body.report_id || null,
        recommendation_key: body.recommendation_key || null,
        name: body.name || `${segTitle(segment)} — ${new Date().toLocaleDateString("tr-TR", { month: "long" })}`,
        segment, segment_params: params,
        variants: writeVariants(segment, rt, amt, days, { note: body.goal || "", alt: regenCount++ % 3 === 0 ? 0 : regenCount }),
        chosen_variant: "A",
        ab_test: !!body.ab_test,
        holdout_pct: 10,
        reward_type: rt, reward_amount: amt, reward_valid_days: days,
        measure_days: 14,
        status: "draft",
        audience_count: audienceOf(segment, params),
        results: null,
        created_by: ctx.user.id, sent_by: null,
        created_at: nowIso(), updated_at: nowIso(), sent_at: null,
      };
      list.unshift(c);
      return { success: true, campaign: c };
    }
    case "update": {
      const c = find(body.campaign_id);
      if (c.status !== "draft") throw new ctx.MockError("Gönderilmiş kampanya düzenlenemez");
      const keys = ["name", "segment", "segment_params", "reward_type", "reward_amount", "reward_valid_days", "variants", "chosen_variant", "ab_test", "holdout_pct", "measure_days"];
      for (const k of keys) if (body[k] !== undefined) c[k] = body[k];
      if (c.reward_type === "none") c.reward_amount = 0;
      c.audience_count = audienceOf(c.segment, c.segment_params);
      c.updated_at = nowIso();
      return { success: true, campaign: c };
    }
    case "regenerate": {
      const c = find(body.campaign_id);
      regenCount++;
      c.variants = writeVariants(c.segment, c.reward_type, c.reward_amount, c.reward_valid_days, { note: body.note || "", alt: regenCount });
      c.updated_at = nowIso();
      return { success: true, campaign: c };
    }
    case "test_send": {
      find(body.campaign_id);
      return { success: true, push: { sent: 1 }, in_app: true };
    }
    case "send": {
      const c = find(body.campaign_id);
      if (c.status !== "draft") throw new ctx.MockError("Bu kampanya zaten gönderildi");
      const aud = audienceOf(c.segment, c.segment_params);
      if (!aud) throw new ctx.MockError("Bu segmentte şu an kimse yok");
      const hold = Math.floor((aud * Number(c.holdout_pct || 0)) / 100);
      Object.assign(c, {
        status: "sent", audience_count: aud, sent_at: nowIso(), sent_by: ctx.user.id, updated_at: nowIso(),
        results: { final: false, variants: {}, measured_at: nowIso() },
      });
      return { success: true, audience: aud, holdout: hold, campaign: c };
    }
    case "refresh": {
      const c = find(body.campaign_id);
      if (c.status === "sent") {
        const hours = (Date.now() - new Date(c.sent_at).getTime()) / HOUR;
        const ramp = clampN(hours / (24 * 5), 0.08, 1);
        const base = { none: 18, stamps: 30, free_coffee: 40, discount: 34 }[c.reward_type] || 20;
        c.results = results(
          c.audience_count || 0, Number(c.holdout_pct || 0), !!c.ab_test,
          base * ramp, (base - 7) * ramp, 6 * ramp,
          Date.now() > new Date(c.sent_at).getTime() + (c.measure_days || 14) * DAY,
          c.reward_type === "discount" ? Math.round((c.audience_count || 0) * 0.3 * ramp) : null,
        );
        c.updated_at = nowIso();
      }
      return { success: true, campaign: c };
    }
    case "cancel": {
      const c = find(body.campaign_id);
      c.status = "cancelled";
      c.updated_at = nowIso();
      return { success: true };
    }
    default:
      throw new ctx.MockError(`Bilinmeyen işlem: ${body.action}`);
  }
}

// ============================================================ personel hedefi
function myStaffProgress(_args, ctx) {
  const uid = ctx.user.id;
  const me = STAFF.find((s) => s.id === uid) || ADMIN;
  const row = (ctx.db.staff_goals || []).find((g) => g.staff_id === uid || g.user_id === uid);
  const goals = {
    day: row?.day_target ?? 3,
    week: row?.week_target ?? 15,
    month: row?.month_target ?? 55,
  };
  const now = Date.now();
  const today = trYmd(now);
  const d = new Date(`${today}T12:00:00Z`);
  const dom = d.getUTCDate();
  const dow = (d.getUTCDay() + 6) % 7; // 0 = pzt
  const hourFrac = clampN((trHour(now) - 8) / 14, 0, 1);
  const done = {
    day: Math.round(goals.day * 0.95 * hourFrac + (h01(`sd:${today}`) < 0.5 ? 0 : 0.4)),
    week: 0,
    month: 0,
  };
  done.week = Math.max(done.day, Math.round(goals.week * ((dow + hourFrac) / 7) * 1.08));
  const dim = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  // Ay başında geçen ayın son günlerinden gelen ivme: hedefin önünde.
  done.month = Math.max(done.week, Math.round(goals.month * ((dom - 1 + hourFrac) / dim) * 1.12 + 2));
  const fee = row?.fee_per_member ?? 40;
  const bonus = row?.bonus_amount ?? 3000;
  const th = row?.bonus_threshold_pct ?? 80;
  const pct = goals.month ? (done.month * 100) / goals.month : 0;
  const elig = pct >= th;
  const accr = Math.round((bonus * Math.min(100, pct)) / 100);
  return {
    first_name: me.first_name,
    goals,
    done,
    pay: {
      fee_per_member: fee,
      bonus_amount: bonus,
      threshold_pct: th,
      month_pct: Math.round(pct * 10) / 10,
      eligible: elig,
      earned_fee: done.month * fee,
      accrued_bonus: accr,
      accrued_total: done.month * fee + accr,
      earned_bonus: elig ? accr : 0,
      earned_total: done.month * fee + (elig ? accr : 0),
    },
  };
}

// ============================================================ dışa aktarım
const tables = {
  notification_drafts,
  scheduled_notifications,
  admin_notifications,
  push_campaigns,
  campaigns,
};
Object.defineProperty(tables, "ai_reports", { enumerable: true, get: reportsTable });

export default {
  tables,
  rpc: {
    analytics_series: (a) => analyticsSeries(a),
    analytics_hourly: (a) => analyticsHourly(a),
    analytics_top_users: (a) => topUsers(a),
    analytics_staff: (a) => analyticsStaff(a),
    analytics_acquisition: (a) => acquisition(a),
    analytics_app_opens: (a) => appOpens(a),
    analytics_games_detail: (a) => gamesDetail(a),
    analytics_blog_detail: (a, ctx) => blogDetail(a, ctx),

    campaign_segment_catalog: () => CATALOG,
    campaign_segment_count: (a) => segmentCount(a.p_segment, a.p_params || {}),
    notification_segment_count: (a, ctx) => {
      if (!CATALOG.some((s) => s.key === a.p_segment)) throw new ctx.MockError(`Bilinmeyen segment: ${a.p_segment}`);
      return segmentCount(a.p_segment, a.p_params || {}, { pref: true });
    },
    notification_preview_runs: (a, ctx) => {
      try {
        return nextRuns(a.p_recurrence, Number(a.p_n) || 4);
      } catch (e) {
        throw new ctx.MockError(e.message);
      }
    },
    admin_push_token_summary: () => ({ ...PUSH_TOTAL }),
    admin_push_campaign_stats: (a, ctx) => {
      const ids = new Set(a.p_ids || []);
      return (ctx.db.push_campaigns || []).filter((c) => ids.has(c.id));
    },
    admin_notification_stats: (a, ctx) => {
      const ids = a.p_ids ? new Set(a.p_ids) : null;
      return (ctx.db.admin_notifications || [])
        .filter((r) => !ids || ids.has(r.id))
        .map((r) => {
          const s = notifStats.get(r.id) || { total: r.in_app_count || 0, read: 0 };
          // Yeni gönderimlerde okunma zamanla artar.
          const ageH = (Date.now() - new Date(r.created_at).getTime()) / HOUR;
          const read = s.read || Math.round(s.total * clampN(ageH / 48, 0, 1) * 0.42 + Math.min(s.total, ageH * 60 > 5 ? 3 : 0));
          return { broadcast_id: r.id, total_count: s.total, read_count: Math.min(s.total, read) };
        })
        .filter((r) => r.total_count > 0);
    },
    my_staff_progress: (a, ctx) => myStaffProgress(a, ctx),
  },
  functions: {
    "send-notification": (body, ctx) => sendNotification(body, ctx),
    "ai-campaigns": (body, ctx) => aiCampaigns(body, ctx),
  },
};

// Diğer alanlar (ör. churn_overview) aynı segment mantığını kullanabilsin.
export { segmentUsers, segmentCount, CATALOG as SEGMENT_CATALOG, nextRuns };
