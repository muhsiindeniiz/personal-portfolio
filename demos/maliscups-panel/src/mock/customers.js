// Ortak müşteri listesi — tüm modüller (kullanıcılar, geri bildirim, analiz,
// öğrenci doğrulama…) AYNI kişileri kullansın diye tek yerde üretilir.
import { rng, uuidFrom, daysAgo, hoursAgo } from "./util";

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

const r = rng(4747);

/** Rol etiketleri (custom_role) — UsersPanel'de "rol" rozeti. */
export const CUSTOM_ROLES = ["Barista", "Öğrenci", "Influencer", "Kurumsal"];

export const CUSTOMERS = Array.from({ length: 148 }, (_, i) => {
  const first = r.pick(FIRST);
  const last = r.pick(LAST);
  const joinedDays = Math.max(1, Math.round(r() ** 1.7 * 420)); // yeni üyeler ağırlıklı
  const total = Math.max(0, Math.round(r() ** 1.7 * 140) - (joinedDays < 10 ? 20 : 0));
  const earned = Math.floor(total / 10);
  const used = Math.max(0, earned - r.int(0, Math.min(2, earned)));
  const lastSeenDays = r() < 0.55 ? r.int(0, 6) : r.int(7, 90);
  return {
    id: uuidFrom(r),
    member_code: `MC${String(10240 + i * 7).padStart(6, "0")}`,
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
    city: r() < 0.85 ? "İzmir" : r.pick(["İstanbul", "Ankara", "Manisa", "Aydın"]),
    created_at: daysAgo(joinedDays, r.int(8, 22)),
    updated_at: lastSeenDays === 0 ? hoursAgo(r.int(0, 9)) : daysAgo(lastSeenDays, r.int(8, 22)),
    last_seen_at: lastSeenDays === 0 ? hoursAgo(r.int(0, 9)) : daysAgo(lastSeenDays, r.int(8, 22)),
  };
});

// Birkaç sabit, tanınır müdavim (demo sırasında akılda kalsın).
Object.assign(CUSTOMERS[0], { first_name: "Elif", last_name: "Aksoy", total_coffees: 212, current_stamps: 2, free_coffees_earned: 21, free_coffees_used: 20, custom_role: null, updated_at: hoursAgo(0.3) });
Object.assign(CUSTOMERS[1], { first_name: "Mert", last_name: "Karaca", total_coffees: 187, current_stamps: 7, free_coffees_earned: 18, free_coffees_used: 18, updated_at: hoursAgo(1.2) });
Object.assign(CUSTOMERS[2], { first_name: "Zeynep", last_name: "Tuna", total_coffees: 164, current_stamps: 4, free_coffees_earned: 16, free_coffees_used: 15, custom_role: "Influencer", updated_at: hoursAgo(2.4) });

export const fullName = (c) => (c ? `${c.first_name} ${c.last_name}` : "");
export const customerById = (id) => CUSTOMERS.find((c) => c.id === id);
export const randomCustomer = (rand) => CUSTOMERS[Math.floor(rand() * CUSTOMERS.length)];

/** Panel yöneticisi / personeli (oturum açan kişi = ilk kayıt). */
export const STAFF = [
  { id: "a0d1c6e2-0000-4000-8000-0000000000a1", first_name: "Mali", last_name: "Yönetim", email: "yonetim@maliscups.com", role: "admin", title: "İşletme Sahibi" },
  { id: "a0d1c6e2-0000-4000-8000-0000000000a2", first_name: "Can", last_name: "Erdem", email: "can@maliscups.com", role: "staff", title: "Vardiya Sorumlusu" },
  { id: "a0d1c6e2-0000-4000-8000-0000000000a3", first_name: "Selin", last_name: "Acar", email: "selin@maliscups.com", role: "staff", title: "Barista" },
  { id: "a0d1c6e2-0000-4000-8000-0000000000a4", first_name: "Onur", last_name: "Bal", email: "onur@maliscups.com", role: "staff", title: "Barista" },
  { id: "a0d1c6e2-0000-4000-8000-0000000000a5", first_name: "Ece", last_name: "Sönmez", email: "ece@maliscups.com", role: "staff", title: "Sosyal Medya" },
];
export const ADMIN = STAFF[0];

// Son günlerde katılan birkaç yeni üye — "Bugün" / "Bu hafta" analizlerinde
// kayıt grafiği ve "Yeni üye" kartı boş kalmasın.
[[1.5, 1], [3, 1], [5.5, 0], [9, 2], [26, 1], [31, 2], [52, 3], [75, 1]].forEach(([h, total], i) => {
  const c = CUSTOMERS[CUSTOMERS.length - 1 - i];
  Object.assign(c, {
    created_at: hoursAgo(h),
    updated_at: hoursAgo(Math.max(0.2, h - 0.3)),
    last_seen_at: hoursAgo(Math.max(0.2, h - 0.3)),
    total_coffees: total, current_stamps: total, free_coffees_earned: 0, free_coffees_used: 0,
    custom_role: null, is_active: true,
  });
});
