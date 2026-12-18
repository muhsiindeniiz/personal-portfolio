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
  yilbasiTabagi: media("yilbasi-tabagi"),
  kruvasanKahve: media("kruvasan-kahve"),
  bulusmaWaffle: media("bulusma-waffle"),
  spoonfulMasa: media("spoonful-masa"),
  kalpWaffle: media("kalp-waffle"),
  fistikliWaffle: media("fistikli-waffle"),
  mutlulukWaffle: media("mutluluk-waffle"),
  rollKruvasan: media("roll-kruvasan"),
};
export const IMAGE_LIST = Object.values(IMAGES);
export const LOGO = asset("assets/icon.webp");

/** Şubeler — Lokko Chocolate World: Antakya (merkez), Arsuz ve İzmir/Bornova.
 *  size: o şubenin üye sayısı / hacmi (demo verisi bununla ölçeklenir). */
export const BRANCHES = [
  { key: "antakya", name: "Antakya Şube", tag: "Merkez", city: "Hatay", district: "Antakya",
    address: "Sümerler Mah. Harbiye Bul. M. Fehmi Çankaya Ap. Sit. Apt. No: 67 · Antakya / Hatay",
    phone: "+90 536 319 26 46", lat: 36.1934, lon: 36.1557, size: 214, opened: "2022-09-17" },
  { key: "arsuz", name: "Arsuz Şube", city: "Hatay", district: "Arsuz",
    address: "Gözcüler Mah. Cumhuriyet 3. Cad. No: 131 · Arsuz / Hatay",
    phone: "+90 533 200 48 88", lat: 36.4128, lon: 35.8869, size: 152, opened: "2023-06-03" },
  { key: "izmir", name: "İzmir Şube", city: "İzmir", district: "Bornova",
    address: "Kazım Dirik Mah. Suvari Cad. No: 34/A · Bornova / İzmir",
    phone: "+90 505 983 35 35", lat: 38.4602, lon: 27.2176, size: 176, opened: "2024-10-12" },
];
export const OPEN_BRANCHES = BRANCHES.filter((b) => !b.soon);
const BASE_SIZE = 148; // tek şube verisinin kalibre edildiği üye sayısı

const BRANCH_KEY = "lokko-demo-branch";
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
  name: "Lokko Chocolate World",
  short: "Lokko",
  slogan: "Şehrin en tatlı köşesi",
  domain: "lokkochocolatemenu.com",
  email: "lokkochocolate@hotmail.com",
  phone: SEL.phone || "+90 536 319 26 46",
  franchisePhone: "+90 536 863 60 80",
  instagram: "@lokkochocolateworldantakya",
  hashtag: "#ŞehrinEnTatlıKöşesi",
  hours: { weekday: "11:00 – 23:59", weekend: "11:00 – 01:00" },
  branch: currentBranch()?.name || "Tüm Şubeler",
  city: SEL.city,
  district: SEL.district,
  address: SEL.address,
  website: "https://www.lokkochocolatemenu.com",
  motto: "Waffle, kruvasan, krep ve sıcak çikolata — hepsi bir arada.",
  lat: SEL.lat,
  lon: SEL.lon,
};

/** Cafe & tatlıcı menüsü (ürün adları içerikte tutarlı kullanılsın). */
export const MENU = [
  { name: "Lokko Scarlet", price: 370, cat: "Lokko Özel" },
  { name: "Endorfin", price: 370, cat: "Lokko Özel" },
  { name: "Dopamin", price: 350, cat: "Lokko Özel" },
  { name: "Serotonin", price: 300, cat: "Lokko Özel" },
  { name: "Lokko Garden", price: 400, cat: "Lokko Özel" },
  { name: "Lokko Ateşi", price: 350, cat: "Lokko Özel" },
  { name: "Churros", price: 250, cat: "Lokko Özel" },
  { name: "Fondü", price: 300, cat: "Lokko Özel" },
  { name: "Lyra", price: 400, cat: "Signature Line" },
  { name: "Orion", price: 350, cat: "Signature Line" },
  { name: "Atlas", price: 350, cat: "Signature Line" },
  { name: "Dubai Kruvasan", price: 430, cat: "Kruvasan" },
  { name: "Çikolatalı Kruvasan", price: 380, cat: "Kruvasan" },
  { name: "Roll Kruvasan", price: 380, cat: "Kruvasan" },
  { name: "Aşk Üçgeni", price: 370, cat: "Krep" },
  { name: "Sushi Krep", price: 370, cat: "Krep" },
  { name: "Lokko Box", price: 750, cat: "Lokko Kutuları" },
  { name: "Lokko Super Box", price: 1200, cat: "Lokko Kutuları" },
  { name: "Lotus Büyüsü", price: 300, cat: "Spoonful" },
  { name: "Fıstıklı Cazibe", price: 350, cat: "Spoonful" },
  { name: "San Sebastian", price: 400, cat: "San Sebastian" },
  { name: "Sıcak Çikolata", price: 200, cat: "Sıcak İçecek" },
  { name: "Sahlep", price: 200, cat: "Sıcak İçecek" },
  { name: "Latte", price: 200, cat: "Kahve" },
  { name: "White Mocha", price: 210, cat: "Kahve" },
  { name: "Ice Karamel Latte", price: 210, cat: "Soğuk Kahve" },
  { name: "Milkshake", price: 220, cat: "Frappe & Milkshake" },
  { name: "Taze Portakal Suyu", price: 190, cat: "Soğuk İçecek" },
];
