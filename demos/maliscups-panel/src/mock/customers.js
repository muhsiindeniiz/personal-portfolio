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
export const CUSTOM_ROLES = ["Barista", "Öğrenci", "Influencer", "Kurumsal"];

function genBranch(branch, bi) {
  // Deniz (ilk şube) orijinal tohumu kullanır.
  const r = rng(4747 + bi * 1009);
  const maxDays = Math.max(30, Math.round((Date.now() - Date.parse(branch.opened)) / 864e5));
  const otherCity = branch.city === "Hatay" ? "Mersin" : "Hatay";
  const list = Array.from({ length: branch.size }, (_, i) => {
  const first = r.pick(FIRST);
  const last = r.pick(LAST);
  const joinedDays = Math.max(1, Math.round(r() ** 1.7 * Math.min(420, maxDays))); // yeni üyeler ağırlıklı
  const total = Math.max(0, Math.round(r() ** 1.7 * 140) - (joinedDays < 10 ? 20 : 0));
  const earned = Math.floor(total / 10);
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
    current_stamps: total % 10,
    total_coffees: total,
    free_coffees_earned: earned,
    free_coffees_used: used,
    admin_sort_priority: 0,
    platform: r.pick(["ios", "ios", "android", "android", "android"]),
    app_version: r.pick(["2.4.1", "2.4.1", "2.4.0", "2.3.8"]),
    city: r() < 0.78 ? branch.city : r() < 0.6 ? otherCity : r.pick(["Adana", "İstanbul", "Gaziantep", "Ankara"]),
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
Object.assign(BY_BRANCH.deniz[0], { first_name: "Elif", last_name: "Aksoy", total_coffees: 212, current_stamps: 2, free_coffees_earned: 21, free_coffees_used: 20, custom_role: null, updated_at: hoursAgo(0.3) });
Object.assign(BY_BRANCH.deniz[1], { first_name: "Mert", last_name: "Karaca", total_coffees: 187, current_stamps: 7, free_coffees_earned: 18, free_coffees_used: 18, updated_at: hoursAgo(1.2) });
Object.assign(BY_BRANCH.deniz[2], { first_name: "Zeynep", last_name: "Tuna", total_coffees: 164, current_stamps: 4, free_coffees_earned: 16, free_coffees_used: 15, custom_role: "Influencer", updated_at: hoursAgo(2.4) });

export const fullName = (c) => (c ? `${c.first_name} ${c.last_name}` : "");
export const customerById = (id) => CUSTOMERS.find((c) => c.id === id);
export const randomCustomer = (rand) => CUSTOMERS[Math.floor(rand() * CUSTOMERS.length)];

/** Panel yöneticisi / personeli (oturum açan kişi = ilk kayıt, tüm şubelerin sahibi). */
export const ADMIN = { id: "a0d1c6e2-0000-4000-8000-0000000000a1", first_name: "Mali", last_name: "Yönetim", email: "yonetim@maliscupscoffee.com.tr", role: "admin", title: "İşletme Sahibi", branch: null };

// Şube başına 4 kişi: [vardiya sorumlusu, barista, barista, sosyal medya/kasa].
const CREW = {
  deniz: [["Can", "Erdem", "Vardiya Sorumlusu"], ["Selin", "Acar", "Barista"], ["Onur", "Bal", "Barista"], ["Ece", "Sönmez", "Sosyal Medya"]],
  antakya: [["Hasan", "Kılıç", "Şube Sorumlusu"], ["Rana", "Deveci", "Barista"], ["Yusuf", "Arıkan", "Barista"], ["Nur", "Sevim", "Kasa"]],
  meu: [["Berk", "Ocak", "Şube Sorumlusu"], ["İpek", "Yavuz", "Barista"], ["Emir", "Toprak", "Barista"], ["Lara", "Sezer", "Kasa"]],
  carsi: [["Gökhan", "Er", "Şube Sorumlusu"], ["Dilara", "Cömert", "Barista"], ["Ahmet", "Dal", "Barista"], ["Seda", "Akın", "Kasa"]],
  cevlik: [["Halil", "Duran", "Şube Sorumlusu"], ["Esra", "Gül", "Barista"], ["Mehmet", "Sert", "Barista"], ["Sinem", "Tok", "Kasa"]],
  topbogazi: [["Volkan", "Işık", "Şube Sorumlusu"], ["Gamze", "Bilen", "Barista"], ["Fatih", "Kara", "Barista"], ["Ebru", "Yaman", "Kasa"]],
};
const asciiMail = (s2) => tr(s2).replace(/[^a-z]/g, "");
export const ALL_STAFF = [
  ADMIN,
  ...OPEN_BRANCHES.flatMap((b, bi) =>
    (CREW[b.key] || []).map(([first, last, title], k) => ({
      id: `a0d1c6e2-0000-4000-8000-00000000b${bi}${k}0`,
      first_name: first, last_name: last, title, role: "staff", branch: b.key, branch_name: b.name,
      email: `${asciiMail(first)}.${asciiMail(last)}@maliscupscoffee.com.tr`,
    }))
  ),
];
// Deniz şubesi personeli eski kimliklerini korusun (kayıtlı yetkiler / hedefler).
ALL_STAFF.filter((x) => x.branch === "deniz").forEach((x, k) => {
  x.id = `a0d1c6e2-0000-4000-8000-0000000000a${k + 2}`;
  x.email = `${asciiMail(x.first_name)}@maliscupscoffee.com.tr`;
});
/** Seçili şubenin ekibi: [yönetici, sorumlu, barista, barista, kasa]. Tüm
 *  şubelerde: yönetici + en büyük 4 şubenin sorumluları. */
export const STAFF =
  CURRENT_BRANCH === "all"
    ? [ADMIN, ...OPEN_BRANCHES.slice(0, 4).map((b) => ALL_STAFF.find((x) => x.branch === b.key))]
    : [ADMIN, ...ALL_STAFF.filter((x) => x.branch === CURRENT_BRANCH)];
