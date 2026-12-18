// Ortak müşteri listesi — tüm modüller (kullanıcılar, geri bildirim, analiz,
// öğrenci doğrulama…) AYNI kişileri kullansın diye tek yerde üretilir.
//
// ŞUBELER: her şubenin kendi üyeleri ve personeli vardır (şubeye özgü tohumla
// üretilir). Header'dan şube seçilince yalnız o şubenin listesi kullanılır;
// "Tüm Şubeler"de tüm şubelerin birleşimi.
import { rng, uuidFrom, daysAgo, hoursAgo, OPEN_BRANCHES, CURRENT_BRANCH } from "./util";

const FIRST = [
  "Elif", "Zeynep", "Defne", "Ece", "Selin", "Merve", "Büşra", "İrem", "Ceren", "Duru",
  "Ayşe", "Melis", "Nehir", "Sude", "Gizem", "Pelin", "Ezgi", "Damla", "Aslı", "Buse",
  "Mert", "Emre", "Can", "Burak", "Kerem", "Deniz", "Arda", "Ozan", "Baran", "Yiğit",
  "Kaan", "Onur", "Efe", "Barış", "Cem", "Tolga", "Umut", "Alp", "Furkan", "Serkan",
];
const LAST = [
  "Yılmaz", "Kaya", "Demir", "Şahin", "Çelik", "Yıldız", "Aydın", "Öztürk", "Arslan", "Doğan",
  "Koç", "Kurt", "Özdemir", "Aksoy", "Polat", "Erdoğan", "Güneş", "Karaca", "Tekin", "Bulut",
  "Sarı", "Ateş", "Uçar", "Tuna", "Ergin", "Başaran", "Korkmaz", "Avcı", "Taş", "Ünal",
];
const MAILS = ["gmail.com", "gmail.com", "gmail.com", "hotmail.com", "icloud.com", "outlook.com"];

const tr = (s) =>
  s
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g")
    .replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c");


/** Rol etiketleri (custom_role) — UsersPanel'de "rol" rozeti. */
export const CUSTOM_ROLES = ["Garson", "Öğrenci", "Influencer", "Kurumsal"];

function genBranch(branch, bi) {
  // Antakya (merkez) orijinal tohumu kullanır.
  const r = rng(4747 + bi * 1009);
  const maxDays = Math.max(30, Math.round((Date.now() - Date.parse(branch.opened)) / 864e5));
  const otherCity = branch.city === "Hatay" ? "İskenderun" : "Manisa";
  const list = Array.from({ length: branch.size }, (_, i) => {
  const first = r.pick(FIRST);
  const last = r.pick(LAST);
  const joinedDays = Math.max(1, Math.round(r() ** 1.7 * Math.min(420, maxDays))); // yeni üyeler ağırlıklı
  const total = Math.max(0, Math.round(r() ** 1.7 * 70) - (joinedDays < 10 ? 10 : 0));
  const earned = Math.floor(total / 5);
  const used = Math.max(0, earned - r.int(0, Math.min(2, earned)));
  const lastSeenDays = r() < 0.55 ? r.int(0, 6) : r.int(7, 90);
  return {
    id: uuidFrom(r),
    member_code: `MC${bi + 1}${String(10240 + i * 7).padStart(5, "0")}`,
    first_name: first,
    last_name: last,
    email: `${tr(first)}.${tr(last)}${r.int(1, 99)}@${r.pick(MAILS)}`,
    phone: `+90 5${r.int(30, 55)} ${r.int(100, 999)} ${r.int(10, 99)} ${r.int(10, 99)}`,
    birth_date: `${r.int(1975, 2007)}-${String(r.int(1, 12)).padStart(2, "0")}-${String(r.int(1, 28)).padStart(2, "0")}`,
    gender: r.pick(["female", "male", "female", "male", null]),
    role: "user",
    custom_role: r() < 0.08 ? r.pick(CUSTOM_ROLES) : null,
    forced_tier: null,
    is_active: r() > 0.03,
    is_student: r() < 0.22,
    current_stamps: total % 5,
    total_coffees: total,
    free_coffees_earned: earned,
    free_coffees_used: used,
    admin_sort_priority: 0,
    platform: r.pick(["ios", "ios", "android", "android", "android"]),
    app_version: r.pick(["2.4.1", "2.4.1", "2.4.0", "2.3.8"]),
    city: r() < 0.78 ? branch.city : r() < 0.6 ? otherCity : r.pick(branch.city === "İzmir" ? ["Aydın", "İstanbul", "Denizli", "Ankara"] : ["Adana", "İstanbul", "Gaziantep", "Ankara"]),
    branch: branch.key,
    branch_name: branch.name,
    created_at: daysAgo(joinedDays, r.int(8, 22)),
    updated_at: lastSeenDays === 0 ? hoursAgo(r.int(0, 9)) : daysAgo(lastSeenDays, r.int(8, 22)),
    last_seen_at: lastSeenDays === 0 ? hoursAgo(r.int(0, 9)) : daysAgo(lastSeenDays, r.int(8, 22)),
  };
});
  // Son günlerde katılan birkaç yeni üye — "Bugün" / "Bu hafta" analizlerinde
  // kayıt grafiği ve "Yeni üye" kartı boş kalmasın.
  [[1.5, 1], [3, 1], [5.5, 0], [9, 2], [26, 1], [31, 2], [52, 3], [75, 1]].forEach(([h, total], k) => {
    const c = list[list.length - 1 - k];
    Object.assign(c, {
      created_at: hoursAgo(h + bi * 2.3),
      updated_at: hoursAgo(Math.max(0.2, h + bi * 2.3 - 0.3)),
      last_seen_at: hoursAgo(Math.max(0.2, h + bi * 2.3 - 0.3)),
      total_coffees: total, current_stamps: total, free_coffees_earned: 0, free_coffees_used: 0,
      custom_role: null, is_active: true,
    });
  });
  return list;
}

const BY_BRANCH = Object.fromEntries(OPEN_BRANCHES.map((b, i) => [b.key, genBranch(b, i)]));
export const ALL_CUSTOMERS = OPEN_BRANCHES.flatMap((b) => BY_BRANCH[b.key]);
/** Seçili şubenin üyeleri ("all" → tüm şubeler). */
export const CUSTOMERS = CURRENT_BRANCH === "all" ? ALL_CUSTOMERS : BY_BRANCH[CURRENT_BRANCH];

// Birkaç sabit, tanınır müdavim (demo sırasında akılda kalsın).
Object.assign(BY_BRANCH.antakya[0], { first_name: "Elif", last_name: "Aksoy", total_coffees: 96, current_stamps: 1, free_coffees_earned: 19, free_coffees_used: 18, custom_role: null, updated_at: hoursAgo(0.3) });
Object.assign(BY_BRANCH.antakya[1], { first_name: "Mert", last_name: "Karaca", total_coffees: 84, current_stamps: 4, free_coffees_earned: 16, free_coffees_used: 16, updated_at: hoursAgo(1.2) });
Object.assign(BY_BRANCH.antakya[2], { first_name: "Zeynep", last_name: "Tuna", total_coffees: 73, current_stamps: 3, free_coffees_earned: 14, free_coffees_used: 13, custom_role: "Influencer", updated_at: hoursAgo(2.4) });

export const fullName = (c) => (c ? `${c.first_name} ${c.last_name}` : "");
export const customerById = (id) => CUSTOMERS.find((c) => c.id === id);
export const randomCustomer = (rand) => CUSTOMERS[Math.floor(rand() * CUSTOMERS.length)];

/** Panel yöneticisi / personeli (oturum açan kişi = ilk kayıt, tüm şubelerin sahibi). */
export const ADMIN = { id: "a0d1c6e2-0000-4000-8000-0000000000a1", first_name: "Lokko", last_name: "Yönetim", email: "yonetim@lokkochocolate.com", role: "admin", title: "İşletme Sahibi", branch: null };

// Şube başına 4 kişi: [vardiya sorumlusu, tatlı ustası, garson, sosyal medya].
const CREW = {
  antakya: [["Can", "Erdem", "Vardiya Sorumlusu"], ["Selin", "Acar", "Tatlı Ustası"], ["Onur", "Bal", "Garson"], ["Ece", "Sönmez", "Sosyal Medya"]],
  arsuz: [["Deniz", "Yalçın", "Şube Sorumlusu"], ["Hazal", "Kurt", "Waffle Ustası"], ["Emre", "Doğan", "Barista"], ["İrem", "Öztürk", "Sosyal Medya"]],
  izmir: [["Burak", "Şen", "Şube Sorumlusu"], ["Gizem", "Aydın", "Tatlı Ustası"], ["Kaan", "Yurt", "Barista"], ["Melis", "Ateş", "Sosyal Medya"]],
};
const asciiMail = (s2) => tr(s2).replace(/[^a-z]/g, "");
export const ALL_STAFF = [
  ADMIN,
  ...OPEN_BRANCHES.flatMap((b, bi) =>
    (CREW[b.key] || []).map(([first, last, title], k) => ({
      id: `a0d1c6e2-0000-4000-8000-00000000b${bi}${k}0`,
      first_name: first, last_name: last, title, role: "staff", branch: b.key, branch_name: b.name,
      email: `${asciiMail(first)}.${asciiMail(last)}@lokkochocolate.com`,
    }))
  ),
];
// Antakya (merkez) personeli eski kimliklerini korusun (kayıtlı yetkiler / hedefler).
ALL_STAFF.filter((x) => x.branch === "antakya").forEach((x, k) => {
  x.id = `a0d1c6e2-0000-4000-8000-0000000000a${k + 2}`;
  x.email = `${asciiMail(x.first_name)}@lokkochocolate.com`;
});
/** Seçili şubenin ekibi: [yönetici, sorumlu, tatlı ustası, garson, sosyal medya]. Tüm
 *  şubelerde: yönetici + merkez (Antakya) ekibi + diğer şubelerin sorumluları.
 *  Mock modüller STAFF[1..4]'ü sabit rol olarak okuduğu için ilk 5 kayıt her
 *  zaman dolu olmalı. */
export const STAFF =
  CURRENT_BRANCH === "all"
    ? [
        ADMIN,
        ...ALL_STAFF.filter((x) => x.branch === OPEN_BRANCHES[0].key),
        ...OPEN_BRANCHES.slice(1).map((b) => ALL_STAFF.find((x) => x.branch === b.key)),
      ]
    : [ADMIN, ...ALL_STAFF.filter((x) => x.branch === CURRENT_BRANCH)];
