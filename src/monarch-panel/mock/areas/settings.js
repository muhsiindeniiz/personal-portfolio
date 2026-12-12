// Ayarlar + Akıllı Modüller alanının demo verisi — bkz. src/mock/index.js
//
// Kapsam:
//   app_settings  → Ayarlar sayfasının tüm sekmeleri, sadakat (loyalty_v2 /
//                   loyalty_tiers), oyun ayarları, açılış/karşılama, akıllı
//                   modüller (mod_churn / mod_content_calendar / mod_automations /
//                   mod_weather)
//   blast_enemies, presence_settings, micro_campaigns, automation_flows,
//   content_calendar_events, content_schedule_parked
//   RPC'ler: oyun ödülleri, Kahve Savaşları incelemesi, churn, otomasyonlar,
//   içerik takvimi, hava durumu, sadakat sürümleri.
//   Edge: weather-sync, smart-ai
import {
  rng, uuidFrom, uuid, daysAgo, daysAhead, hoursAgo, minutesAgo, ymd, T,
  IMAGES, BUSINESS,
} from "../util";
import { CUSTOMERS, STAFF, ADMIN, fullName } from "../customers";
// Büyüme alanının segment mantığı: churn listesindeki "yüksek risk" kümesi,
// kampanya hedeflemesindeki churn_risk segmentiyle birebir aynı kişiler olsun.
import * as growth from "./growth";

const r = rng(90210);
const id = () => uuidFrom(r);
const short = (c) => (c ? `${c.first_name} ${c.last_name[0]}.` : "Silinmiş kullanıcı");
const setting = (db, section) => db.app_settings?.find((x) => x.section === section)?.value;
function putSetting(db, section, value) {
  if (!db.app_settings) db.app_settings = [];
  const row = db.app_settings.find((x) => x.section === section);
  if (row) Object.assign(row, { value, updated_at: new Date().toISOString() });
  else db.app_settings.push({ section, value, updated_at: new Date().toISOString(), updated_by: ADMIN.id });
}

// Müdavimler: en çok kahve içenler (oyun, savaş, churn listelerinde aynı kişiler).
const REGULARS = [...CUSTOMERS].sort((a, b) => b.total_coffees - a.total_coffees);
const pickers = REGULARS.slice(0, 70);

// =============================================================== app_settings
const S = (section, value, updated = daysAgo(r.int(2, 40), 11)) => ({
  section,
  value,
  updated_at: updated,
  updated_by: ADMIN.id,
});

const LOYALTY_V2 = {
  enabled: true, // çoklu okutma
  stamps_per_card: 10,
  free_per_card: 1,
  referral_stamps: 2,
  referral_max_stamps: 20,
};

const ONBOARDING = {
  enabled: true,
  show_skip: true,
  auth_title: "Monarch'a Hoş Geldin",
  labels: { swipe: "Kaydır ve Başla", continue: "Devam Et", finish: "Hadi Başlayalım", skip: "Atla" },
  slides: [
    {
      image_url: IMAGES.dondurmaTabela,
      video_url: "",
      title: "**Monarch Coffee**'ye\nHoş Geldin",
      text: "Brewed with passion, served with love — kahven her an taze, her yudumda bir hikâye.",
      alt: "Gün batımında Monarch Coffee şubesinin dış cephesi",
      focus: { x: 50, y: 42 },
    },
    {
      image_url: IMAGES.yesilYilbasiBardak,
      video_url: "",
      title: "Kahve **Topluluğunla**\nTanış",
      text: "En yakın Monarch şubesini bul, yeşil bardağınla güne başla.",
      alt: "Yeşil Monarch bardakları yan yana",
      focus: { x: 48, y: 38 },
    },
    {
      image_url: IMAGES.latteTatli,
      video_url: "",
      title: "Her Fincanda\n**Özen**",
      text: "Monarch Latte'den Espresso Italiano'ya, her fincanın ardındaki zanaatı yaşa.",
      alt: "Monarch tezgâhında portafiltre ve taze espresso",
      focus: { x: 55, y: 35 },
    },
    {
      image_url: IMAGES.latteMakaron,
      video_url: "",
      title: "**Damga Topla**\nKahven Bizden",
      text: "Her kahvede bir damga; kart dolunca sıradaki Monarch Latte bizden.",
      alt: "Monarch kahve paketleri ve yeşil bardaklar",
      focus: { x: 50, y: 45 },
    },
    {
      image_url: IMAGES.aralikBardaklar,
      video_url: "",
      title: "Her Günün\n**Keyfini Paylaş**",
      text: "Kırmızı Aralık yılbaşı bardakları şubelerde — sevdiklerinle paylaş.",
      alt: "Barista yılbaşı temalı Monarch bardaklarını hazırlıyor",
      focus: { x: 50, y: 40 },
    },
  ],
};

const MOD_WEATHER = {
  enabled: true,
  location: { name: `${BUSINESS.district}, ${BUSINESS.city}`, lat: BUSINESS.lat, lon: BUSINESS.lon },
  sources: { open_meteo: true, met_no: true, wttr: true },
  min_agreement: 2,
  refresh_minutes: 10,
  stale_minutes: 40,
  free_coffee_daily_max: 25,
  autopilot: {
    enabled: true,
    mode: "review",
    conditions: ["rain", "snow", "cold", "hot"],
    cold_below: 8,
    hot_above: 31,
    start_time: "08:00",
    end_time: "20:00",
    window_hours: 3,
    allowed: ["stamps", "discount", "notify"],
    max_stamps: 1,
    max_free: 1,
    free_min_coffees: 2,
    max_discount: 15,
    per_day: 1,
    per_week: 3,
    push: true,
    brief: "Öğrencilere sıcak ve samimi bir dil kullan; indirimleri tatlılarda (Tiramisu, Frambuazlı Cheesecake) ver, kahvelerde damga hediye et.",
  },
};

const APP_SETTINGS = [
  S("modules", { fal: true }),
  S("fal_settings", { daily_free: 1, types: { coffee: true, tarot: true, palm: false }, referral_credit: 2 }),
  S("quest_settings", { enabled: true, reward_credits: 1 }),
  S("game_settings", {
    parrot: true, piano: true, jungle: true, blast: true, ninja: true, hit: true, blok: true, savas: true,
    // Kaldırılan oyunlar sunucuda false tutulur (eski sürümler için).
    zigzag: false, merge: false, barista: false, memory: false, stack: false, "coffee-io": false,
  }),
  S("game_art", {
    reward: IMAGES.yesilYilbasiBardak,
    parrot: IMAGES.dondurmaTabela,
    piano: IMAGES.raspberryLatte,
    jungle: IMAGES.ucIyi,
    blast: IMAGES.latteMakaron,
    ninja: IMAGES.latteTatli,
    hit: IMAGES.kardanAdamMocha,
    blok: IMAGES.bubbleLatte,
    savas: IMAGES.aralikBardaklar,
  }),
  S("game_tuning", {
    blast: { fireRate: 4.2, waveBase: 60, waveGrowth: 2.5, specialChance: 0.1 },
  }),
  S("loyalty_v2", LOYALTY_V2, daysAgo(34, 10)),
  // loyalty_tiers: müşteri alanı (customers.js) tohumlar — seviye mantığı orada.
  S("birthday", { enabled: true, min_account_age_days: 30, min_total_coffees: 3 }),
  S("campaign", {
    active: true,
    title: "Sabah Monarch Latte Saati",
    text: "08.00–11.00 arası Monarch Latte + Tiramisu 239₺",
    emoji: "☕",
    startHour: 8,
    endHour: 11,
    days: [1, 2, 3, 4, 5],
  }),
  S("staff_note", { text: "Kırmızı Aralık yılbaşı bardakları stokta 🎄 Her Monarch Latte siparişinde önerin; Frambuazlı Cheesecake dilimleri 17:00'de tazelenecek." }, hoursAgo(5)),
  S("app_version", {
    min_ios: "2.3.8",
    min_android: "2.3.8",
    store_url_ios: "https://apps.apple.com/tr/app/monarch-coffee/id6745120931",
    store_url_android: "https://play.google.com/store/apps/details?id=com.monarchcoffee.app",
  }),
  S("ota", { critical_after: null }),
  S("splash", { image_url: IMAGES.aralikBardaklar, duration_ms: 4000, background_color: "#FFFFFF" }, daysAgo(4, 9)),
  S("onboarding", ONBOARDING),
  S("mod_churn", {
    enabled: true, window_days: 30, baseline_days: 90, min_baseline_visits: 3,
    risk_threshold: 60, auto_suggest: true, suggest_min_users: 8, cooldown_days: 21,
    reward_type: "free_coffee", reward_amount: 1, reward_valid_days: 10, welcome_card: true,
  }),
  S("mod_content_calendar", { enabled: true }),
  S("mod_automations", { enabled: true, send_start: "10:00", send_end: "21:00", min_gap_hours: 20, catchup_hours: 48, max_per_tick: 500 }),
  S("mod_weather", MOD_WEATHER),
];

// =============================================================== blast_enemies
const BLAST_ENEMIES = [
  ["cekirdek", "Çekirdek yığını", "bean", 1, 1, 10, 1, false],
  ["buz_kupu", "Buz küpü (Iced Latte)", "ice", 1.2, 0.85, 6, 3, false],
  ["yesil_bardak", "Monarch bardağı", "cup", 1.5, 0.9, 4, 6, false],
  ["kopuk", "Köpük topu", "foam", 0.6, 1.4, 5, 2, false],
  ["love_me", "Kırmızı Aralık bardağı (yılbaşı)", "cup", 1.8, 1, 3, 8, false],
  ["dev_cekirdek", "Dev Yirgacheffe çekirdeği", "giant", 3.2, 0.7, 0, 5, true],
  ["latte_boss", "Monarch Latte fincanı", "latte", 3.8, 0.8, 0, 10, true],
  ["moka_pot", "Moka pot", "moka", 4.5, 0.75, 0, 15, true],
  ["kristal", "Kahve kristali", "gem", 2, 1.1, 1, 12, false],
].map(([type, name, sprite_key, hp, sp, w, wave, boss], i) => ({
  id: id(),
  type,
  name,
  sprite_key,
  hp_multiplier: hp,
  speed_multiplier: sp,
  spawn_weight: w,
  min_wave: wave,
  is_boss: boss,
  enabled: true,
  sort_order: i + 1,
  created_at: daysAgo(120 - i),
  updated_at: daysAgo(r.int(3, 60)),
}));

// =============================================================== presence
const PRESENCE = [{ id: 1, singleton: true, window_minutes: 90, updated_at: daysAgo(18, 10) }];

// =============================================================== micro_campaigns (hava)
const MC_BASE = {
  subtitle: "", title_en: "", subtitle_en: "", temp_below: null, temp_above: null,
  days: [1, 2, 3, 4, 5, 6, 7], date_from: null, date_to: null, latch: true,
  bonus_stamps: 0, min_coffees: 1, bonus_repeat: false, free_coffees: 0,
  discount_percent: 0, discount_label: "", discount_label_en: "", discount_scope: "item",
  per_user_daily_limit: 1, daily_cap: null, push_enabled: false, push_title: "", push_body: "",
  push_title_en: "", push_body_en: "", priority: 0, source: "manual", ai_note: "", needs_review: false,
  created_by: ADMIN.id,
};
const MC = [
  {
    name: "Yağmurlu öğleden sonra — 2 kahvede 3. damga",
    title: "Yağmur sürprizi: 2 kahvede 3. damga bizden ☔",
    subtitle: "15:00–18:00 arası 2 kahve al, kartına 1 damga hediye.",
    title_en: "Rainy day treat: 3rd stamp on us ☔",
    subtitle_en: "Buy 2 coffees between 3–6 PM and get a bonus stamp.",
    is_active: true, condition: "rain", start_time: "15:00:00", end_time: "18:00:00",
    bonus_stamps: 1, min_coffees: 2, push_enabled: true,
    push_title: "Yağmur başladı ☔ Monarch'ta fırsat var",
    push_body: "18:00'e kadar 2 kahvede 3. damga bizden. Sıcak bir Monarch Latte'ye ne dersin?",
    push_title_en: "It's raining ☔ A treat awaits at Monarch",
    push_body_en: "Until 6 PM: buy 2 coffees, get a bonus stamp.",
    priority: 3, created_at: daysAgo(41, 14),
  },
  {
    name: "Soğuk sabah — sıcak içeceklerde %10",
    title: "Soğuk sabaha sıcak fırsat: %10 🥶",
    subtitle: "Hava 8°C altındayken 08:00–11:00 arası sıcak içeceklerde %10.",
    title_en: "Cold morning, warm deal: 10% off 🥶",
    subtitle_en: "Below 8°C, 8–11 AM: 10% off hot drinks.",
    is_active: true, condition: "cold", temp_below: 8, start_time: "08:00:00", end_time: "11:00:00",
    discount_percent: 10, discount_label: "Sıcak içeceklerde", discount_label_en: "On hot drinks",
    priority: 2, created_at: daysAgo(29, 9),
  },
  {
    name: "Karlı gün — 2 kahveye 1 Monarch Latte bizden",
    title: "Kar yağıyor ❄️ 2 kahve alana 1 Monarch Latte bizden",
    subtitle: "Kar boyunca 2 kahve alana hesabına 1 ücretsiz kahve.",
    title_en: "Snow day ❄️ Buy 2, get a Monarch Latte on us",
    subtitle_en: "While it snows: buy 2 coffees, get a free one.",
    is_active: true, condition: "snow", start_time: "10:00:00", end_time: "18:00:00",
    free_coffees: 1, min_coffees: 2, daily_cap: 30, push_enabled: true,
    push_title: "Kar yağıyor ❄️", push_body: "2 kahve alana 1 Monarch Latte bizden — bugün 18:00'e kadar.",
    priority: 4, created_at: daysAgo(22, 16),
  },
  {
    name: "Hafta içi tatlı molası",
    title: "14:00–16:00 tatlı molası: %15 🍰",
    subtitle: "Frambuazlı Cheesecake ve Tiramisu'da hafta içi %15.",
    title_en: "Sweet break 2–4 PM: 15% off 🍰",
    subtitle_en: "15% off Frambuazlı Cheesecake and Tiramisu on weekdays.",
    is_active: true, condition: "any", days: [1, 2, 3, 4, 5], start_time: "14:00:00", end_time: "16:00:00",
    discount_percent: 15, discount_label: "Tatlılarda", discount_label_en: "On desserts",
    priority: 1, created_at: daysAgo(15, 11), source: "ai",
  },
  {
    name: "Sıcak gün — Berry Hibiscus Frozen",
    title: "Sıcakta serinle: Frozen'da +1 damga 🥵",
    subtitle: "Hava 31°C üstündeyken Dragon Fruit ve buzlu içeceklerde +1 damga.",
    title_en: "Beat the heat: +1 stamp on Frozen 🥵",
    subtitle_en: "Above 31°C: +1 stamp on Dragon Fruit and iced drinks.",
    is_active: false, condition: "hot", temp_above: 31, start_time: "13:00:00", end_time: "18:00:00",
    bonus_stamps: 1, min_coffees: 1, push_enabled: true,
    push_title: "Bugün çok sıcak 🥵", push_body: "Berry Hibiscus Frozen'da +1 damga seni bekliyor.",
    priority: 0, created_at: daysAgo(160, 12),
  },
  {
    name: "Yağmurda Frambuazlı Cheesecake molası (AI)",
    title: "Yağmur yağarken Frambuazlı Cheesecake molası ☔",
    subtitle: "Bugün 16:00–19:00 arası Frambuazlı Cheesecake'te %15 indirim.",
    title_en: "Rainy afternoon, cheesecake break ☔",
    subtitle_en: "15% off Frambuazlı Cheesecake today, 4–7 PM.",
    is_active: false, needs_review: true, condition: "rain",
    start_time: "16:00:00", end_time: "23:30:00",
    date_from: ymd(), date_to: ymd(),
    discount_percent: 15, discount_label: "Frambuazlı Cheesecake'te", discount_label_en: "On Frambuazlı Cheesecake",
    push_enabled: true, push_title: "Yağmur + cheesecake = 🧡",
    push_body: "Bugün 19:00'a kadar Frambuazlı Cheesecake'da %15. Sıcak bir Monarch Filtre Kahve ile çok iyi gider.",
    source: "autopilot", priority: 2, created_by: null,
    ai_note: "3 kaynak da yağmur görüyor (güven yüksek), 11°C. Bu hafta 1 kampanya yapıldı, sınır 3. Tatlı indirimi talimata uygun.",
    created_at: minutesAgo(38),
  },
].map((c) => ({ id: id(), ...MC_BASE, updated_at: c.created_at, ...c }));

const MC_STATS = {};
MC.forEach((c, i) => {
  if (c.needs_review) return;
  const last30 = c.is_active ? r.int(40, 260) : r.int(0, 12);
  MC_STATS[c.id] = {
    today: c.is_active && (c.condition === "rain" || c.condition === "any") ? r.int(4, 23) : 0,
    last30,
    bonus_stamps: c.bonus_stamps ? Math.round(last30 * 0.8) : 0,
    free_coffees: c.free_coffees ? r.int(8, 30) : 0,
    users: Math.round(last30 * (0.55 + r() * 0.2)),
  };
  void i;
});
const ACTIVATIONS = [];
[0, 1, 2, 4, 6, 9, 11, 13, 16, 20].forEach((d, i) => {
  const c = MC[[0, 1, 0, 3, 1, 0, 2, 3, 1, 0][i]];
  const at = daysAgo(d, Number(c.start_time.slice(0, 2)));
  ACTIVATIONS.push({
    campaign_id: c.id,
    day: ymd(at),
    at,
    pushed_at: c.push_enabled ? new Date(Date.parse(at) + 2 * T.MIN).toISOString() : null,
    push: c.push_enabled ? { tr: { users: r.int(180, 420) }, en: { users: r.int(6, 30) } } : null,
  });
});

// Anlık hava (Samandağ, Aralık): yağmurlu, 11°C.
const WEATHER = {
  last: {
    fetched_at: minutesAgo(6),
    location: MOD_WEATHER.location,
    consensus: {
      temp: 11.4, condition: "rain", is_raining: true, is_snowing: false,
      rain_votes: 3, snow_votes: 0, sources_ok: 3, min_agreement: 2,
      confidence: "high", temp_spread: 1.3,
    },
    sources: [
      { source: "open_meteo", ok: true, temp: 11.2, condition: "rain", precip_mm: 1.8, ms: 212 },
      { source: "met_no", ok: true, temp: 12.1, condition: "rain", precip_mm: 2.3, ms: 348 },
      { source: "wttr", ok: true, temp: 10.8, condition: "rain", precip_mm: 1.1, ms: 611 },
    ],
  },
};

// =============================================================== automation_flows
const step = (o) => ({ id: id().slice(0, 18), reward_type: "none", only_if_no_visit: false, ...o });
const FLOWS = [
  {
    name: "Hoş geldin serisi",
    trigger: "welcome", params: {}, holdout_pct: 10, is_active: true, source: "template",
    steps: [
      step({ delay_hours: 0, title: "Monarch'a hoş geldin {ad}! ☕", body: "Kasada QR kodunu okut, ilk damganı hemen kazan. Brewed with passion, served with love!", title_en: "Welcome to Monarch, {ad}! ☕", body_en: "Scan your QR at the till and earn your first stamp." }),
      step({ delay_hours: 48, only_if_no_visit: true, title: "İlk Monarch Latte'n seni bekliyor", body: "Her kahvede bir damga, kart dolunca bir kahve bizden.", title_en: "Your first Monarch Latte awaits", body_en: "A stamp with every coffee — fill the card and one's on us." }),
      step({ delay_hours: 168, only_if_no_visit: true, reward_type: "stamps", reward_amount: 1, title: "Kartına 1 damga ekledik 🎁", body: "Hoş geldin hediyen kartında. İlk kahvende görüşelim!", title_en: "We added 1 stamp to your card 🎁", body_en: "Your welcome gift is on your card. See you soon!" }),
    ],
    created_at: daysAgo(96, 10),
  },
  {
    name: "Kartın dolmak üzere",
    trigger: "near_reward_idle", params: { stamps_left: 1, idle_days: 5 }, holdout_pct: 10, is_active: true, source: "ai",
    steps: [
      step({ delay_hours: 0, title: "{ad}, bedavaya {kalan} damga kaldı!", body: "Bir kahve daha ve sıradaki Monarch Latte bizden ☕", title_en: "{ad}, just {kalan} stamp to go!", body_en: "One more coffee and the next Monarch Latte is on us ☕" }),
      step({ delay_hours: 72, title: "Kartın tamamlanmayı bekliyor", body: "Bedava kahvene çok az kaldı — bugün uğrayıp bir Espresso Italiano'ya ne dersin?", title_en: "Your card is almost full", body_en: "Your free coffee is so close — drop by for an Espresso Italiano?" }),
    ],
    created_at: daysAgo(71, 15),
  },
  {
    name: "Geri kazanma — Seni özledik",
    trigger: "winback", params: { idle_days: 30, min_visits: 3 }, holdout_pct: 15, is_active: true, source: "template",
    steps: [
      step({ delay_hours: 0, title: "Seni özledik ☕", body: "Bir süredir görüşemedik. En sevdiğin kahve yeşil bardağında hazır.", title_en: "We miss you ☕", body_en: "It's been a while. Your favourite coffee is ready." }),
      step({ delay_hours: 168, only_if_no_visit: true, reward_type: "stamps", reward_amount: 1, title: "Kartına 1 damga ekledik", body: "Dönüşün için küçük bir hediye — kartında seni bekliyor.", title_en: "We added a stamp to your card", body_en: "A little gift for your return." }),
      step({ delay_hours: 504, only_if_no_visit: true, reward_type: "discount", reward_amount: 20, reward_valid_days: 7, title: "Sana özel %20 indirim", body: "7 gün geçerli; kasada QR'ını okutman yeterli. Tiramisu da dahil!", title_en: "20% off, just for you", body_en: "Valid for 7 days — just scan your QR at the till." }),
    ],
    created_at: daysAgo(64, 11),
  },
  {
    name: "Bedava hakkını unutma",
    trigger: "unused_free", params: { idle_days: 10 }, holdout_pct: 0, is_active: true, source: "template",
    steps: [
      step({ delay_hours: 0, title: "{bedava} bedava kahven seni bekliyor 🎁", body: "Hakkın hesabında duruyor; kasada QR'ını okutman yeterli.", title_en: "{bedava} free coffee waiting for you 🎁", body_en: "It's in your account — just scan your QR at the till." }),
    ],
    created_at: daysAgo(52, 13),
  },
  {
    name: "İlk ziyaret teşekkürü",
    trigger: "first_visit", params: {}, holdout_pct: 10, is_active: false, source: "manual",
    steps: [
      step({ delay_hours: 2, title: "İlk damgan hayırlı olsun! 🎉", body: "Monarch'ı seçtiğin için teşekkürler. Kartın dolunca kahve bizden.", title_en: "Your first stamp! 🎉", body_en: "Thanks for choosing Monarch." }),
      step({ delay_hours: 120, only_if_no_visit: true, title: "Bir kahve daha?", body: "Kartında {damga} damga var — sıradaki Raspberry Macaron Iced Latte olsun mu?", title_en: "Another coffee?", body_en: "You have {damga} stamps — how about a Raspberry Macaron Iced Latte next?" }),
    ],
    created_at: daysAgo(12, 17),
  },
].map((f) => ({ id: id(), activated_at: f.is_active ? f.created_at : null, updated_at: f.created_at, created_by: ADMIN.id, ...f }));

const FLOW_STATS = {};
FLOWS.forEach((f, i) => {
  if (!f.is_active) return;
  const sent = [412, 268, 191, 137][i] || 50;
  const conv = Math.round(sent * [0.41, 0.47, 0.22, 0.58][i]);
  const holdout = Math.round((sent * f.holdout_pct) / 100);
  FLOW_STATS[f.id] = {
    sent,
    sent_30: Math.round(sent * 0.34),
    converted: conv,
    holdout,
    holdout_converted: Math.round(holdout * [0.24, 0.29, 0.09, 0.4][i]),
    last_at: hoursAgo(r.int(1, 20)),
    steps: Object.fromEntries(f.steps.map((s, k) => [s.id, { sent: Math.round(sent / (k + 1)), converted: Math.round(conv / (k + 1.4)) }])),
  };
});

// =============================================================== content_calendar_events (açılış)
const CC_EVENTS = [
  {
    title: "Yılbaşı açılışı — Kırmızı Aralık",
    starts_at: daysAgo(4, 6),
    ends_at: daysAhead(26, 23),
    repeat: null,
    payload: { image_url: IMAGES.aralikBardaklar, background_color: "#FFFFFF", duration_ms: 4000 },
  },
  {
    title: "Hafta sonu Frambuazlı Cheesecake",
    starts_at: (() => {
      const d = new Date();
      d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7) - 7);
      d.setHours(8, 0, 0, 0);
      return d.toISOString();
    })(),
    ends_at: (() => {
      const d = new Date();
      d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7) - 7 + 1);
      d.setHours(22, 0, 0, 0);
      return d.toISOString();
    })(),
    repeat: { freq: "weekly", until: ymd(daysAhead(60)) },
    payload: { image_url: IMAGES.tiramisuLatte, background_color: "#FFFFFF", duration_ms: 3500 },
  },
  {
    title: "Coffee City lansmanı",
    starts_at: daysAhead(12, 7),
    ends_at: daysAhead(15, 23),
    repeat: null,
    payload: { image_url: IMAGES.bubbleLatte, background_color: "#136B2C", duration_ms: 4500 },
  },
  {
    title: "Her Yudumda Bir Yol Hikâyesi",
    starts_at: daysAgo(24, 7),
    ends_at: daysAgo(17, 23),
    repeat: null,
    payload: { image_url: IMAGES.dondurmaTabela, background_color: "#FFFFFF", duration_ms: 4000 },
  },
].map((e) => ({ id: id(), kind: "splash", enabled: true, created_by: ADMIN.id, updated_by: ADMIN.id, created_at: daysAgo(30), updated_at: daysAgo(5), ...e }));

// =============================================================== oyun ödülleri
const GAMES = [
  ["parrot", "Kuş Uçuşu", 220, 1400],
  ["piano", "Piyano Karoları", 80, 620],
  ["jungle", "Çekirdek Peşinde", 1800, 24000],
  ["blast", "Çekirdek Patlaması", 3000, 58000],
  ["ninja", "Barista Ninja", 18, 140],
  ["hit", "Kahve Hit", 12, 96],
  ["blok", "Blok Fırtınası", 400, 5200],
  ["savas", "Kahve Savaşları", 1100, 1720],
];
const award = {
  schedule: { enabled: true, day: 1, time: "12:00", coffees: 2 },
  period_start: null,
  scores: {}, // game → [{score_id, user_id, name, score}]
  history: [],
};
const firstOfMonth = (offset = 0) => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + offset, 1, 12, 0, 0);
};
function nextRun(s) {
  if (!s.enabled) return null;
  const [hh, mm] = String(s.time || "12:00").split(":").map(Number);
  const now = new Date();
  for (let k = 0; k < 3; k++) {
    const base = new Date(now.getFullYear(), now.getMonth() + k, 1);
    const last = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
    const d = new Date(base.getFullYear(), base.getMonth(), Math.min(s.day, last), hh, mm);
    if (d > now) return d.toISOString();
  }
  return null;
}
award.period_start = firstOfMonth(0).toISOString();
GAMES.forEach(([g, , lo, hi]) => {
  const people = r.shuffle(pickers).slice(0, 5);
  const scores = people
    .map((c) => ({ score_id: id(), user_id: c.id, name: short(c), score: Math.round(lo + (hi - lo) * (0.35 + r() * 0.65)) }))
    .sort((a, b) => b.score - a.score);
  award.scores[g] = scores;
});
[1, 2].forEach((m) => {
  const at = firstOfMonth(-m + 1);
  at.setMinutes(r.int(0, 4));
  GAMES.forEach(([g, name, lo, hi]) => {
    const c = r.pick(pickers);
    award.history.push({
      game: g, game_name: name, user_id: c.id, name: short(c),
      score: Math.round(lo + (hi - lo) * (0.8 + r() * 0.2)),
      coffees: 2, awarded_at: at.toISOString(), trigger: m === 2 && g === "savas" ? "manual" : "auto",
    });
  });
});
award.history.sort((a, b) => (a.awarded_at < b.awarded_at ? 1 : -1));
const PLAYERS = { parrot: 184, piano: 121, jungle: 143, blast: 167, ninja: 96, hit: 88, blok: 112, savas: 74 };

// =============================================================== Kahve Savaşları
const clash = (() => {
  const ppl = r.shuffle(pickers).slice(0, 20);
  const held = [
    { user: ppl[0], wins: 41, losses: 3, flags: 4, state: "held", rating: 1912 },
    { user: ppl[1], wins: 28, losses: 6, flags: 2, state: "held", rating: 1744 },
    { user: ppl[2], wins: 19, losses: 11, flags: 1, state: "approved", rating: 1588 },
  ].map((h) => ({ user_id: h.user.id, name: short(h.user), wins: h.wins, losses: h.losses, flags: h.flags, state: h.state, rating: h.rating }));
  const reports = [
    { who: ppl[3], reason: "name", at: hoursAgo(3), count: 3 },
    { who: ppl[0], reason: "cheat", at: hoursAgo(9), count: 2 },
    { who: ppl[4], reason: "afk", at: daysAgo(1, 19), count: 1 },
    { who: ppl[5], reason: "abuse", at: daysAgo(2, 21), count: 2 },
  ].map((x) => ({ id: id(), reported_user: x.who.id, reported_name: short(x.who), reason: x.reason, at: x.at, count: x.count, status: "open" }));
  const flagged = [
    { at: hoursAgo(2), turns: 4, flags: ["too_short", "passive_loss"], a: ppl[0], b: ppl[6], dmg: [312, 0], delta: [18, -18], left: [false, true] },
    { at: hoursAgo(6), turns: 9, flags: ["pair_cap"], a: ppl[0], b: ppl[6], dmg: [540, 210], delta: [4, -4] },
    { at: hoursAgo(14), turns: 3, flags: ["too_short"], a: ppl[1], b: ppl[7], dmg: [280, 15], delta: [16, -16] },
    { at: daysAgo(1, 20), turns: 12, flags: ["rules_mismatch"], a: ppl[8], b: ppl[2], dmg: [610, 655], delta: [-11, 11] },
    { at: daysAgo(2, 18), turns: 5, flags: ["pair_cap", "passive_loss"], a: ppl[1], b: ppl[9], dmg: [400, 0], delta: [12, -12], left: [false, true] },
    { at: daysAgo(3, 22), turns: 2, flags: ["too_short"], a: ppl[10], b: ppl[11], dmg: [190, 0], delta: [15, -15], left: [false, true] },
  ].map((m) => ({
    id: id(), at: m.at, turns: m.turns, flags: m.flags,
    players: [m.a, m.b].map((p, i) => ({ user_id: p.id, name: short(p), won: i === 0 ? m.dmg[0] >= m.dmg[1] : m.dmg[1] > m.dmg[0], dmg: m.dmg[i], delta: m.delta[i], left: !!m.left?.[i] })),
  }));
  return { held, reports, flagged };
})();

// =============================================================== churn
const churn = (() => {
  const pool = CUSTOMERS.filter((c) => c.is_active && c.total_coffees >= 8);
  let highIds = null;
  try {
    const seg = growth.segmentUsers?.("churn_risk", { min_score: 60 });
    if (Array.isArray(seg)) highIds = new Set(seg.map((c) => c.id));
  } catch {
    highIds = null;
  }
  const raw = pool.map((c) => {
    const joined = Math.max(14, (Date.now() - Date.parse(c.created_at)) / T.DAY);
    const typical = Math.max(2, Math.min(21, Math.round(joined / Math.max(1, c.total_coffees / 1.4))));
    const daysSince = Math.max(0, Math.round((Date.now() - Date.parse(c.last_seen_at)) / T.DAY));
    const expected = +Math.max(1, 30 / typical).toFixed(1);
    const recent = Math.max(0, Math.round(expected * Math.max(0, 1 - daysSince / (typical * 3)) * (0.5 + r() * 0.5)));
    const drop = Math.min(1, Math.max(0, 1 - recent / expected));
    const late = Math.min(1, daysSince / (typical * 3));
    return { c, typical, daysSince, expected, recent, raw: 0.5 * drop + 0.5 * late + r() * 0.05 };
  });
  raw.sort((a, b) => b.raw - a.raw);
  const highs = highIds ? raw.filter((x) => highIds.has(x.c.id)) : raw.slice(0, Math.round(raw.length * 0.15));
  const highSet = new Set(highs);
  const rest = raw.filter((x) => !highSet.has(x));
  const mediumN = Math.round(raw.length * 0.25);
  const row = (x, score) => ({
    user_id: x.c.id, name: fullName(x.c), score,
    level: score >= 60 ? "high" : score >= 35 ? "medium" : "low",
    recent: x.recent, expected: x.expected, days_since: x.daysSince, typical_gap: x.typical,
    total_coffees: x.c.total_coffees, campaign_ok: r() > 0.18,
  });
  const lerp = (i, n, hi, lo) => Math.round(hi - (n > 1 ? i / (n - 1) : 0) * (hi - lo));
  const rows = [
    ...highs.map((x, i) => row(x, lerp(i, highs.length, 97, 60))),
    ...rest.slice(0, mediumN).map((x, i) => row(x, lerp(i, mediumN, 59, 35))),
    ...rest.slice(mediumN).map((x, i, a) => row(x, lerp(i, a.length, 34, 3))),
  ];
  return { rows, last_run: { ran_at: (() => { const d = new Date(); d.setHours(3, 30, 0, 0); if (d > new Date()) d.setDate(d.getDate() - 1); return d.toISOString(); })(), suggested: true } };
})();
const churnCounts = () => ({
  high: churn.rows.filter((x) => x.level === "high").length,
  medium: churn.rows.filter((x) => x.level === "medium").length,
  low: churn.rows.filter((x) => x.level === "low").length,
  total: churn.rows.length,
});

// =============================================================== sadakat sürümleri
const LOYALTY_VERSIONS = [
  { stamps_per_card: 8, free_per_card: 1, next_stamps_per_card: 10, created_at: daysAgo(34, 10), snapshot_rows: 142, created_by_name: fullName(ADMIN), restored_at: null },
  { stamps_per_card: 5, free_per_card: 1, next_stamps_per_card: 8, created_at: daysAgo(118, 15), snapshot_rows: 97, created_by_name: fullName(ADMIN), restored_at: null },
  { stamps_per_card: 6, free_per_card: 1, next_stamps_per_card: 5, created_at: daysAgo(201, 12), snapshot_rows: 58, created_by_name: fullName(STAFF[1]), restored_at: null },
].map((v) => ({ id: id(), ...v }));

// =============================================================== yardımcılar: tekrar açma
const addFreq = (d, freq, n = 1) => {
  const x = new Date(d);
  if (freq === "daily") x.setDate(x.getDate() + n);
  else if (freq === "weekly") x.setDate(x.getDate() + 7 * n);
  else if (freq === "monthly") x.setMonth(x.getMonth() + n);
  else if (freq === "yearly") x.setFullYear(x.getFullYear() + n);
  return x;
};
/** Pencere tekrarları: [start,end) çiftleri, [from,to) ile kesişenler. */
function occurrences(start, end, repeat, from, to, limit = 400) {
  const out = [];
  const s0 = new Date(start);
  if (Number.isNaN(s0.getTime())) return out;
  const dur = end ? new Date(end) - s0 : 0;
  const freq = repeat?.freq;
  const until = repeat?.until ? new Date(`${repeat.until}T23:59:59`) : null;
  if (!freq || freq === "none") {
    const e = new Date(s0.getTime() + dur);
    if (s0 < to && (dur ? e > from : s0 >= from)) out.push([s0, dur ? e : null]);
    return out;
  }
  for (let k = 0; k < 2000 && out.length < limit; k++) {
    const s = addFreq(s0, freq, k);
    if (s >= to || (until && s > until)) break;
    const e = new Date(s.getTime() + dur);
    if (dur ? e > from : s >= from) out.push([s, dur ? e : null]);
  }
  return out;
}
/** Bildirim tekrar kuralında sıradaki tur. */
function nextNotif(rec, t) {
  const d = new Date(t);
  if (rec.freq === "weekly" && Array.isArray(rec.days) && rec.days.length) {
    for (let k = 1; k <= 7; k++) {
      const x = new Date(d);
      x.setDate(x.getDate() + k);
      if (rec.days.includes(((x.getDay() + 6) % 7) + 1)) return x;
    }
  }
  return addFreq(d, rec.freq || "daily");
}
const live = (it) => {
  const n = Date.now();
  const p = it.publish_at ? Date.parse(it.publish_at) : null;
  const e = it.unpublish_at ? Date.parse(it.unpublish_at) : null;
  return (p == null || p <= n) && (e == null || e > n);
};
const SCHED_SECTIONS = ["carousel", "posters", "announcements", "products"];

// =============================================================== smart-ai şablonları
const AI_COPY = {
  welcome: [
    ["Hoş geldin {ad}, ilk yudum seni bekliyor ☕", "QR'ını kasada okut, ilk damgan anında kartında. Brewed with passion, served with love!", "Welcome {ad}, your first sip awaits ☕", "Scan your QR at the till — your first stamp lands instantly."],
    ["Monarch Latte'yi denedin mi?", "Şubemizin favorisi; her kahvede bir damga, kart dolunca biri bizden.", "Tried our Monarch Latte?", "Our house favourite — a stamp with every coffee."],
    ["Kartına hoş geldin damgası 🎁", "Bir damgayı biz ekledik. Yeşil bardağın hazır, görüşmek üzere!", "A welcome stamp on us 🎁", "We added a stamp. Your green cup is ready!"],
  ],
  first_visit: [
    ["İlk damgan hayırlı olsun {ad}! 🎉", "Bizi seçtiğin için teşekkürler — sıradaki kahvende görüşelim.", "Congrats on your first stamp, {ad}! 🎉", "Thanks for choosing us — see you for the next one."],
    ["{damga} damga oldu bile", "Bir Raspberry Macaron Iced Latte ya da Espresso Italiano ile karta bir damga daha?", "Already {damga} stamps", "One more with a Raspberry Macaron Iced Latte or Espresso Italiano?"],
  ],
  near_reward_idle: [
    ["{ad}, bedavaya sadece {kalan} damga!", "Bir kahve daha, sıradaki Monarch Latte bizden ☕", "{ad}, only {kalan} stamp to go!", "One more coffee and the next Monarch Latte is on us ☕"],
    ["Kartın neredeyse dolu 💚", "Bugün uğra, bedava kahveni hak et. Tiramisu da yanına çok yakışır.", "Your card is almost full 💚", "Drop by today and earn your free coffee."],
  ],
  winback: [
    ["Seni özledik {ad} ☕", "Bir süredir yoksun; Monarch Filtre Kahve'n seni bekliyor.", "We miss you, {ad} ☕", "It's been a while — your filter coffee is waiting."],
    ["Dönüşüne küçük bir hediye 🎁", "Kartına bir damga ekledik. Brewed with passion, served with love, kahven burada.", "A little gift for your return 🎁", "We added a stamp to your card."],
    ["Sana özel indirim", "Bu hafta geçerli indirimin hazır — Frambuazlı Cheesecake ile birlikte dene.", "A discount just for you", "Valid this week — try it with a Frambuazlı Cheesecake slice."],
  ],
  unused_free: [
    ["{bedava} bedava kahven duruyor 🎁", "Unutma: hakkın hesabında. Kasada QR'ını okutman yeterli.", "{bedava} free coffee waiting 🎁", "Don't forget — just scan your QR at the till."],
    ["Bedava kahven hâlâ seni bekliyor", "Soğuk günlere sıcak bir Monarch Latte iyi gider.", "Your free coffee is still waiting", "A warm Monarch Latte suits these cold days."],
  ],
};

function aiWeatherCampaign(body) {
  const want = body.reward_type;
  const cond = body.condition || "rain";
  const base = {
    name: "", condition: cond, days: [1, 2, 3, 4, 5, 6, 7], start_time: "15:00", end_time: "18:00",
    bonus_stamps: 0, free_coffees: 0, discount_percent: 0, min_coffees: 1, per_user_daily_limit: 1,
    push_enabled: true, source: "ai", latch: true, priority: 1,
  };
  const C = {
    rain: ["Yağmurda sıcak mola ☔", "Rainy-day warm break ☔", "Yağmur yağarken içerisi sıcacık; Monarch Latte seni bekliyor."],
    snow: ["Kar yağarken Monarch Latte ❄️", "Snowy day Monarch Latte ❄️", "Kar boyunca sıcacık bir fincan bizden."],
    cold: ["Soğuk güne sıcak fırsat 🥶", "Cold day, warm deal 🥶", "Hava soğudu, sıcak içecekler fırsatta."],
    hot: ["Sıcakta Berry Hibiscus Frozen 🥵", "Beat the heat 🥵", "Berry Hibiscus Frozen ile serinle."],
    any: ["Öğleden sonra kahve molası ⚡", "Afternoon coffee break ⚡", "14:00–16:00 arası küçük bir mola."],
  }[cond] || ["Hava fırsatı", "Weather deal", "Bugüne özel fırsat."];
  const out = { ...base, title: C[0], title_en: C[1], subtitle: C[2], subtitle_en: "", ai_note: body.brief ? `İstek: ${body.brief}` : "Anlık hava ve 18 saatlik tahmine göre hazırlandı." };
  const kind = want || (cond === "cold" ? "discount" : "stamps");
  if (kind === "stamps") Object.assign(out, { bonus_stamps: 1, min_coffees: 2, subtitle: `${C[2]} 2 kahve alana +1 damga.` });
  else if (kind === "free_coffee") Object.assign(out, { free_coffees: 1, min_coffees: 2, daily_cap: 25, subtitle: `${C[2]} 2 kahve alana 1 kahve bizden.` });
  else if (kind === "discount") Object.assign(out, { discount_percent: 15, discount_label: "Tatlılarda", discount_label_en: "On desserts", subtitle: `${C[2]} Tatlılarda %15.` });
  out.push_title = out.title;
  out.push_body = out.subtitle;
  out.push_title_en = out.title_en;
  out.name = out.title.replace(/[☔❄️🥶🥵⚡]/gu, "").trim();
  return out;
}

// =============================================================== modül
export default {
  tables: {
    app_settings: APP_SETTINGS,
    blast_enemies: BLAST_ENEMIES,
    presence_settings: PRESENCE,
    micro_campaigns: MC,
    automation_flows: FLOWS,
    content_calendar_events: CC_EVENTS,
    content_schedule_parked: [],
  },

  rpc: {
    // ------------------------------------------------ sadakat
    list_loyalty_versions: ({ p_limit = 20 }) => ({
      success: true,
      versions: [...LOYALTY_VERSIONS].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(0, p_limit),
    }),
    set_loyalty_config: ({ p_stamps_per_card, p_free_per_card, p_bulk_enabled }, ctx) => {
      const n = Math.floor(Number(p_stamps_per_card));
      const f = Math.floor(Number(p_free_per_card));
      if (!(n >= 1 && n <= 50)) throw new ctx.MockError("Kart eşiği 1–50 arasında olmalı");
      if (!(f >= 1 && f <= 10)) throw new ctx.MockError("Bedava kahve adedi 1–10 arasında olmalı");
      const cur = setting(ctx.db, "loyalty_v2") || {};
      const changed = Number(cur.stamps_per_card) !== n;
      const users = (ctx.db.profiles || CUSTOMERS).length;
      if (changed) {
        LOYALTY_VERSIONS.unshift({
          id: uuid(), stamps_per_card: Number(cur.stamps_per_card) || 10, free_per_card: Number(cur.free_per_card) || 1,
          next_stamps_per_card: n, created_at: new Date().toISOString(), snapshot_rows: users,
          created_by_name: fullName(ADMIN), restored_at: null,
        });
      }
      putSetting(ctx.db, "loyalty_v2", { ...cur, stamps_per_card: n, free_per_card: f, enabled: p_bulk_enabled === true });
      const granted = changed && n < Number(cur.stamps_per_card) ? Math.round(users * 0.06) : 0;
      return {
        success: true,
        changed,
        message: changed ? `Kart eşiği ${cur.stamps_per_card} → ${n} kahve` : "Değişiklik yok",
        users_updated: changed ? Math.round(users * 0.82) : 0,
        free_coffees_granted: granted,
      };
    },
    set_referral_stamps: ({ p_stamps, p_max }, ctx) => {
      const cur = setting(ctx.db, "loyalty_v2") || {};
      putSetting(ctx.db, "loyalty_v2", {
        ...cur,
        referral_stamps: Math.max(0, Math.min(10, Math.floor(Number(p_stamps) || 0))),
        referral_max_stamps: Math.max(0, Math.min(1000, Math.floor(Number(p_max) || 0))),
      });
      return { success: true };
    },
    restore_loyalty_version: ({ p_version_id, p_dry_run }, ctx) => {
      const v = LOYALTY_VERSIONS.find((x) => x.id === p_version_id);
      if (!v) throw new ctx.MockError("Sürüm bulunamadı");
      if (p_dry_run) return { success: true, users_to_restore: v.snapshot_rows - 3, users_gone: 3 };
      const cur = setting(ctx.db, "loyalty_v2") || {};
      LOYALTY_VERSIONS.unshift({
        id: uuid(), stamps_per_card: Number(cur.stamps_per_card) || 10, free_per_card: Number(cur.free_per_card) || 1,
        next_stamps_per_card: v.stamps_per_card, created_at: new Date().toISOString(),
        snapshot_rows: (ctx.db.profiles || CUSTOMERS).length, created_by_name: fullName(ADMIN), restored_at: null,
      });
      v.restored_at = new Date().toISOString();
      putSetting(ctx.db, "loyalty_v2", { ...cur, stamps_per_card: v.stamps_per_card, free_per_card: v.free_per_card });
      return { success: true, message: `${v.stamps_per_card} kahvelik sürüme dönüldü — ${v.snapshot_rows - 3} kullanıcı geri yazıldı` };
    },

    // ------------------------------------------------ oyun ödülleri
    game_award_status: (_a, ctx) => {
      const gs = setting(ctx.db, "game_settings") || {};
      return {
        now: new Date().toISOString(),
        period_start: award.period_start,
        next_run_at: nextRun(award.schedule),
        schedule: { ...award.schedule },
        games: GAMES.map(([g, name]) => ({
          game: g,
          name,
          enabled: gs[g] !== false,
          players: award.scores[g].length ? PLAYERS[g] : 0,
          top: award.scores[g].slice(0, 3).map((s, i) => ({ ...s, rank: i + 1 })),
        })),
        history: award.history.slice(0, 20),
      };
    },
    game_award_set_schedule: ({ p_enabled, p_day, p_time, p_coffees }, ctx) => {
      const day = Math.floor(Number(p_day));
      const coffees = Math.floor(Number(p_coffees));
      if (!(day >= 1 && day <= 31)) throw new ctx.MockError("Gün 1–31 arasında olmalı");
      if (!(coffees >= 1 && coffees <= 10)) throw new ctx.MockError("Kahve adedi 1–10 arasında olmalı");
      if (!/^\d{2}:\d{2}/.test(p_time || "")) throw new ctx.MockError("Saat geçersiz");
      award.schedule = { enabled: p_enabled !== false, day, time: p_time.slice(0, 5), coffees };
      return { success: true, next_run_at: nextRun(award.schedule) };
    },
    game_award_distribute_now: ({ p_coffees }, ctx) => {
      const gs = setting(ctx.db, "game_settings") || {};
      const now = new Date().toISOString();
      let n = 0;
      GAMES.forEach(([g, name]) => {
        const top = award.scores[g][0];
        if (!top || gs[g] === false) return;
        award.history.unshift({ game: g, game_name: name, user_id: top.user_id, name: top.name, score: top.score, coffees: p_coffees || 1, awarded_at: now, trigger: "manual" });
        n++;
      });
      GAMES.forEach(([g]) => (award.scores[g] = []));
      award.period_start = now;
      return { success: true, awarded: n, message: `${n} oyunun birincisine ${p_coffees || 1}'er ücretsiz kahve tanımlandı · yeni dönem başladı` };
    },
    admin_delete_game_score: ({ p_id }) => {
      for (const [g] of GAMES) {
        const i = award.scores[g].findIndex((s) => s.score_id === p_id);
        if (i >= 0) {
          award.scores[g].splice(i, 1);
          return true;
        }
      }
      return false;
    },

    // ------------------------------------------------ Kahve Savaşları
    clash_review_list: () => ({
      held: clash.held.filter((h) => h.state === "held" || h.state === "approved"),
      reports: clash.reports.filter((x) => x.status === "open"),
      flagged_matches: clash.flagged,
    }),
    clash_review_set: ({ p_user, p_state }, ctx) => {
      const h = clash.held.find((x) => x.user_id === p_user);
      if (!h) throw new ctx.MockError("Oyuncu bulunamadı");
      if (p_state === "approved" || p_state === "banned") clash.held = clash.held.filter((x) => x !== h);
      else h.state = p_state;
      return true;
    },
    clash_report_resolve: ({ p_id, p_status }, ctx) => {
      const x = clash.reports.find((y) => y.id === p_id);
      if (!x) throw new ctx.MockError("Şikâyet bulunamadı");
      x.status = p_status;
      return true;
    },

    // ------------------------------------------------ churn
    churn_overview: ({ p_limit = 100 }, ctx) => ({
      counts: churnCounts(),
      last_run: churn.last_run,
      top: churn.rows.filter((x) => x.level !== "low").slice(0, p_limit),
      campaigns: (ctx.db.campaigns || [])
        .filter((c) => c.segment === "churn_risk" && c.status !== "cancelled")
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
        .slice(0, 10)
        .map((c) => ({
          id: c.id, name: c.name, status: c.status, audience_count: c.audience_count ?? churnCounts().high,
          reward_type: c.reward_type, reward_amount: c.reward_amount, reward_valid_days: c.reward_valid_days,
          sent_at: c.sent_at, created_at: c.created_at, created_by: c.created_by, results: c.results,
        })),
    }),
    churn_recompute: () => {
      churn.rows.forEach((x) => {
        const lo = x.level === "high" ? 60 : x.level === "medium" ? 35 : 0;
        const hi = x.level === "high" ? 100 : x.level === "medium" ? 59 : 34;
        x.score = Math.max(lo, Math.min(hi, x.score + Math.round((Math.random() - 0.5) * 4)));
      });
      churn.rows.sort((a, b) => b.score - a.score);
      churn.last_run = { ran_at: new Date().toISOString(), suggested: false };
      const c = churnCounts();
      return { scored: c.total, high: c.high, medium: c.medium };
    },

    // ------------------------------------------------ otomasyonlar
    automation_overview: (_a, ctx) => ({
      enabled: setting(ctx.db, "mod_automations")?.enabled === true,
      flows: [...(ctx.db.automation_flows || [])].sort((a, b) => (a.created_at < b.created_at ? -1 : 1)),
      stats: FLOW_STATS,
    }),
    automation_estimate: ({ p }) => {
      const t = p?.trigger;
      const pr = p?.params || {};
      const base = {
        welcome: 38, first_visit: 22,
        near_reward_idle: 14 + (Number(pr.stamps_left) || 1) * 9 - Math.min(10, Number(pr.idle_days) || 5),
        winback: Math.max(6, 61 - Math.round((Number(pr.idle_days) || 30) / 3) - (Number(pr.min_visits) || 2) * 2),
        unused_free: Math.max(4, 33 - Math.round((Number(pr.idle_days) || 10) / 2)),
      }[t] ?? 20;
      const steps = p?.steps || [];
      return {
        matching_now: Math.max(0, base),
        per_step_last7: steps.map((s, i) => Math.max(0, Math.round((base * 0.6) / (1 + i * 0.7)))),
      };
    },
    automation_flow_save: ({ p }, ctx) => {
      if (!p?.name?.trim()) throw new ctx.MockError("Akış adı zorunlu");
      if (!Array.isArray(p.steps) || !p.steps.length) throw new ctx.MockError("En az bir adım olmalı");
      if (p.steps.some((s) => !s.title?.trim() || !s.body?.trim())) throw new ctx.MockError("Her adımın başlığı ve mesajı dolu olmalı");
      const list = (ctx.db.automation_flows ||= []);
      const now = new Date().toISOString();
      let row = p.id ? list.find((x) => x.id === p.id) : null;
      if (row) {
        const wasActive = row.is_active;
        Object.assign(row, p, { updated_at: now });
        if (p.is_active && !wasActive) row.activated_at = now;
      } else {
        row = { ...p, id: uuid(), created_at: now, updated_at: now, created_by: ctx.user.id, activated_at: p.is_active ? now : null };
        list.push(row);
      }
      return row;
    },
    automation_flow_delete: ({ p_id }, ctx) => {
      ctx.db.automation_flows = (ctx.db.automation_flows || []).filter((x) => x.id !== p_id);
      delete FLOW_STATS[p_id];
      return true;
    },
    automation_test_send: ({ p_step }) => {
      const fill = (t) => String(t || "").replace(/\{ad\}/g, ADMIN.first_name).replace(/\{damga\}/g, "6").replace(/\{kalan\}/g, "4").replace(/\{bedava\}/g, "1").replace(/\{gun\}/g, "5");
      return { success: true, devices: 2, title: fill(p_step?.title), body: fill(p_step?.body) };
    },

    // ------------------------------------------------ hava
    weather_panel_status: (_a, ctx) => {
      const c = WEATHER.last.consensus;
      const now = new Date();
      const hm = now.toLocaleTimeString("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" });
      const dow = ((now.getDay() + 6) % 7) + 1;
      const today = ymd(now);
      const condOk = (m) =>
        m.condition === "any" ||
        (m.condition === "rain" && c.is_raining) ||
        (m.condition === "snow" && c.is_snowing) ||
        (m.condition === "cold" && c.temp <= (m.temp_below ?? 10)) ||
        (m.condition === "hot" && c.temp >= (m.temp_above ?? 28)) ||
        m.condition === c.condition;
      const liveIds = (ctx.db.micro_campaigns || [])
        .filter((m) => m.is_active && !m.needs_review && condOk(m))
        .filter((m) => (m.days || []).includes(dow))
        .filter((m) => (!m.date_from || m.date_from <= today) && (!m.date_to || m.date_to >= today))
        .filter((m) => String(m.start_time).slice(0, 5) <= hm && hm < String(m.end_time).slice(0, 5))
        .map((m) => m.id);
      return {
        enabled: setting(ctx.db, "mod_weather")?.enabled === true,
        weather: { condition: c.condition, temp: c.temp, is_raining: c.is_raining, is_snowing: c.is_snowing },
        last: WEATHER.last,
        history: Array.from({ length: 12 }, (_, i) => ({ at: minutesAgo(6 + i * 10), c: { ...c, temp: +(c.temp + Math.sin(i) * 0.6).toFixed(1) } })).reverse(),
        live: liveIds,
        stats: MC_STATS,
        activations: ACTIVATIONS,
      };
    },

    // ------------------------------------------------ içerik takvimi
    content_calendar_range: ({ p_from, p_to }, ctx) => {
      const from = new Date(p_from);
      const to = new Date(p_to);
      if (!(to > from) || to - from > 62 * T.DAY) throw new ctx.MockError("Geçersiz aralık");
      const db = ctx.db;
      const out = [];

      // Anasayfa öğeleri (canlı + park), yalnız zamanlı olanlar.
      const homeItems = [];
      for (const h of db.home_content || []) {
        if (SCHED_SECTIONS.includes(h.section) && Array.isArray(h.items)) h.items.forEach((it) => homeItems.push([h.section, it]));
      }
      for (const c of db.content_schedule_parked || []) (c.items || []).forEach((it) => homeItems.push([c.section, it]));
      const seen = new Set();
      for (const [section, it] of homeItems) {
        const key = `${section}:${it?.id}`;
        if (it?.id && seen.has(key)) continue;
        seen.add(key);
        const p = it?.publish_at ? new Date(it.publish_at) : null;
        const e = it?.unpublish_at ? new Date(it.unpublish_at) : null;
        if (!p && !e) continue;
        const win = p && e && e > p;
        for (const [os, oe] of occurrences(p || e, win ? e : null, win ? it.repeat : null, from, to)) {
          out.push({
            src: "home", kind: section, id: it.id,
            title: it.title || it.name || it.text || "Öğe",
            image: it.image || null, start: os.toISOString(), end: oe ? oe.toISOString() : null,
            point: !p ? "unpublish" : !win ? "publish" : null,
            repeat: it.repeat || null, live: live(it), item: it,
          });
        }
      }

      // Blog
      for (const b of db.blog_posts || []) {
        if (!b.published_at) continue;
        const ps = new Date(b.published_at);
        const ue = b.unpublish_at ? new Date(b.unpublish_at) : null;
        if (!(ps < to && (ue || new Date(ps.getTime() + T.MIN)) > from)) continue;
        if (!b.is_published && !ue) continue;
        out.push({
          src: "blog", kind: "blog", id: b.id, title: b.title, image: b.cover_image,
          start: b.published_at, end: ue && ue > ps ? b.unpublish_at : null,
          status: !b.is_published ? "draft" : ps > new Date() ? "scheduled" : "published",
          live: !!b.is_published && ps <= new Date() && (!ue || ue > new Date()),
        });
      }

      // Açılış ekranı etkinlikleri
      for (const e of db.content_calendar_events || []) {
        if (e.kind !== "splash") continue;
        for (const [os, oe] of occurrences(e.starts_at, e.ends_at, e.repeat, from, to)) {
          out.push({
            src: "splash", kind: "splash", id: e.id, title: e.title, image: e.payload?.image_url,
            start: os.toISOString(), end: oe?.toISOString(), repeat: e.repeat, enabled: e.enabled,
            live: e.enabled && os <= new Date() && oe > new Date(), event: e,
          });
        }
      }

      // Zamanlanmış bildirimler
      for (const n of db.scheduled_notifications || []) {
        if (!["pending", "paused", "failed"].includes(n.status)) continue;
        const plan = { payload: n.payload || {}, recurrence: n.recurrence || null, status: n.status, send_at: n.send_at };
        if (!n.recurrence) {
          const t = new Date(n.send_at);
          if (t >= from && t < to) {
            out.push({ src: "notification", kind: "notification", id: n.id, title: n.payload?.title, image: n.payload?.image, start: n.send_at, status: n.status, plan });
          }
        } else {
          let t = new Date(n.send_at);
          const until = n.recurrence.until ? new Date(`${n.recurrence.until}T23:59:59`) : null;
          for (let i = 0; i < 800 && t < to; i++) {
            if (until && t > until) break;
            if (n.recurrence.count && (n.run_count || 0) + i >= n.recurrence.count) break;
            if (t >= from) {
              out.push({ src: "notification", kind: "notification", id: n.id, title: n.payload?.title, image: n.payload?.image, start: t.toISOString(), status: n.status, repeat: n.recurrence, plan });
            }
            t = nextNotif(n.recurrence, t);
          }
        }
      }

      // Gönderilmiş bildirimler
      for (const a of db.admin_notifications || []) {
        const t = new Date(a.created_at);
        if (t >= from && t < to) {
          out.push({ src: "notification_sent", kind: "notification", id: a.id, title: a.title, image: a.image || null, start: a.created_at, status: "sent", message: a.message, schedule_id: a.schedule_id || null });
        }
      }
      return out;
    },
    content_calendar_event_save: ({ p_event }, ctx) => {
      const e = p_event || {};
      if (e.kind !== "splash") throw new ctx.MockError("Desteklenmeyen tür");
      if (!e.payload?.image_url) throw new ctx.MockError("Görsel zorunlu");
      if (!(new Date(e.ends_at) > new Date(e.starts_at))) throw new ctx.MockError("Bitiş, başlangıçtan sonra olmalı");
      const list = (ctx.db.content_calendar_events ||= []);
      const now = new Date().toISOString();
      const fields = {
        kind: "splash", title: String(e.title || "").slice(0, 120), payload: e.payload,
        starts_at: e.starts_at, ends_at: e.ends_at, repeat: e.repeat || null,
        enabled: e.enabled !== false, updated_by: ctx.user.id, updated_at: now,
      };
      let row = e.id ? list.find((x) => x.id === e.id) : null;
      if (e.id && !row) throw new ctx.MockError("Etkinlik bulunamadı");
      if (row) Object.assign(row, fields);
      else {
        row = { id: uuid(), created_by: ctx.user.id, created_at: now, ...fields };
        list.push(row);
      }
      return row;
    },
    content_calendar_event_delete: ({ p_id }, ctx) => {
      const before = (ctx.db.content_calendar_events || []).length;
      ctx.db.content_calendar_events = (ctx.db.content_calendar_events || []).filter((x) => x.id !== p_id);
      return ctx.db.content_calendar_events.length < before;
    },
    content_schedule_items: ({ p_section }, ctx) => {
      const liveRow = (ctx.db.home_content || []).find((h) => h.section === p_section);
      const parked = (ctx.db.content_schedule_parked || []).find((h) => h.section === p_section);
      const all = [
        ...(liveRow?.items || []).map((it, i) => [it, it?._order ?? 100000 + i]),
        ...(parked?.items || []).map((it, i) => [it, it?._order ?? 200000 + i]),
      ];
      return all.sort((a, b) => a[1] - b[1]).map(([it]) => it);
    },
    content_schedule_save: ({ p_section, p_items }, ctx) => {
      if (!SCHED_SECTIONS.includes(p_section)) throw new ctx.MockError(`Bu bölüm zamanlanamaz: ${p_section}`);
      if (!Array.isArray(p_items)) throw new ctx.MockError("Geçersiz içerik");
      const items = p_items.map((it, i) => ({ ...it, _order: i + 1 }));
      const db = ctx.db;
      const on = setting(db, "mod_content_calendar")?.enabled === true;
      const liveItems = on ? items.filter(live) : items;
      const parkedItems = on ? items.filter((it) => !live(it)) : [];
      const now = new Date().toISOString();
      db.home_content ||= [];
      const h = db.home_content.find((x) => x.section === p_section);
      if (h) Object.assign(h, { items: liveItems, updated_by: ctx.user.id, updated_at: now });
      else db.home_content.push({ id: uuid(), section: p_section, items: liveItems, updated_by: ctx.user.id, updated_at: now, created_at: now });
      db.content_schedule_parked ||= [];
      const pk = db.content_schedule_parked.find((x) => x.section === p_section);
      if (pk) Object.assign(pk, { items: parkedItems, updated_at: now });
      else db.content_schedule_parked.push({ id: uuid(), section: p_section, items: parkedItems, updated_at: now });
      return { live: liveItems.length, scheduled: parkedItems.length };
    },
  },

  functions: {
    "weather-sync": (body, ctx) => {
      const wx = setting(ctx.db, "mod_weather") || {};
      const jitter = () => +(Math.random() * 1.2 - 0.6).toFixed(1);
      const read = () => {
        const base = WEATHER.last.consensus.temp + jitter();
        const sources = [
          { source: "open_meteo", ok: true, temp: +(base - 0.2).toFixed(1), condition: "rain", precip_mm: +(1 + Math.random() * 1.5).toFixed(1), ms: 180 + Math.floor(Math.random() * 120) },
          { source: "met_no", ok: true, temp: +(base + 0.6).toFixed(1), condition: "rain", precip_mm: +(1.4 + Math.random() * 1.5).toFixed(1), ms: 260 + Math.floor(Math.random() * 180) },
          { source: "wttr", ok: true, temp: +(base - 0.5).toFixed(1), condition: Math.random() > 0.3 ? "rain" : "cloudy", precip_mm: +(Math.random() * 1.5).toFixed(1), ms: 480 + Math.floor(Math.random() * 300) },
        ].filter((s) => wx.sources?.[s.source] !== false);
        const temps = sources.map((s) => s.temp);
        const rainVotes = sources.filter((s) => s.condition === "rain").length;
        return {
          consensus: {
            temp: +(temps.reduce((a, b) => a + b, 0) / temps.length).toFixed(1),
            condition: rainVotes >= (wx.min_agreement || 2) ? "rain" : "cloudy",
            is_raining: rainVotes >= (wx.min_agreement || 2),
            is_snowing: false,
            rain_votes: rainVotes, snow_votes: 0, sources_ok: sources.length,
            min_agreement: wx.min_agreement || 2,
            confidence: rainVotes === sources.length ? "high" : rainVotes >= 2 ? "medium" : "low",
            temp_spread: +(Math.max(...temps) - Math.min(...temps)).toFixed(1),
          },
          sources,
        };
      };
      if (body?.test) return { success: true, ...read() };
      if (wx.enabled !== true) return { success: true, skipped: true };
      const rd = read();
      WEATHER.last = { ...WEATHER.last, fetched_at: new Date().toISOString(), location: wx.location, ...rd };
      return { success: true, consensus: rd.consensus, activated: [], autopilot: { created: false, reason: "Bugün için onay bekleyen bir AI kampanyası zaten var" } };
    },
    "smart-ai": (body, ctx) => {
      if (body.action === "weather_campaign") return { success: true, campaign: aiWeatherCampaign(body) };
      if (body.action === "automation_copy") {
        const lib = AI_COPY[body.trigger] || AI_COPY.winback;
        const names = { welcome: "Hoş geldin serisi", first_visit: "İlk ziyaret teşekkürü", near_reward_idle: "Kartın dolmak üzere", winback: "Geri kazanma — Seni özledik", unused_free: "Bedava hakkını unutma" };
        return {
          success: true,
          name: names[body.trigger] || "Otomasyon",
          steps: (body.steps || []).map((_, i) => {
            const [title, b, title_en, body_en] = lib[Math.min(i, lib.length - 1)];
            return { title, body: b, title_en, body_en };
          }),
        };
      }
      throw new ctx.MockError(`Bilinmeyen AI işlemi: ${body.action}`);
    },
  },
};
