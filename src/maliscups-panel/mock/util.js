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
  baristaYilbasi: media("barista-yilbasi-bardaklar"),
  brownie: media("brownie-special"),
  mekanYilbasi: media("mekan-yilbasi"),
  yesilBardaklar: media("yesil-bardaklar"),
  frozenBerry: media("frozen-berry"),
  kahvePaketleri: media("kahve-paketleri"),
  mekanGunbatimi: media("mekan-gunbatimi"),
  loveMe: media("love-me"),
  coffeeCity: media("coffee-city"),
  sanSebastian: media("san-sebastian"),
  cekirdek: media("cekirdek"),
  portafiltre: media("portafiltre"),
  halloweenWaffle: media("halloween-waffle"),
  yolHikayesi: media("yol-hikayesi"),
};
export const IMAGE_LIST = Object.values(IMAGES);
export const LOGO = asset("assets/malis-logo.png");

/** Şubeler (kaynak: maliscupscoffee.com.tr/subeler).
 *  size: o şubenin üye sayısı / hacmi (demo verisi bununla ölçeklenir). */
export const BRANCHES = [
  { key: "deniz", name: "Deniz Şube", tag: "Genel Merkez", city: "Hatay", district: "Samandağ",
    address: "Deniz Mah. Mehmet Aslan Cad. No: 212/A · Samandağ / Hatay", lat: 36.0817, lon: 35.9778, size: 252, opened: "2020-06-12" },
  { key: "antakya", name: "Antakya Şube", tag: "Sam Frans Otel", city: "Hatay", district: "Antakya",
    address: "Şehitler Mah. Kurtuluş Cd. · Antakya / Hatay", lat: 36.2025, lon: 36.1606, size: 228, opened: "2021-04-03" },
  { key: "meu", name: "MEÜ Tıp Fakültesi Şube", city: "Mersin", district: "Yenişehir",
    address: "Çiftlikköy Mah. Mimar Sinan Cad. Ekinci Akademi Ofis No:22 · Yenişehir / Mersin", lat: 36.7856, lon: 34.5294, size: 204, opened: "2023-09-18" },
  { key: "carsi", name: "Çarşı Şube", city: "Mersin", district: "Akdeniz",
    address: "Akdeniz / Mersin", lat: 36.8001, lon: 34.6327, size: 180, opened: "2024-05-25" },
  { key: "cevlik", name: "Çevlik Şube", city: "Hatay", district: "Samandağ",
    address: "Kapısuyu Mah. 7379 Sk. No: 4 · Samandağ / Hatay", lat: 36.1239, lon: 35.9268, size: 164, opened: "2022-06-01" },
  { key: "topbogazi", name: "Topboğazı Şube", city: "Hatay", district: "Belen",
    address: "Topboğazı Mevkii · Belen / Hatay", lat: 36.4936, lon: 36.2003, size: 148, opened: "2023-03-11" },
  { key: "vatan", name: "Vatan Caddesi Şube", tag: "Yakında", city: "Mersin", district: "Mezitli",
    address: "Vatan Cad. · Mezitli / Mersin", lat: 36.7531, lon: 34.5208, size: 0, soon: true },
];
export const OPEN_BRANCHES = BRANCHES.filter((b) => !b.soon);
const BASE_SIZE = 148; // tek şube verisinin kalibre edildiği üye sayısı

const BRANCH_KEY = "maliscups-demo-branch";
/** Seçili şube anahtarı ya da "all" (Tüm Şubeler). Sayfa açılışında okunur. */
export const CURRENT_BRANCH = (() => {
  try {
    const v = localStorage.getItem(BRANCH_KEY);
    return OPEN_BRANCHES.some((b) => b.key === v) ? v : "all";
  } catch {
    return "all";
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
  name: "Mali'scups Coffee",
  short: "Mali'scups",
  slogan: "Where ever you are",
  domain: "maliscupscoffee.com.tr",
  email: "info@maliscupscoffee.com.tr",
  phone: "+90 532 061 32 22",
  instagram: "@maliscupscoffee",
  branch: currentBranch()?.name || "Tüm Şubeler",
  city: SEL.city,
  district: SEL.district,
  address: SEL.address,
  website: "https://maliscupscoffee.com.tr",
  motto: "Kökleri Antakya'da, dalları dünyada.",
  lat: SEL.lat,
  lon: SEL.lon,
};

/** Kahve dükkânının menüsü (ürün adları içerikte tutarlı kullanılsın). */
export const MENU = [
  { name: "Mali's Latte", price: 125, cat: "Sıcak" },
  { name: "Flat White", price: 120, cat: "Sıcak" },
  { name: "Cappuccino", price: 115, cat: "Sıcak" },
  { name: "Americano", price: 100, cat: "Sıcak" },
  { name: "Espresso Italiano", price: 80, cat: "Sıcak" },
  { name: "Mali's Filter Coffee", price: 95, cat: "Sıcak" },
  { name: "Caramel Macchiato", price: 135, cat: "Sıcak" },
  { name: "White Chocolate Mocha", price: 140, cat: "Sıcak" },
  { name: "Iced Latte", price: 130, cat: "Soğuk" },
  { name: "Iced Americano", price: 110, cat: "Soğuk" },
  { name: "Cold Brew", price: 125, cat: "Soğuk" },
  { name: "Berry Hibiscus Frozen", price: 145, cat: "Soğuk" },
  { name: "Lotus Frappé", price: 155, cat: "Soğuk" },
  { name: "Oreo Frappé", price: 155, cat: "Soğuk" },
  { name: "San Sebastian Cheesecake", price: 165, cat: "Tatlı" },
  { name: "Brownie Special", price: 150, cat: "Tatlı" },
  { name: "Bardak Waffle", price: 170, cat: "Tatlı" },
  { name: "Klasik Bowl Waffle", price: 190, cat: "Tatlı" },
  { name: "Ferrero Kubbe", price: 140, cat: "Tatlı" },
  { name: "Indonesia Sumatra (250g)", price: 420, cat: "Çekirdek" },
  { name: "Espresso Italiano (250g)", price: 390, cat: "Çekirdek" },
  { name: "Mali's Filter Blend (250g)", price: 360, cat: "Çekirdek" },
];
