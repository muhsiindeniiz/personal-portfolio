// Demo verisi için yardımcılar — deterministik rastgelelik + tarih kısayolları.
// Her sayfa yüklemesinde aynı tohumla aynı veri üretilir; tarihler ise "şimdi"ye
// göre hesaplanır ki panel her açılışta güncel görünsün.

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
const BASE = (import.meta.env?.BASE_URL || "/").replace(/\/$/, "");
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
export const LOGO = asset("maliscups-logo.png");

/** İşletme bilgileri — tüm modüller buradan okur. */
export const BUSINESS = {
  name: "Mali'scups Coffee",
  short: "Mali'scups",
  slogan: "Where ever you are",
  domain: "maliscups.com",
  email: "merhaba@maliscups.com",
  phone: "+90 232 000 00 00",
  instagram: "@maliscupscoffee",
  city: "İzmir",
  district: "Merkez",
  address: "Merkez Şube · İzmir",
  lat: 38.4351,
  lon: 27.1428,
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
