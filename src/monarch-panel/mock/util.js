// Demo verisi için yardımcılar — deterministik rastgelelik + tarih kısayolları.
// Her sayfa yüklemesinde aynı tohumla aynı veri üretilir; tarihler ise "şimdi"ye
// göre hesaplanır ki panel her açılışta güncel görünsün.
import { BASE_URL } from "../lib/base";

/** Tohumlu rastgele sayı üreteci (mulberry32). */
export function rng(seed = 1) {
  let a = seed >>> 0;
  const next = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (min, max) => Math.floor(next() * (max - min + 1)) + min;
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  next.bool = (p = 0.5) => next() < p;
  next.float = (min, max, d = 1) => +(min + next() * (max - min)).toFixed(d);
  next.shuffle = (arr) => {
    const a2 = [...arr];
    for (let i = a2.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [a2[i], a2[j]] = [a2[j], a2[i]];
    }
    return a2;
  };
  return next;
}

/** Deterministik UUID (tohumlu rng'den). */
export function uuidFrom(r) {
  const h = () => Math.floor(r() * 16).toString(16);
  const s = (n) => Array.from({ length: n }, h).join("");
  return `${s(8)}-${s(4)}-4${s(3)}-${"89ab"[Math.floor(r() * 4)]}${s(3)}-${s(12)}`;
}

/** Rastgele (deterministik olmayan) UUID — yeni eklenen kayıtlar için. */
export function uuid() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return uuidFrom(rng(Date.now()));
}

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
export const T = { MIN, HOUR, DAY };

export const now = () => new Date();
export const iso = (d) => new Date(d).toISOString();
export const minutesAgo = (n) => iso(Date.now() - n * MIN);
export const hoursAgo = (n) => iso(Date.now() - n * HOUR);
export const daysAgo = (n, hour) => {
  const d = new Date(Date.now() - n * DAY);
  if (hour != null) d.setHours(hour, Math.floor((n * 37) % 60), 0, 0);
  return iso(d);
};
export const daysAhead = (n, hour) => daysAgo(-n, hour);
/** YYYY-MM-DD (yerel saat). */
export const ymd = (d = new Date()) => {
  const x = new Date(d);
  const p = (v) => String(v).padStart(2, "0");
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
};

/** Panelin mock'u "SQL uygulanmamış" hatası üretmek isterse. */
export class MockError extends Error {
  constructor(message, code = "P0001") {
    super(message);
    this.code = code;
  }
}

/** Demo görselleri (public/media). Vite `base` yolunu otomatik ekler. */
const BASE = BASE_URL.replace(/\/$/, "");
export const media = (name) => `${BASE}/media/${name}.webp`;
export const asset = (path) => `${BASE}/${path.replace(/^\//, "")}`;

export const IMAGES = {
  bubbleLatte: media("bubble-latte"),
  berryCheesecake: media("berry-cheesecake"),
  raspberryLatte: media("raspberry-macaron-latte"),
  latteMakaron: media("latte-makaron"),
  aralikBardaklar: media("aralik-bardaklar"),
  kardanAdamMocha: media("kardan-adam-mocha"),
  yesilYilbasiBardak: media("yesil-yilbasi-bardak"),
  latteTatli: media("latte-tatli"),
  ucIyi: media("uc-iyi"),
  dondurmaTabela: media("dondurma-tabela"),
  dragonFruit: media("dragon-fruit"),
  tiramisuLatte: media("tiramisu-latte"),
};
export const IMAGE_LIST = Object.values(IMAGES);
export const LOGO = asset("assets/logo.png");

/** Şubeler.
 *  ⚠️ DEMO VERİSİ: Monarch Coffee'nin gerçek şube adresi/konumu henüz girilmedi —
 *  gerçek bilgiler gelince yalnızca bu dizi güncellenir (hava modülü lat/lon'u
 *  buradan okur). Tek açık şube olduğu için üst çubukta şube seçici gizlenir.
 *  size: o şubenin üye sayısı / hacmi (demo verisi bununla ölçeklenir). */
export const BRANCHES = [
  { key: "merkez", name: "Merkez Şube", tag: "Genel Merkez", city: "İstanbul", district: "Kadıköy",
    address: "Caferağa Mah. Moda Cad. · Kadıköy / İstanbul", lat: 40.9877, lon: 29.0262, size: 236, opened: "2023-05-20" },
];
export const OPEN_BRANCHES = BRANCHES.filter((b) => !b.soon);
const BASE_SIZE = 148; // tek şube verisinin kalibre edildiği üye sayısı

const BRANCH_KEY = "monarch-demo-branch";
/** Seçili şube anahtarı ya da "all" (Tüm Şubeler). Sayfa açılışında okunur. */
export const CURRENT_BRANCH = (() => {
  try {
    const v = localStorage.getItem(BRANCH_KEY);
    if (OPEN_BRANCHES.some((b) => b.key === v)) return v;
    return OPEN_BRANCHES.length === 1 ? OPEN_BRANCHES[0].key : "all";
  } catch {
    return OPEN_BRANCHES.length === 1 ? OPEN_BRANCHES[0].key : "all";
  }
})();
export const currentBranch = () => OPEN_BRANCHES.find((b) => b.key === CURRENT_BRANCH) || null;
/** Hacim çarpanı: tek şube verisi 148 üyeye göre kalibre; tüm şubeler = toplam. */
export const BRANCH_FACTOR =
  (currentBranch() ? currentBranch().size : OPEN_BRANCHES.reduce((a, b) => a + b.size, 0)) / BASE_SIZE;
/** Şubeyi değiştir — demo verisi o şube için yeniden kurulur (sayfa yenilenir). */
export function setBranch(key) {
  try { localStorage.setItem(BRANCH_KEY, key); } catch { /* */ }
  window.location.reload();
}

/** İşletme bilgileri — tüm modüller buradan okur (şube seçiliyse o şubenin konumu). */
const HQ = BRANCHES[0];
const SEL = currentBranch() || HQ;
export const BUSINESS = {
  name: "Monarch Coffee",
  short: "Monarch",
  slogan: "Brewed with passion, served with love",
  domain: "monarchcoffee.com.tr",
  email: "info@monarchcoffee.com.tr",
  phone: "+90 216 000 00 00",
  instagram: "@monarchcoffee.m",
  branch: currentBranch()?.name || "Tüm Şubeler",
  city: SEL.city,
  district: SEL.district,
  address: SEL.address,
  website: "https://monarchcoffee.com.tr",
  motto: "Tutkuyla demlenir, sevgiyle servis edilir.",
  lat: SEL.lat,
  lon: SEL.lon,
};

/** Kahve dükkânının menüsü (ürün adları içerikte tutarlı kullanılsın). */
export const MENU = [
  { name: "Monarch Latte", price: 125, cat: "Sıcak" },
  { name: "Flat White", price: 120, cat: "Sıcak" },
  { name: "Cappuccino", price: 115, cat: "Sıcak" },
  { name: "Americano", price: 100, cat: "Sıcak" },
  { name: "Espresso", price: 80, cat: "Sıcak" },
  { name: "Monarch Filtre Kahve", price: 95, cat: "Sıcak" },
  { name: "Caramel Macchiato", price: 135, cat: "Sıcak" },
  { name: "Kardan Adam Sıcak Çikolata", price: 140, cat: "Sıcak" },
  { name: "Iced Latte", price: 130, cat: "Soğuk" },
  { name: "Iced Americano", price: 110, cat: "Soğuk" },
  { name: "Iced Matcha Latte", price: 145, cat: "Soğuk" },
  { name: "Bubble Latte", price: 150, cat: "Soğuk" },
  { name: "Raspberry Macaron Iced Latte", price: 155, cat: "Soğuk" },
  { name: "Tiramisu Iced Latte", price: 155, cat: "Soğuk" },
  { name: "Berry Hibiscus Frozen", price: 145, cat: "Soğuk" },
  { name: "Dragon Fruit", price: 145, cat: "Soğuk" },
  { name: "Frambuazlı Cheesecake", price: 165, cat: "Tatlı" },
  { name: "Tiramisu", price: 150, cat: "Tatlı" },
  { name: "Lemon Tart", price: 160, cat: "Tatlı" },
  { name: "Çilekli Fıstık Kek", price: 170, cat: "Tatlı" },
  { name: "Makaron Tabağı", price: 140, cat: "Tatlı" },
  { name: "Külah Dondurma (2 top)", price: 110, cat: "Tatlı" },
  { name: "Ethiopia Yirgacheffe (250g)", price: 420, cat: "Çekirdek" },
  { name: "Monarch House Blend (250g)", price: 360, cat: "Çekirdek" },
];
