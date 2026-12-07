// Müşteriler & Operasyon — Kahve Dostları, Kullanıcılar, Öğrenci Doğrulama,
// Seviye İndirimleri, Panel Kullanıcıları, QR ekranı.
// Bkz. src/mock/index.js (alan modülü sözleşmesi).
import { rng, uuidFrom, uuid, daysAgo, hoursAgo, minutesAgo, MockError, T, OPEN_BRANCHES, currentBranch, BRANCH_FACTOR } from "../util";
import { CUSTOMERS, STAFF, ADMIN } from "../customers";

const r = rng(91021);

// ----------------------------------------------------------------- seviyeler

/** app_settings.loyalty_tiers — yalnız bu alanın sayfaları okur/yazar. */
const LOYALTY_TIERS = [
  { key: "bronz", name: "Classic", threshold: 0, discount: 0, color: "#7A8B6F", icon: "cafe" },
  { key: "gumus", name: "Silver", threshold: 25, discount: 5, color: "#8E939E", icon: "ribbon" },
  { key: "gold", name: "Gold", threshold: 60, discount: 10, color: "#178A4E", icon: "star" },
  { key: "platin", name: "Diamond", threshold: 120, discount: 15, color: "#0F5132", icon: "diamond" },
  { key: "ogrenci", name: "Öğrenci", threshold: 999, discount: 12, color: "#3B7DD8", icon: "medal", student: true },
];

const CUSTOM_ROLE_ROWS = [
  { id: "role-barista", name: "Barista", default_free_coffees: 2, color: "#178A4E", tier: "gold", created_at: daysAgo(300) },
  { id: "role-influencer", name: "Influencer", default_free_coffees: 5, color: "#C2185B", tier: "platin", created_at: daysAgo(210) },
  { id: "role-kurumsal", name: "Kurumsal", default_free_coffees: 3, color: "#5E6E86", tier: "gumus", created_at: daysAgo(160) },
  { id: "role-ogrenci", name: "Öğrenci", default_free_coffees: 0, color: "#3B7DD8", tier: "ogrenci", created_at: daysAgo(120) },
];

// ----------------------------------------------------------------- öğrenci başvuruları

const studentPool = CUSTOMERS.filter((c) => c.is_student && c.is_active);
const nonStudents = CUSTOMERS.filter((c) => !c.is_student && c.is_active && c.total_coffees < 60);

const APPROVED_USERS = studentPool.slice(0, 22);
const PENDING_USERS = nonStudents.slice(0, 7);
const REJECTED_USERS = [...nonStudents.slice(0, 3), ...nonStudents.slice(7, 10)]; // ilk 3'ü yeniden başvurmuş

const REJECT_REASONS = [
  "Belge güncel değil",
  "Belge okunmuyor veya eksik",
  "Öğrenci belgesi değil",
  "Belgedeki ad hesapla uyuşmuyor",
  "Belge güncel değil",
  "Lütfen e-Devlet'ten alınmış barkodlu belge yükle",
];

const STUDENT_VERIFICATIONS = [];
APPROVED_USERS.forEach((c, i) => {
  const d = r.int(3, 240);
  STUDENT_VERIFICATIONS.push({
    id: uuidFrom(r),
    user_id: c.id,
    status: "approved",
    file_key: `student-docs/${c.id}.pdf`,
    file_size: r.int(90, 1400) * 1024,
    created_at: daysAgo(d + 1, r.int(9, 22)),
    reviewed_at: daysAgo(d, r.int(9, 20)),
    reviewed_by: i % 3 === 0 ? STAFF[1].id : ADMIN.id,
    reject_reason: null,
  });
});
REJECTED_USERS.forEach((c, i) => {
  const d = i < 3 ? r.int(4, 12) : r.int(6, 90);
  STUDENT_VERIFICATIONS.push({
    id: uuidFrom(r),
    user_id: c.id,
    status: "rejected",
    file_key: null,
    file_size: r.int(60, 900) * 1024,
    created_at: daysAgo(d + 1, r.int(9, 22)),
    reviewed_at: daysAgo(d, r.int(9, 20)),
    reviewed_by: ADMIN.id,
    reject_reason: REJECT_REASONS[i % REJECT_REASONS.length],
  });
});
PENDING_USERS.forEach((c, i) => {
  STUDENT_VERIFICATIONS.push({
    id: uuidFrom(r),
    user_id: c.id,
    status: "pending",
    file_key: `student-docs/${c.id}-${i}.pdf`,
    file_size: r.int(120, 2400) * 1024,
    created_at: i < 2 ? minutesAgo(25 + i * 70) : hoursAgo(4 + i * 9),
    reviewed_at: null,
    reviewed_by: null,
    reject_reason: null,
  });
});

// ----------------------------------------------------------------- profiller

const approvedIds = new Set(APPROVED_USERS.map((c) => c.id));
const withFree = (p) => ({ ...p, free_coffees_available: Math.max(0, (p.free_coffees_earned || 0) - (p.free_coffees_used || 0)) });

const asciiTr = (x) =>
  x.toLocaleLowerCase("tr").replace(/ı/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g")
    .replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c");

const customerProfiles = CUSTOMERS.map((c) => {
  const p = { ...c };
  // Sabit müdavimlerin (ad sonradan değişti) e-postası adlarıyla uyuşsun.
  const local = `${asciiTr(c.first_name)}.${asciiTr(c.last_name)}`;
  if (!c.email.startsWith(local)) p.email = c.email.replace(/^[^@]*?(\d*)@/, `${local}$1@`);
  p.is_student = approvedIds.has(c.id);
  if (p.is_student) p.forced_tier = "ogrenci";
  else if (c.custom_role === "Influencer") p.forced_tier = "platin";
  else if (c.custom_role === "Barista") p.forced_tier = "gold";
  return withFree(p);
});

const staffProfiles = STAFF.map((s, i) => withFree({
  id: s.id,
  member_code: `MC${String(10001 + i).padStart(6, "0")}`,
  first_name: s.first_name,
  last_name: s.last_name,
  email: s.email,
  phone: `+90 532 4${10 + i}0 ${20 + i * 3} ${40 + i}`,
  role: s.role,
  custom_role: s.role === "staff" && /Barista|Vardiya/.test(s.title) ? "Barista" : null,
  forced_tier: s.role === "staff" ? "gold" : null,
  is_active: true,
  is_student: false,
  current_stamps: (i * 3) % 10,
  total_coffees: 12 + i * 9,
  free_coffees_earned: 1 + i,
  free_coffees_used: 1 + i,
  admin_sort_priority: 0,
  platform: i % 2 ? "android" : "ios",
  app_version: "2.4.1",
  city: "Hatay",
  created_at: daysAgo(400 - i * 30, 10),
  updated_at: daysAgo(i + 1, 14),
  last_seen_at: hoursAgo(i * 5 + 1),
}));

// Kasa test hesabı — panelde her zaman listenin en sonunda (admin_sort_priority=1).
const testProfile = withFree({
  id: "a0d1c6e2-0000-4000-8000-0000000000f1",
  member_code: "MC000001",
  first_name: "Kasa",
  last_name: "Test",
  email: "test@maliscupscoffee.com.tr",
  phone: null,
  role: "user",
  custom_role: null,
  forced_tier: null,
  is_active: true,
  is_student: false,
  current_stamps: 3,
  total_coffees: 43,
  free_coffees_earned: 4,
  free_coffees_used: 4,
  admin_sort_priority: 1,
  platform: "ios",
  app_version: "2.4.1",
  city: "Hatay",
  created_at: daysAgo(410, 9),
  updated_at: daysAgo(2, 11),
  last_seen_at: daysAgo(2, 11),
});

const PROFILES = [...customerProfiles, ...staffProfiles, testProfile];

// ----------------------------------------------------------------- panel yetkileri

const PERMS = {
  [STAFF[1].id]: { qr: "edit", loyalty: "view", users: "edit", students: "edit", feedback: "edit", analytics: "view", discounts: "view" },
  [STAFF[2].id]: { qr: "edit", loyalty: "view" },
  [STAFF[3].id]: { qr: "edit", loyalty: "view" },
  [STAFF[4].id]: { content: "edit", notifications: "edit", feedback: "edit", analytics: "view" },
};
const PANEL_PERMISSIONS = Object.entries(PERMS).flatMap(([user_id, p]) =>
  Object.entries(p).map(([module, level]) => ({ id: `pp-${user_id.slice(-2)}-${module}`, user_id, module, level })),
);
const LAST_SIGN_IN = {
  [STAFF[0].id]: minutesAgo(3),
  [STAFF[1].id]: hoursAgo(2.6),
  [STAFF[2].id]: hoursAgo(5.1),
  [STAFF[3].id]: daysAgo(1, 8),
  [STAFF[4].id]: daysAgo(2, 15),
};

const STAFF_GOALS = [
  { id: "sg-a2", staff_id: STAFF[1].id, day_target: 4, week_target: 25, month_target: 100, fee_per_member: 15, bonus_amount: 2500, bonus_threshold_pct: 80, updated_at: daysAgo(12) },
  { id: "sg-a3", staff_id: STAFF[2].id, day_target: 3, week_target: 18, month_target: 70, fee_per_member: 12, bonus_amount: 1500, bonus_threshold_pct: 80, updated_at: daysAgo(12) },
  { id: "sg-a4", staff_id: STAFF[3].id, day_target: 3, week_target: 18, month_target: 70, fee_per_member: 12, bonus_amount: 1500, bonus_threshold_pct: 85, updated_at: daysAgo(9) },
];

// ----------------------------------------------------------------- QR token geçmişi

const tokenStr = () => uuidFrom(r).replace(/-/g, "");
const QR_TOKENS = Array.from({ length: 14 }, (_, i) => {
  const c = CUSTOMERS[r.int(0, 60)];
  const at = minutesAgo(4 + i * 4 + r.int(0, 3));
  return {
    id: uuidFrom(r),
    token: tokenStr(),
    created_by: i % 3 ? STAFF[2].id : STAFF[1].id,
    coffee_count: r.pick([1, 1, 1, 1, 2, 2, 3]),
    created_at: at,
    expires_at: new Date(new Date(at).getTime() + 60 * 1000).toISOString(),
    used_at: i === 5 ? null : new Date(new Date(at).getTime() + r.int(6, 40) * 1000).toISOString(),
    used_by: i === 5 ? null : c.id,
    result_name: i === 5 ? null : c.first_name,
    result_stamps: c.current_stamps,
    result_total: c.total_coffees,
    result_free_used: false,
    result_earned_free: false,
    result_free_remaining: Math.max(0, c.free_coffees_earned - c.free_coffees_used),
    result_discount: 0,
    result_tier_name: null,
    result_coffee_count: 1,
    result_birthday: false,
    result_promo: null,
  };
});

// ----------------------------------------------------------------- yardımcılar

const findProfile = (db, id) => (db.profiles || []).find((p) => p.id === id);
const syncFree = (p) => {
  p.free_coffees_available = Math.max(0, (p.free_coffees_earned || 0) - (p.free_coffees_used || 0));
  return p;
};
const settingOf = (db, section) => (db.app_settings || []).find((s) => s.section === section)?.value;
const tiersOf = (db) => {
  const v = settingOf(db, "loyalty_tiers");
  return Array.isArray(v) && v.length ? v : LOYALTY_TIERS;
};
const studentTierKey = (db) => tiersOf(db).find((t) => t.student)?.key || "ogrenci";
function tierFor(db, p) {
  const tiers = tiersOf(db);
  if (p.forced_tier) {
    const f = tiers.find((t) => t.key === p.forced_tier);
    if (f) return f;
  }
  return [...tiers]
    .filter((t) => !t.student)
    .sort((a, b) => (a.threshold || 0) - (b.threshold || 0))
    .filter((t) => (p.total_coffees || 0) >= (t.threshold || 0))
    .pop() || null;
}
function loyaltyOf(db) {
  const v = settingOf(db, "loyalty_v2") || {};
  const stamps = Math.max(1, Math.min(50, Number(v.stamps_per_card) || 10));
  const free = Math.max(1, Math.min(10, Number(v.free_per_card) || 1));
  return { stamps, free, maxPerScan: v.enabled === false ? 1 : 20 };
}

// ----------------------------------------------------------------- analiz modeli
// Saatlik okutma eğrisi (TR saati). Deterministik: aynı saat → aynı sayı.
const HOUR_WEIGHT = { 8: 3, 9: 6, 10: 7, 11: 6, 12: 8, 13: 9, 14: 7, 15: 7, 16: 8, 17: 9, 18: 8, 19: 7, 20: 6, 21: 4, 22: 2 };
const TR = 3 * T.HOUR;
function hash(n) {
  let x = (n ^ 0x5bd1e995) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 3266489909) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
// Şube karakterleri: hafta sonu çarpanı, saat profili kayması ve hacim (size/148).
const BRANCH_PROFILE = {
  deniz: { weekend: 1.3, morning: 1, evening: 1 },
  antakya: { weekend: 1.2, morning: 1.1, evening: 1.1 },
  meu: { weekend: 0.45, morning: 1.35, evening: 0.6 }, // üniversite: hafta içi, gündüz
  carsi: { weekend: 1.15, morning: 0.9, evening: 1.2 },
  cevlik: { weekend: 1.6, morning: 0.8, evening: 1.3 }, // sahil: hafta sonu, akşam
  topbogazi: { weekend: 1.45, morning: 1.2, evening: 0.8 }, // yol üstü: sabah, hafta sonu
};
const ACTIVE_BRANCHES = currentBranch() ? [currentBranch()] : OPEN_BRANCHES;
function branchScansInHour(b, bi, hourIdx) {
  const t = hourIdx * T.HOUR + TR;
  const d = new Date(t);
  const hr = d.getUTCHours();
  const w = HOUR_WEIGHT[hr];
  if (!w) return 0;
  if (hourIdx * T.HOUR < Date.parse(b.opened)) return 0;
  const pf = BRANCH_PROFILE[b.key] || BRANCH_PROFILE.deniz;
  const dayIdx = Math.floor(t / T.DAY);
  const dow = d.getUTCDay();
  const seed = bi * 7919;
  const dayMul = (dow === 0 || dow === 6 ? pf.weekend : dow === 5 ? 1.15 : 1) * (0.85 + hash(dayIdx + seed) * 0.3);
  const hourMul = hr < 12 ? pf.morning : hr >= 18 ? pf.evening : 1;
  // Yavaş büyüme: geçmişte biraz daha az trafik.
  const ageDays = (Date.now() - hourIdx * T.HOUR) / T.DAY;
  const growth = Math.max(0.55, 1 - ageDays / 900);
  return w * dayMul * hourMul * growth * (b.size / 148) * (0.7 + hash(hourIdx + seed) * 0.6);
}
function scansInHour(hourIdx) {
  let sum = 0;
  ACTIVE_BRANCHES.forEach((b) => { sum += branchScansInHour(b, OPEN_BRANCHES.indexOf(b), hourIdx); });
  return Math.round(sum);
}
// Panelde simüle edilen canlı okutmalar (QR ekranı) — analize de yansır.
const LIVE_SCANS = [];

/** Model: [from, to) aralığında okutma sayısı. */
export function scansBetween(fromMs, toMs) {
  let total = 0;
  const startH = Math.floor(fromMs / T.HOUR);
  const endH = Math.ceil(toMs / T.HOUR);
  for (let h = startH; h < endH; h++) {
    const hs = h * T.HOUR, he = hs + T.HOUR;
    const overlap = Math.min(he, toMs) - Math.max(hs, fromMs);
    if (overlap <= 0) continue;
    total += scansInHour(h) * (overlap / T.HOUR);
  }
  return Math.round(total);
}

function analyticsSummary({ p_from, p_to } = {}) {
  const firstJoin = Math.min(...CUSTOMERS.map((c) => +new Date(c.created_at)));
  const from = p_from ? +new Date(p_from) : firstJoin;
  const to = Math.min(p_to ? +new Date(p_to) : Date.now(), Date.now());
  if (!(to > from)) {
    return { scans: 0, free_given: 0, cards_completed: 0, unique_users: 0, new_users: 0, game_players: 0, game_plays: 0, fal_readers: 0, fal_total: 0, quest_claims: 0, quest_eligible: 0 };
  }
  const live = LIVE_SCANS.filter((s) => s.at >= from && s.at < to);
  const scans = scansBetween(from, to) + live.length;
  const seed = hash(Math.floor(from / T.HOUR) ^ Math.floor(to / T.MIN));
  const free_given = Math.round(scans * (0.085 + seed * 0.02)) + live.filter((s) => s.redeem).length;
  const cards_completed = Math.round(scans * (0.08 + seed * 0.02)) + live.filter((s) => s.card).length;
  const base = CUSTOMERS.filter((c) => c.is_active).length;
  const unique_users = Math.min(base, Math.max(scans ? 1 : 0, Math.round(base * (1 - Math.exp(-scans / (160 * BRANCH_FACTOR))))));
  const new_users = CUSTOMERS.filter((c) => {
    const t = +new Date(c.created_at);
    return t >= from && t < to;
  }).length;
  const game_players = Math.round(unique_users * (0.38 + seed * 0.08));
  const fal_readers = Math.round(unique_users * (0.22 + seed * 0.06));
  return {
    scans,
    free_given,
    cards_completed,
    unique_users,
    new_users,
    game_players,
    game_plays: Math.round(game_players * (3.2 + seed)),
    fal_readers,
    fal_total: Math.round(fal_readers * 1.6),
    quest_claims: Math.round(unique_users * 0.3),
    quest_eligible: Math.round(unique_users * 0.45),
  };
}

// ----------------------------------------------------------------- QR okutma simülasyonu
// Demoda kimse telefonla okutamayacağı için her QR birkaç saniye sonra
// müdavimlerden biri tarafından "okutulur". Panel bunu yoklamayla yakalar.
function simulateScan(db, token) {
  const row = (db.qr_tokens || []).find((t) => t.token === token);
  if (!row || row.used_at || new Date(row.expires_at) < new Date()) return;
  const pool = (db.profiles || []).filter((p) => p.role === "user" && p.is_active !== false && !p.admin_sort_priority);
  if (!pool.length) return;
  // Müdavimler (çok kahve içenler) daha sık gelir.
  const sorted = [...pool].sort((a, b) => (b.total_coffees || 0) - (a.total_coffees || 0));
  const p = Math.random() < 0.6 ? sorted[Math.floor(Math.random() * Math.min(25, sorted.length))] : pool[Math.floor(Math.random() * pool.length)];
  const { stamps, free } = loyaltyOf(db);
  const count = row.coffee_count || 1;
  const avail = Math.max(0, (p.free_coffees_earned || 0) - (p.free_coffees_used || 0));
  const useFree = avail >= count && Math.random() < 0.35;
  let earnedFree = false;
  if (useFree) {
    p.free_coffees_used = (p.free_coffees_used || 0) + count;
  } else {
    const before = p.current_stamps || 0;
    const after = before + count;
    const cards = Math.floor(after / stamps);
    p.current_stamps = after % stamps;
    p.total_coffees = (p.total_coffees || 0) + count;
    if (cards > 0) {
      p.free_coffees_earned = (p.free_coffees_earned || 0) + cards * free;
      earnedFree = true;
    }
  }
  syncFree(p);
  const nowIso = new Date().toISOString();
  p.updated_at = nowIso;
  p.last_seen_at = nowIso;
  const tier = tierFor(db, p);
  Object.assign(row, {
    used_at: nowIso,
    used_by: p.id,
    result_name: p.first_name || "Müşteri",
    result_stamps: p.current_stamps || 0,
    result_total: p.total_coffees || 0,
    result_free_used: useFree,
    result_earned_free: earnedFree,
    result_free_remaining: p.free_coffees_available,
    result_discount: useFree ? 0 : Number(tier?.discount) || 0,
    result_tier_name: tier?.name || null,
    result_coffee_count: count,
    result_birthday: false,
    result_promo: null,
  });
  for (let i = 0; i < count; i++) LIVE_SCANS.push({ at: Date.now(), user_id: p.id, redeem: useFree, card: earnedFree && i === 0 });
}

// ----------------------------------------------------------------- öğrenci belgesi (demo)

const docUrls = new Map();
function studentDocUrl(db, row) {
  if (docUrls.has(row.id)) return docUrls.get(row.id);
  const p = findProfile(db, row.user_id) || {};
  const name = `${p.first_name || ""} ${p.last_name || ""}`.trim() || "Öğrenci";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const no = `2${String(Math.abs(row.id.split("").reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7)) % 100000000).padStart(8, "0")}`;
  const date = new Date(row.created_at).toLocaleDateString("tr-TR");
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="794" height="1123" viewBox="0 0 794 1123" font-family="Georgia, serif">
  <rect width="794" height="1123" fill="#fbfaf6"/>
  <rect x="40" y="40" width="714" height="1043" fill="none" stroke="#1d3557" stroke-width="2"/>
  <text x="397" y="130" text-anchor="middle" font-size="26" font-weight="bold" fill="#1d3557">ÖRNEK ÜNİVERSİTESİ</text>
  <text x="397" y="165" text-anchor="middle" font-size="18" fill="#1d3557">Öğrenci İşleri Daire Başkanlığı</text>
  <line x1="120" y1="195" x2="674" y2="195" stroke="#1d3557"/>
  <text x="397" y="260" text-anchor="middle" font-size="30" font-weight="bold" fill="#111">ÖĞRENCİ BELGESİ</text>
  <g font-size="19" fill="#222">
    <text x="120" y="350">Adı Soyadı</text><text x="330" y="350">: ${esc(name)}</text>
    <text x="120" y="395">Öğrenci No</text><text x="330" y="395">: ${no}</text>
    <text x="120" y="440">Fakülte</text><text x="330" y="440">: İktisadi ve İdari Bilimler</text>
    <text x="120" y="485">Bölüm</text><text x="330" y="485">: İşletme</text>
    <text x="120" y="530">Sınıf</text><text x="330" y="530">: ${1 + (no.charCodeAt(8) % 4)}</text>
    <text x="120" y="575">Kayıt Durumu</text><text x="330" y="575">: Aktif</text>
  </g>
  <text x="120" y="680" font-size="17" fill="#333">Yukarıda bilgileri yazılı kişinin üniversitemiz öğrencisi olduğunu belgeleriz.</text>
  <text x="560" y="820" text-anchor="middle" font-size="17" fill="#333">${date}</text>
  <text x="560" y="850" text-anchor="middle" font-size="17" fill="#333">Öğrenci İşleri</text>
  <text x="397" y="620" text-anchor="middle" font-size="96" font-weight="bold" fill="#c62828" fill-opacity="0.12" transform="rotate(-30 397 620)">DEMO BELGE</text>
  <text x="397" y="1040" text-anchor="middle" font-size="13" fill="#888">Mali'scups Coffee panel demosu için üretilmiş örnek belgedir — gerçek değildir.</text>
</svg>`;
  let url;
  try {
    url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  } catch {
    url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  docUrls.set(row.id, url);
  return url;
}

// ----------------------------------------------------------------- RPC'ler

const fail = (message) => ({ success: false, message });

const rpc = {
  analytics_summary: (args) => analyticsSummary(args),

  issue_qr_token: ({ p_ttl_seconds = 60, p_coffee_count = 1 } = {}, ctx) => {
    const db = ctx.db;
    if (!db.qr_tokens) db.qr_tokens = [];
    const { maxPerScan } = loyaltyOf(db);
    const count = Math.max(1, Math.min(Number(p_coffee_count) || 1, maxPerScan));
    const ttl = Math.max(10, Math.min(600, Number(p_ttl_seconds) || 60));
    const token = uuid().replace(/-/g, "");
    const now = Date.now();
    // 1 saatten eski token'ları temizle (sunucudaki bakım gibi).
    db.qr_tokens = db.qr_tokens.filter((t) => now - new Date(t.created_at).getTime() < T.HOUR);
    const expires_at = new Date(now + ttl * 1000).toISOString();
    db.qr_tokens.unshift({
      id: uuid(),
      token,
      created_by: ctx.user.id,
      coffee_count: count,
      created_at: new Date(now).toISOString(),
      expires_at,
      used_at: null,
      used_by: null,
    });
    // Demo: 9–16 sn içinde bir müdavim okutur.
    setTimeout(() => simulateScan(ctx.db, token), 9000 + Math.random() * 7000);
    return { token, expires_at, coffee_count: count };
  },

  admin_set_free_coffees: ({ p_user_id, p_target }, ctx) => {
    if (!p_user_id) return fail("Kullanıcı seçilmedi");
    const p = findProfile(ctx.db, p_user_id);
    if (!p) return fail("Kullanıcı bulunamadı");
    const target = Math.max(0, Math.floor(Number(p_target) || 0));
    const before = Math.max(0, (p.free_coffees_earned || 0) - (p.free_coffees_used || 0));
    p.free_coffees_earned = (p.free_coffees_used || 0) + target;
    syncFree(p);
    const diff = target - before;
    return {
      success: true,
      message:
        diff === 0
          ? `Bakiye zaten ${target} bedava kahve`
          : `${p.first_name} için bedava kahve bakiyesi ${target} olarak ayarlandı (${diff > 0 ? "+" : ""}${diff})`,
      free_available: target,
    };
  },

  admin_set_user_role: ({ p_user_id, p_role, p_apply_default_free, p_forced_tier }, ctx) => {
    if (!p_user_id) return fail("Kullanıcı seçilmedi");
    const db = ctx.db;
    const role = p_role ? String(p_role).trim() : null;
    let def = null;
    if (role) {
      def = (db.custom_roles || []).find((x) => x.name === role);
      if (!def) return fail("Tanımsız rol: " + role);
    }
    const tier = p_forced_tier ? String(p_forced_tier) : null;
    if (tier && !tiersOf(db).some((t) => t.key === tier)) return fail("Geçersiz seviye: " + tier);
    const p = findProfile(db, p_user_id);
    if (!p) return fail("Kullanıcı bulunamadı");
    p.custom_role = role;
    p.forced_tier = tier;
    let granted = 0;
    if (role && p_apply_default_free && def?.default_free_coffees > 0) {
      granted = def.default_free_coffees;
      p.free_coffees_earned = (p.free_coffees_earned || 0) + granted;
    }
    syncFree(p);
    return {
      success: true,
      message: role ? `Rol atandı: ${role}` : "Rol kaldırıldı",
      granted_free: granted,
    };
  },

  admin_set_user_active: ({ p_user_id, p_active }, ctx) => {
    if (!p_user_id) return fail("Kullanıcı seçilmedi");
    const p = findProfile(ctx.db, p_user_id);
    if (!p) return fail("Kullanıcı bulunamadı");
    p.is_active = !!p_active;
    return { success: true, message: p_active ? "Kullanıcı aktifleştirildi" : "Kullanıcı pasifleştirildi" };
  },

  admin_delete_user: ({ p_user_id }, ctx) => {
    if (!p_user_id) return fail("Kullanıcı seçilmedi");
    if (p_user_id === ctx.user.id) return fail("Kendi hesabınızı buradan silemezsiniz");
    const db = ctx.db;
    const before = (db.profiles || []).length;
    db.profiles = (db.profiles || []).filter((p) => p.id !== p_user_id);
    if (db.profiles.length === before) return fail("Kullanıcı bulunamadı");
    db.student_verifications = (db.student_verifications || []).map((s) =>
      s.user_id === p_user_id ? { ...s, user_id: null } : s,
    );
    return { success: true, message: "Kullanıcı silindi" };
  },

  admin_list_student_verifications: ({ p_status = "pending", p_limit = 200 } = {}, ctx) => {
    const db = ctx.db;
    const all = db.student_verifications || [];
    let list = all.filter((s) => !p_status || s.status === p_status);
    list =
      p_status === "pending"
        ? list.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
        : list.sort((a, b) => new Date(b.reviewed_at || b.created_at) - new Date(a.reviewed_at || a.created_at));
    return list.slice(0, p_limit || 200).map((s) => {
      const p = s.user_id ? findProfile(db, s.user_id) : null;
      return {
        id: s.id,
        user_id: s.user_id,
        status: s.status,
        first_name: p?.first_name || null,
        last_name: p?.last_name || null,
        email: p?.email || null,
        file_size: s.file_size,
        created_at: s.created_at,
        reviewed_at: s.reviewed_at,
        reject_reason: s.reject_reason,
        prior_rejections: all.filter(
          (x) => x.user_id && x.user_id === s.user_id && x.status === "rejected" && new Date(x.created_at) < new Date(s.created_at),
        ).length,
      };
    });
  },

  panel_users_list: (_args, ctx) => {
    const db = ctx.db;
    const perms = db.panel_permissions || [];
    const users = (db.profiles || [])
      .filter((p) => p.role === "admin" || p.role === "staff")
      .map((p) => ({
        id: p.id,
        first_name: p.first_name,
        last_name: p.last_name,
        email: p.email,
        role: p.role,
        created_at: p.created_at,
        last_sign_in_at: p.last_sign_in_at ?? LAST_SIGN_IN[p.id] ?? null,
        perms: Object.fromEntries(perms.filter((x) => x.user_id === p.id).map((x) => [x.module, x.level])),
      }))
      .sort((a, b) => a.role.localeCompare(b.role) || (a.first_name || "").localeCompare(b.first_name || "", "tr"));
    return { me: ctx.user.id, users };
  },
};

// ----------------------------------------------------------------- edge function'lar

function setPerms(db, userId, role, perms) {
  db.panel_permissions = (db.panel_permissions || []).filter((x) => x.user_id !== userId);
  if (role === "staff") {
    for (const [module, level] of Object.entries(perms || {})) {
      if (level) db.panel_permissions.push({ id: uuid(), user_id: userId, module, level });
    }
  }
}
const adminCount = (db) => (db.profiles || []).filter((p) => p.role === "admin").length;

const functions = {
  "panel-users": (body = {}, ctx) => {
    const db = ctx.db;
    const action = body.action;
    if (action === "list") return rpc.panel_users_list({}, ctx);

    if (action === "create") {
      const email = String(body.email || "").trim().toLowerCase();
      const first = String(body.first_name || "").trim();
      if (!first) return fail("İsim gerekli");
      if (!email) return fail("Geçerli bir e-posta gir (ör. ad@ornek.com)");
      const role = body.role === "admin" ? "admin" : "staff";
      if (role === "staff" && !Object.values(body.perms || {}).some(Boolean)) return fail("En az bir modül yetkisi seç");
      const existing = (db.profiles || []).find((p) => (p.email || "").toLowerCase() === email);
      if (existing) {
        if (existing.role === "admin" || existing.role === "staff") return fail("Bu e-posta zaten bir panel kullanıcısına ait");
        // Uygulamada kayıtlı müşteri → mevcut hesaba yetki ver.
        existing.role = role;
        existing.first_name = first || existing.first_name;
        existing.last_name = String(body.last_name || existing.last_name || "").trim();
        setPerms(db, existing.id, role, body.perms);
        return { success: true, user_id: existing.id, attached: true };
      }
      if (String(body.password || "").length < 8) return fail("Şifre en az 8 karakter olmalı");
      const id = uuid();
      const now = new Date().toISOString();
      db.profiles.unshift(syncFree({
        id,
        member_code: `MC${String(20000 + db.profiles.length).padStart(6, "0")}`,
        first_name: first,
        last_name: String(body.last_name || "").trim(),
        email,
        phone: null,
        role,
        custom_role: null,
        forced_tier: null,
        is_active: true,
        is_student: false,
        current_stamps: 0,
        total_coffees: 0,
        free_coffees_earned: 0,
        free_coffees_used: 0,
        admin_sort_priority: 0,
        created_at: now,
        updated_at: now,
        last_sign_in_at: null,
      }));
      setPerms(db, id, role, body.perms);
      return { success: true, user_id: id };
    }

    const p = findProfile(db, body.user_id);
    if (!body.user_id) return fail("Kullanıcı seçilmedi");
    if (!p || !(p.role === "admin" || p.role === "staff")) throw new MockError("Panel kullanıcısı bulunamadı");
    const isSelf = p.id === ctx.user.id;

    if (action === "update") {
      const first = String(body.first_name || "").trim();
      if (!first) return fail("İsim gerekli");
      const role = body.role === "admin" ? "admin" : "staff";
      if (p.role === "admin" && role === "staff") {
        if (isSelf) return fail("Kendi yönetici yetkini kaldıramazsın");
        if (adminCount(db) <= 1) return fail("Son yönetici personele düşürülemez");
      }
      if (role === "staff" && !Object.values(body.perms || {}).some(Boolean)) return fail("En az bir modül yetkisi seç");
      p.first_name = first;
      p.last_name = String(body.last_name || "").trim();
      p.role = role;
      setPerms(db, p.id, role, body.perms);
      return { success: true };
    }
    if (action === "set_password") {
      if (String(body.password || "").length < 8) return fail("Şifre en az 8 karakter olmalı");
      return { success: true };
    }
    if (action === "revoke") {
      if (isSelf) return fail("Kendi panel erişimini kaldıramazsın");
      if (p.role === "admin" && adminCount(db) <= 1) return fail("Son yönetici kaldırılamaz");
      p.role = "user";
      setPerms(db, p.id, "user", {});
      db.staff_goals = (db.staff_goals || []).filter((g) => g.staff_id !== p.id);
      return { success: true };
    }
    if (action === "delete") {
      if (isSelf) return fail("Kendi hesabını silemezsin");
      if (p.role === "admin" && adminCount(db) <= 1) return fail("Son yönetici silinemez");
      db.profiles = db.profiles.filter((x) => x.id !== p.id);
      setPerms(db, p.id, "user", {});
      db.staff_goals = (db.staff_goals || []).filter((g) => g.staff_id !== p.id);
      return { success: true };
    }
    return fail("Bilinmeyen işlem");
  },

  "student-verification": (body = {}, ctx) => {
    const db = ctx.db;
    const rows = db.student_verifications || [];
    const action = body.action;

    if (action === "view") {
      const row = rows.find((x) => x.id === body.id);
      if (!row) return fail("Başvuru bulunamadı");
      if (row.status !== "pending") return fail("Bu başvuru için karar verilmiş; belge silindi");
      return { success: true, url: studentDocUrl(db, row), expires_in: 300 };
    }
    if (action === "view_many") {
      const urls = {};
      for (const id of body.ids || []) {
        const row = rows.find((x) => x.id === id && x.status === "pending");
        if (row) urls[id] = studentDocUrl(db, row);
      }
      return { success: true, urls, expires_in: 300 };
    }
    if (action === "review") {
      const row = rows.find((x) => x.id === body.id);
      if (!row) return fail("Başvuru bulunamadı");
      if (row.status !== "pending") return fail("Bu başvuru için zaten karar verilmiş");
      const approve = !!body.approve;
      if (!approve && !String(body.reason || "").trim()) return fail("Red sebebi gerekli");
      Object.assign(row, {
        status: approve ? "approved" : "rejected",
        reviewed_at: new Date().toISOString(),
        reviewed_by: ctx.user.id,
        reject_reason: approve ? null : String(body.reason).trim(),
        file_key: null,
      });
      if (approve && row.user_id) {
        const p = findProfile(db, row.user_id);
        if (p) {
          p.is_student = true;
          p.forced_tier = studentTierKey(db);
        }
      }
      const url = docUrls.get(row.id);
      if (url?.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(url), 60_000);
      docUrls.delete(row.id);
      return { success: true, status: row.status, file_deleted: true };
    }
    if (action === "audit") {
      const pending = rows.filter((x) => x.status === "pending").length;
      return { success: true, objects: pending, pending, orphans: 0, removed: 0 };
    }
    return fail("Bilinmeyen işlem");
  },
};

// ----------------------------------------------------------------- dışa aktarım

export default {
  tables: {
    profiles: PROFILES,
    qr_tokens: QR_TOKENS,
    student_verifications: STUDENT_VERIFICATIONS,
    custom_roles: CUSTOM_ROLE_ROWS,
    staff_goals: STAFF_GOALS,
    panel_permissions: PANEL_PERMISSIONS,
    app_settings: [
      { id: "set-loyalty-tiers", section: "loyalty_tiers", value: LOYALTY_TIERS, updated_by: ADMIN.id, updated_at: daysAgo(18, 11), created_at: daysAgo(300) },
    ],
  },
  rpc,
  functions,
  tableHooks: {
    // free_coffees_available bir "generated column" — doğrudan yazımlarda da güncel kalsın.
    profiles: (op, rows) => {
      if (op === "insert" || op === "upsert" || op === "update") rows.forEach(syncFree);
    },
  },
};
