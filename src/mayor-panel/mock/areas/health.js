// Uygulama Sağlığı (mobil uygulama hata / çökme / performans merkezi) — demo verisi.
//
// Gerçek panel supabase/app_health_*.sql RPC'lerinden okur; burada aynı şekiller
// deterministik olarak üretilir: aynı `p` (tarih + filtreler) → aynı sayılar.
// Her şey tek bir "sorun kataloğu" + günlük trafik modelinden türetilir, böylece
// genel bakış, hatalar listesi, sürüm / cihaz tabloları ve sorun detayı birbiriyle
// tutarlıdır. Durum değişiklikleri, uyarılar ve kurallar modül belleğinde tutulur.
import { rng, uuidFrom } from "../util";
import { CUSTOMERS } from "../customers";

// ---------------------------------------------------------------- zaman

const TR = 3 * 3600e3;
const DAY = 86400e3;
const trYmd = (ms) => new Date(ms + TR).toISOString().slice(0, 10);
const dayStart = (ymd) => Date.parse(`${ymd}T00:00:00Z`) - TR;
const addDays = (ymd, n) => trYmd(dayStart(ymd) + n * DAY + 3600e3);
const isoAt = (ms) => new Date(ms).toISOString();
const todayKey = () => trYmd(Date.now());
const agoOf = (ymd) => Math.round((dayStart(todayKey()) - dayStart(ymd)) / DAY);

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
const R = (...k) => rng(hash(k.join("|")));
const sum = (a, f = (x) => x) => a.reduce((t, x) => t + (Number(f(x)) || 0), 0);
const round1 = (v) => Math.round(v * 10) / 10;
const round2 = (v) => Math.round(v * 100) / 100;
const pctl = (base, r, spread = 0.12) => Math.round(base * (1 - spread + r() * spread * 2));

/** p → { from, to, days[] } (TR günleri, iki uç dahil). `to` yoksa şimdi. */
function rangeOf(p = {}) {
  const now = Date.now();
  let to = p.to ? Math.min(Date.parse(p.to), now) : now;
  if (!Number.isFinite(to)) to = now;
  let from = p.from ? Date.parse(p.from) : to - 7 * DAY;
  if (!Number.isFinite(from)) from = to - 7 * DAY;
  const days = [];
  for (let d = trYmd(from); dayStart(d) < to && days.length < 120; d = addDays(d, 1)) days.push(d);
  if (!days.length) days.push(trYmd(to - 1));
  return { from, to, days };
}

// Bugünün ne kadarı yaşandı (trafik 07:00–23:00 arası yoğun)
function dayFrac(ymd) {
  if (ymd !== todayKey()) return 1;
  const h = (Date.now() - dayStart(ymd)) / 3600e3;
  return Math.min(1, Math.max(0.04, (h - 6.5) / 16));
}
// Gün içinde rastgele ama geçmişte kalan an
function timeIn(ymd, r) {
  const s = dayStart(ymd);
  const end = ymd === todayKey() ? Date.now() - 2 * 60e3 : s + DAY;
  const lo = s + 7.5 * 3600e3;
  const a = Math.min(lo, end - 60e3);
  return Math.floor(a + r() * Math.max(60e3, end - a));
}

// ---------------------------------------------------------------- trafik modeli

const DAU = 418; // ortalama günlük aktif cihaz
function dau(ymd) {
  const wd = new Date(dayStart(ymd) + TR + 12 * 3600e3).getUTCDay();
  const wk = [1.12, 0.93, 0.92, 0.95, 0.97, 1.06, 1.19][wd];
  const r = R("dau", ymd);
  return DAU * wk * (0.92 + r() * 0.16) * dayFrac(ymd);
}
const PLAT = { android: 0.57, ios: 0.43 };
const VERSIONS = ["2.4.1", "2.4.0", "2.3.8"];
function verShare(ver, ago) {
  if (ago > 40) return ver === "2.3.8" ? 1 : 0;
  const s241 = ago > 11 ? 0 : Math.min(0.74, 0.16 + 0.055 * (11 - ago));
  const rest = 1 - s241;
  return ver === "2.4.1" ? s241 : ver === "2.4.0" ? rest * 0.74 : rest * 0.26;
}
const BUILDS = {
  ios: { "2.4.1": "112", "2.4.0": "108", "2.3.8": "101" },
  android: { "2.4.1": "241", "2.4.0": "240", "2.3.8": "238" },
};
const UPDATES = [
  { id: "b7e3c1a9-52f4-4d0e-9a61-3f1d8c27e0b4", version: "2.4.1", ago: 3, msg: "QR kart önbellek düzeltmesi" },
  { id: "4f90d2e6-1c8b-47a3-b5d2-6e0a9f3c71d8", version: "2.4.1", ago: 9, msg: "Kampanya kartları + blog görselleri" },
  { id: "e21a6c04-9d7f-4b38-8c15-a4f2b06d93e7", version: "2.4.0", ago: 26, msg: "Oyun skor kuyruğu" },
];
function updShares(ver, ago) {
  if (ver === "2.4.1") {
    const u1 = ago <= 3 ? Math.min(0.78, 0.3 + 0.16 * (3 - ago)) : 0;
    const u2 = ago <= 9 ? 0.86 - u1 : 0;
    return { [UPDATES[0].id]: u1, [UPDATES[1].id]: u2, "": 1 - u1 - u2 };
  }
  if (ver === "2.4.0") return ago <= 26 ? { [UPDATES[2].id]: 0.84, "": 0.16 } : { "": 1 };
  return { "": 1 };
}

const MODELS = [
  // Android
  { model: "Galaxy A55 5G", brand: "Samsung", id: "SM-A556B", platform: "android", w: 0.14, mem: 8192 },
  { model: "Redmi Note 13 Pro", brand: "Xiaomi", id: "23117RA68G", platform: "android", w: 0.12, mem: 8192 },
  { model: "Galaxy A35 5G", brand: "Samsung", id: "SM-A356E", platform: "android", w: 0.11, mem: 6144 },
  { model: "Galaxy S24", brand: "Samsung", id: "SM-S921B", platform: "android", w: 0.08, mem: 8192 },
  { model: "Redmi Note 14", brand: "Xiaomi", id: "24117RN76G", platform: "android", w: 0.08, mem: 6144 },
  { model: "Galaxy A16", brand: "Samsung", id: "SM-A165F", platform: "android", w: 0.07, mem: 4096 },
  { model: "Redmi 13C", brand: "Xiaomi", id: "23100RN82L", platform: "android", w: 0.07, mem: 4096 },
  { model: "Galaxy S23 FE", brand: "Samsung", id: "SM-S711B", platform: "android", w: 0.06, mem: 8192 },
  { model: "Reno12 F 5G", brand: "OPPO", id: "CPH2637", platform: "android", w: 0.05, mem: 8192 },
  { model: "realme C67", brand: "realme", id: "RMX3890", platform: "android", w: 0.05, mem: 6144 },
  { model: "Xiaomi 14T", brand: "Xiaomi", id: "2406APNFAG", platform: "android", w: 0.05, mem: 12288 },
  { model: "Pixel 8a", brand: "Google", id: "akita", platform: "android", w: 0.04, mem: 8192 },
  { model: "POCO X6 Pro 5G", brand: "Xiaomi", id: "23122PCD1G", platform: "android", w: 0.04, mem: 12288 },
  { model: "HONOR X8b", brand: "HONOR", id: "LLY-LX1", platform: "android", w: 0.04, mem: 8192 },
  // iOS
  { model: "iPhone 16 Pro", brand: "Apple", id: "iPhone17,1", platform: "ios", w: 0.13, mem: 8192 },
  { model: "iPhone 15", brand: "Apple", id: "iPhone15,4", platform: "ios", w: 0.15, mem: 6144 },
  { model: "iPhone 13", brand: "Apple", id: "iPhone14,5", platform: "ios", w: 0.14, mem: 4096 },
  { model: "iPhone 14", brand: "Apple", id: "iPhone14,7", platform: "ios", w: 0.12, mem: 6144 },
  { model: "iPhone 16", brand: "Apple", id: "iPhone17,3", platform: "ios", w: 0.11, mem: 8192 },
  { model: "iPhone 17 Pro", brand: "Apple", id: "iPhone18,1", platform: "ios", w: 0.07, mem: 12288 },
  { model: "iPhone 12", brand: "Apple", id: "iPhone13,2", platform: "ios", w: 0.1, mem: 4096 },
  { model: "iPhone 11", brand: "Apple", id: "iPhone12,1", platform: "ios", w: 0.08, mem: 4096 },
  { model: "iPhone SE (3. nesil)", brand: "Apple", id: "iPhone14,6", platform: "ios", w: 0.05, mem: 4096 },
  { model: "iPhone 15 Pro Max", brand: "Apple", id: "iPhone16,2", platform: "ios", w: 0.05, mem: 8192 },
];
const OS = [
  { platform: "android", os: "15", w: 0.38 },
  { platform: "android", os: "14", w: 0.3 },
  { platform: "android", os: "16", w: 0.18 },
  { platform: "android", os: "13", w: 0.14 },
  { platform: "ios", os: "26.1", w: 0.44 },
  { platform: "ios", os: "26.0.1", w: 0.18 },
  { platform: "ios", os: "18.7.2", w: 0.22 },
  { platform: "ios", os: "18.6.2", w: 0.1 },
  { platform: "ios", os: "17.7", w: 0.06 },
];

const GAMES = [
  { key: "catch", label: "Pizza Yakala" },
  { key: "balance", label: "Kutu Dengesi" },
  { key: "blast", label: "Malzeme Patlaması" },
  { key: "ninja", label: "Pizza Ninja" },
  { key: "memory", label: "Menü Hafıza" },
];
const gameLabel = (k) => GAMES.find((g) => g.key === k)?.label || k;

// ---------------------------------------------------------------- sorun kataloğu
// rate: o sürümdeki tüm cihazlar için günlük ortalama olay; vw: sürüm ağırlığı.
// ipe: olay başına tekil cihaz oranı. frames: [fn, kaynak dosya, satır, sütun].

const ISSUES = [
  {
    id: 2187, kind: "js_fatal", category: "js", severity: "critical", fatal: true, module: "loyalty", screen: "QR Kart",
    title: "TypeError: Cannot read property 'stamps' of undefined",
    message: "TypeError: Cannot read property 'stamps' of undefined\n  (QR Kart açılırken profil önbelleği boştu)",
    platforms: ["android", "ios"], vw: { "2.4.1": 1 }, rate: 0.62, ipe: 0.82, first: 10, status: "investigating",
    status_note: "OTA sonrası ilk açılışta profil önbelleği boş geliyor — Can inceliyor.",
    frames: [
      ["StampProgress", "src/screens/qr/components/StampProgress.tsx", 38, 27],
      ["renderWithHooks", "node_modules/react/cjs/react.production.js", 4120, 16],
      ["QRCardScreen", "src/screens/qr/QRCardScreen.tsx", 112, 9],
      ["useLoyaltySnapshot", "src/features/loyalty/useLoyaltySnapshot.ts", 54, 21],
    ],
    crumbs: [[48, "nav", "Ana Sayfa"], [31, "app", "OTA güncellemesi uygulandı (yeniden başlatma)"], [12, "net", "GET rest/profiles 200", { ms: 412 }], [6, "tap", "Alt menü: QR Kart"], [2, "nav", "QR Kart"], [0.4, "op", "loyalty.snapshot cache=miss"]],
    neden: "Profil anlık görüntüsü (loyalty snapshot) yüklenmeden StampProgress bileşeni çizildi; `profile` undefined.",
    eylem: "StampProgress içinde `profile?.stamps ?? 0` ile koru ve QR Kart ekranında snapshot gelene kadar iskelet göster.",
    models: null,
  },
  {
    id: 2179, kind: "native_crash", category: "native", severity: "critical", fatal: true, module: "games", screen: "Oyunlar", game: "blast",
    title: "SIGSEGV: libreactnativejni.so — Skia yüzeyi serbest bırakıldıktan sonra çizim",
    message: "Fatal signal 11 (SIGSEGV), code 1 (SEGV_MAPERR), fault addr 0x0000000000000018 in tid 9821 (mqt_js)",
    platforms: ["android"], vw: { "2.4.1": 1, "2.4.0": 1, "2.3.8": 0.6 }, rate: 0.2, ipe: 0.78, first: 34, status: "new",
    native: { type: "native_crash", reason: "REASON_CRASH_NATIVE", signal: "SIGSEGV", stack: [
      "#00 pc 00000000004a1f2c  /data/app/~~Qk2/com.mayorcafeinpizza.app-1/lib/arm64/libreactnativejni.so (facebook::react::JSIExecutor::callFunction+188)",
      "#01 pc 00000000002d81b0  /data/app/~~Qk2/com.mayorcafeinpizza.app-1/lib/arm64/librnskia.so (RNSkia::RNSkView::requestRedraw()+64)",
      "#02 pc 00000000002d6a14  /data/app/~~Qk2/com.mayorcafeinpizza.app-1/lib/arm64/librnskia.so (RNSkia::RNSkPlatformContext::runOnMainThread+120)",
      "#03 pc 0000000000017e48  /system/lib64/libutils.so (android::Looper::pollInner(int)+312)",
      "#04 pc 00000000001a0f0c  /apex/com.android.art/lib64/libart.so (art_quick_invoke_stub+556)",
    ].join("\n") },
    crumbs: [[95, "nav", "Oyunlar"], [90, "tap", "Malzeme Patlaması: Başla"], [88, "event", "game.load ok", { ms: 640 }], [6, "app", "AppState: background"], [1.2, "app", "AppState: active"], [0.2, "event", "skia.redraw"]],
    neden: "Uygulama arka plandan dönerken Skia çizim yüzeyi yeniden oluşturulmadan redraw tetiklendi (native çökme).",
    eylem: "Oyun ekranında AppState 'background' olunca Canvas'ı unmount et; @shopify/react-native-skia'yı 1.12.x'e yükselt.",
    models: { "Galaxy A16": 3, "Redmi 13C": 3, "Redmi Note 13 Pro": 1.5, "realme C67": 2, "Galaxy A35 5G": 1 },
  },
  {
    id: 2166, kind: "objc_exception", category: "native", severity: "critical", fatal: true, module: "push", screen: "Bildirimler",
    title: "NSInvalidArgumentException: -[__NSCFNumber length]: unrecognized selector",
    message: "*** Terminating app due to uncaught exception 'NSInvalidArgumentException', reason: '-[__NSCFNumber length]: unrecognized selector sent to instance 0x8000000000000000'",
    platforms: ["ios"], vw: { "2.4.0": 1, "2.3.8": 1.4 }, rate: 0.12, ipe: 0.9, first: 58, status: "resolved", resolved_in_version: "2.4.1",
    status_note: "Bildirim payload'ındaki sayısal `badge` string'e çevrildi (2.4.1).",
    native: { type: "crash", exceptionType: "EXC_CRASH", signal: "SIGABRT", terminationReason: "Namespace SIGNAL, Code 6 Abort trap: 6", stack: [
      "0   CoreFoundation        0x1a3c2e5ac __exceptionPreprocess + 164",
      "1   libobjc.A.dylib       0x19d0a9244 objc_exception_throw + 60",
      "2   CoreFoundation        0x1a3d1ab4c -[NSObject(NSObject) __retain_OA] + 0",
      "3   ExpoNotifications     0x104b8e1d0 -[EXNotificationSerializer serializedNotificationContent:] + 412",
      "4   ExpoNotifications     0x104b8c9f4 -[EXNotificationCenterDelegate userNotificationCenter:willPresentNotification:] + 220",
      "5   UserNotifications     0x1b70a2e10 __80-[UNUserNotificationCenter _willPresentNotification:withCompletionHandler:]_block_invoke + 152",
    ].join("\n") },
    crumbs: [[40, "nav", "Kampanyalar"], [3, "event", "push.received", { campaign: "kis-menusu" }], [0.1, "app", "willPresentNotification"]],
    neden: "Kampanya bildiriminde `badge` alanı sayı olarak geldi; eski expo-notifications serileştiricisi string bekliyordu.",
    eylem: "2.4.1'de düzeltildi. Eski sürümlerde güncelleme zorunluluğu (min_version) açılabilir.",
  },
  {
    id: 2201, kind: "anr", category: "anr", severity: "critical", fatal: false, module: "friends", screen: "Mayor Dostları",
    title: "ANR: Input dispatching timed out — Mayor Dostları listesi",
    message: "Input dispatching timed out (Waiting to send non-key event because the touched window has not finished processing certain input events that were delivered to it over 5000.0ms ago.)",
    platforms: ["android"], vw: { "2.4.1": 1, "2.4.0": 0.8 }, rate: 0.36, ipe: 0.7, first: 22, status: "new",
    native: { type: "anr", reason: "REASON_ANR", stack: [
      "\"main\" prio=5 tid=1 Runnable",
      "  at com.facebook.react.uimanager.UIViewOperationQueue$DispatchUIFrameCallback.doFrameGuarded(UIViewOperationQueue.java:1036)",
      "  at com.facebook.react.fabric.FabricUIManager$DispatchUIFrameCallback.doFrameGuarded(FabricUIManager.java:1412)",
      "  at com.facebook.react.views.image.ReactImageView.maybeUpdateView(ReactImageView.java:388)",
      "  at android.view.Choreographer.doCallbacks(Choreographer.java:1012)",
      "  at android.os.Looper.loop(Looper.java:288)",
    ].join("\n") },
    hang: 5400,
    crumbs: [[20, "nav", "Mayor Dostları"], [15, "net", "RPC get_friends_feed 200", { ms: 980, rows: 214 }], [7, "tap", "Liste kaydırma"], [5.4, "event", "ui.frame>700ms"]],
    neden: "Ana iş parçacığı 5 sn'den uzun meşgul kaldı: 200+ arkadaş satırı tek seferde avatar görselleriyle çiziliyor.",
    eylem: "Listeyi FlashList'e taşı, avatarları expo-image ile önbellekle ve feed'i sayfala (limit 30).",
    models: { "Galaxy A16": 3, "Redmi 13C": 3, "realme C67": 2, "Galaxy A35 5G": 1.2, "Redmi Note 14": 1.5 },
  },
  {
    id: 2158, kind: "oom", category: "oom", severity: "critical", fatal: true, module: "games", screen: "Oyunlar", game: "blast",
    title: "Bellek yetersizliği: Malzeme Patlaması sırasında ön planda sonlandırıldı",
    message: "Uygulama ön plandayken iOS tarafından bellek baskısı nedeniyle sonlandırıldı (MetricKit: foregroundExitData.cumulativeMemoryResourceLimitExitCount)",
    platforms: ["ios"], vw: { "2.4.1": 1, "2.4.0": 1, "2.3.8": 1 }, rate: 0.15, ipe: 0.85, first: 41, status: "investigating",
    native: { type: "memory_limit", reason: "memoryResourceLimit", terminationReason: "Jetsam: per-process-limit", memoryKb: 1468210 },
    crumbs: [[180, "nav", "Oyunlar"], [176, "tap", "Malzeme Patlaması: Başla"], [120, "event", "memory.warning", { used_mb: 1180 }], [42, "event", "game.level 7"], [3, "event", "memory.warning", { used_mb: 1410 }]],
    neden: "Oyun seviyeleri arasında parçacık dokuları serbest bırakılmıyor; 4 GB RAM'li cihazlarda Jetsam sınırı aşılıyor.",
    eylem: "Seviye geçişinde SkImage/SkSurface referanslarını dispose et; parçacık sayısını düşük bellekli cihazlarda yarıya indir.",
    models: { "iPhone 11": 3, "iPhone 12": 2.4, "iPhone SE (3. nesil)": 3, "iPhone 13": 1.4 },
  },
  {
    id: 2214, kind: "js_error", category: "auth", severity: "error", fatal: false, module: "auth", screen: "Profil",
    title: "AuthApiError: Invalid Refresh Token: Already Used",
    message: "AuthApiError: Invalid Refresh Token: Already Used\n    at handleError (@supabase/auth-js)",
    platforms: ["android", "ios"], vw: { "2.4.1": 1, "2.4.0": 1, "2.3.8": 1 }, rate: 2.6, ipe: 0.55, first: 61, status: "investigating",
    status_note: "İki sekme/oturum aynı anda token yeniliyor; kilit mekanizması deneniyor.",
    endpoint: "auth/token?grant_type=refresh_token", http_status: 400,
    frames: [
      ["handleError", "node_modules/@supabase/auth-js/src/lib/fetch.ts", 72, 11],
      ["_refreshAccessToken", "node_modules/@supabase/auth-js/src/GoTrueClient.ts", 2245, 19],
      ["refreshSessionIfNeeded", "src/lib/supabase.ts", 88, 7],
      ["ProfileScreen.onFocus", "src/screens/profile/ProfileScreen.tsx", 64, 5],
    ],
    crumbs: [[600, "app", "AppState: background"], [4, "app", "AppState: active"], [3.5, "net", "POST auth/token 400", { ms: 210 }], [3, "nav", "Profil"]],
    neden: "Uygulama arka plandan dönünce otomatik yenileme ile ekran odak yenilemesi aynı refresh token'ı iki kez kullandı.",
    eylem: "Manuel `refreshSession` çağrısını kaldır; auth-js'in autoRefreshToken + AppState start/stop kalıbını kullan.",
  },
  {
    id: 2142, kind: "http_error", category: "edge", severity: "error", fatal: false, module: "loyalty", screen: "QR Kart",
    title: "FunctionsHttpError: redeem-qr 502 Bad Gateway",
    message: "FunctionsHttpError: Edge Function returned a non-2xx status code (502)",
    platforms: ["android", "ios"], vw: { "2.4.1": 1, "2.4.0": 1, "2.3.8": 1 }, rate: 0.55, ipe: 0.8, first: 47, status: "regressed",
    resolved_in_version: "2.4.0", regressed: 4, endpoint: "fn/redeem-qr", http_status: 502, op: "qr_redeem_free",
    frames: [
      ["FunctionsClient.invoke", "node_modules/@supabase/functions-js/src/FunctionsClient.ts", 119, 15],
      ["redeemFreeCoffee", "src/features/loyalty/api.ts", 141, 23],
      ["useRedeemFlow.confirm", "src/screens/qr/useRedeemFlow.ts", 77, 9],
    ],
    crumbs: [[25, "nav", "QR Kart"], [14, "tap", "Ücretsiz pizzamı kullan"], [9, "op", "qr_redeem_free start"], [0.5, "net", "POST fn/redeem-qr 502", { ms: 8120 }]],
    neden: "Edge function soğuk başlangıçta 8 sn'yi aştı; ağ geçidi 502 döndü. İşlem sunucuda tamamlanmış olabilir (belirsiz).",
    eylem: "redeem-qr içinde veritabanı bağlantısını havuzdan al; istemcide idempotency anahtarıyla bir kez yeniden dene.",
  },
  {
    id: 2133, kind: "render_error", category: "render", severity: "error", fatal: false, module: "blog", screen: "Blog",
    title: "Invariant Violation: Text strings must be rendered within a <Text> component",
    message: "Error: Text strings must be rendered within a <Text> component.",
    platforms: ["android", "ios"], vw: { "2.4.1": 1, "2.4.0": 0.6 }, rate: 0.62, ipe: 0.75, first: 19, status: "new",
    frames: [
      ["BlogBody", "src/screens/blog/components/BlogBody.tsx", 51, 13],
      ["renderBlock", "src/screens/blog/components/renderBlock.tsx", 22, 18],
      ["BlogPostScreen", "src/screens/blog/BlogPostScreen.tsx", 96, 7],
    ],
    componentStack: "\n    in RCTView (created by View)\n    in View (created by BlogBody)\n    in BlogBody (created by BlogPostScreen)\n    in RCTScrollView\n    in ScrollView (created by BlogPostScreen)\n    in BlogPostScreen (created by SceneView)\n    in ErrorBoundary (created by Screen)",
    crumbs: [[30, "nav", "Blog"], [12, "tap", "Yazı: Kış menüsünün yıldızları"], [10, "net", "GET rest/blog_posts 200", { ms: 260 }], [9.5, "nav", "Blog / yazı"]],
    neden: "Blog içeriğindeki boş paragraf (`&nbsp;`) metin olarak doğrudan <View> içine düştü.",
    eylem: "renderBlock'ta düz metin düğümlerini <Text> ile sar; içerik dönüştürücüde boş paragrafları ayıkla.",
  },
  {
    id: 2220, kind: "unhandled_promise", category: "timeout", severity: "error", fatal: false, module: "campaigns", screen: "Kampanyalar",
    title: "AbortError: get_active_campaigns 15 sn içinde yanıt vermedi",
    message: "AbortError: Aborted (timeout 15000 ms) — rpc/get_active_campaigns",
    platforms: ["android", "ios"], vw: { "2.4.1": 1, "2.4.0": 0.9, "2.3.8": 0.9 }, rate: 1.1, ipe: 0.6, first: 15, status: "new",
    endpoint: "rpc/get_active_campaigns", duration: 15000,
    frames: [
      ["fetchWithTimeout", "src/lib/fetchWithTimeout.ts", 18, 11],
      ["PostgrestBuilder.then", "node_modules/@supabase/postgrest-js/src/PostgrestBuilder.ts", 108, 19],
      ["loadCampaigns", "src/features/campaigns/useCampaigns.ts", 33, 15],
    ],
    crumbs: [[22, "nav", "Kampanyalar"], [20, "net", "RPC get_active_campaigns başladı"], [5, "app", "Ağ: cellular (zayıf)"], [0.2, "net", "RPC get_active_campaigns abort", { ms: 15000 }]],
    neden: "Zayıf mobil bağlantıda kampanya RPC'si (görseller dahil 240 KB) 15 sn sınırını aştı; promise yakalanmadı.",
    eylem: "useCampaigns içinde hatayı yakala ve önbellekteki listeyi göster; RPC'den görsel URL'leri dışında ağır alanları çıkar.",
  },
  {
    id: 2096, kind: "js_error", category: "realtime", severity: "warning", fatal: false, module: "friends", screen: "Mayor Dostları",
    title: "Realtime CHANNEL_ERROR: friends:presence — yeniden bağlanılıyor",
    message: "RealtimeChannel CHANNEL_ERROR (friends:presence) — retrying in 2000ms",
    platforms: ["android", "ios"], vw: { "2.4.1": 1, "2.4.0": 1, "2.3.8": 1 }, rate: 4.2, ipe: 0.4, first: 80, status: "ignored",
    status_note: "Ağ değişiminde beklenen yeniden bağlanma; otomatik toparlanıyor.",
    frames: [["RealtimeChannel._onError", "node_modules/@supabase/realtime-js/src/RealtimeChannel.ts", 612, 9], ["useFriendsPresence", "src/features/friends/useFriendsPresence.ts", 41, 5]],
    crumbs: [[8, "nav", "Mayor Dostları"], [2, "app", "Ağ: wifi → cellular"]],
    neden: "Ağ türü değişince websocket koptu; kanal otomatik yeniden bağlandı.",
    eylem: "Eylem gerekmez; yalnız 3 denemeden sonra hâlâ hata varsa kullanıcıya bilgi ver.",
  },
  {
    id: 2208, kind: "js_hang", category: "freeze", severity: "error", fatal: false, module: "friends", screen: "Mayor Dostları",
    title: "JS thread donması: Mayor Dostları sıralaması hesaplanırken",
    message: "JS thread 3.4 sn yanıt vermedi (onViewableItemsChanged → computeLeaderboard)",
    platforms: ["android", "ios"], vw: { "2.4.1": 1, "2.4.0": 1 }, rate: 0.7, ipe: 0.65, first: 18, status: "investigating", hang: 3400,
    frames: [["computeLeaderboard", "src/features/friends/leaderboard.ts", 27, 3], ["onViewableItemsChanged", "src/screens/friends/FriendsScreen.tsx", 140, 11]],
    crumbs: [[16, "nav", "Mayor Dostları"], [10, "tap", "Sekme: Sıralama"], [3.4, "event", "js.stall start"]],
    neden: "Sıralama her görünür öğe değişiminde tüm arkadaş listesi için yeniden hesaplanıyor (O(n²) sıralama).",
    eylem: "Sıralamayı sunucuda (RPC) hesapla ya da useMemo ile yalnız veri değişince yeniden hesapla.",
  },
  {
    id: 2224, kind: "ui_freeze", category: "freeze", severity: "error", fatal: false, module: "games", screen: "Oyunlar", game: "catch",
    title: "Oyun kare donması: Pizza Yakala (≥ 1,2 sn)",
    message: "UI thread karesi 1640 ms sürdü (Reanimated frame callback) — Pizza Yakala",
    platforms: ["android", "ios"], vw: { "2.4.1": 1, "2.4.0": 1, "2.3.8": 0.8 }, rate: 0.55, ipe: 0.6, first: 30, status: "new", hang: 1640,
    crumbs: [[64, "nav", "Oyunlar"], [60, "tap", "Pizza Yakala: Başla"], [12, "event", "game.combo x8"], [1.6, "event", "frame>1200ms"]],
    neden: "Kombo animasyonunda tüm düşen pizza dilimleri için aynı karede yeni Skia Path oluşturuluyor.",
    eylem: "Path nesnelerini önceden oluştur (useMemo) ve kombo efektini 2 kareye böl.",
    models: { "Galaxy A16": 3, "Redmi 13C": 3, "iPhone 11": 2, "realme C67": 2 },
  },
  {
    id: 2117, kind: "js_error", category: "audio", severity: "error", fatal: false, module: "games", screen: "Oyunlar", game: "ninja",
    title: "expo-audio: pop.m4a yüklenemedi (AVPlayerItem failed)",
    message: "Error: AudioPlayer load failed: The operation couldn’t be completed. (AVFoundationErrorDomain error -11800.)",
    platforms: ["ios", "android"], vw: { "2.4.1": 1, "2.4.0": 1, "2.3.8": 1 }, rate: 0.9, ipe: 0.5, first: 44, status: "new",
    frames: [["AudioPlayer.load", "node_modules/expo-audio/src/AudioModule.ts", 61, 9], ["useGameSounds", "src/games/shared/useGameSounds.ts", 23, 13]],
    crumbs: [[30, "nav", "Oyunlar"], [26, "tap", "Pizza Ninja: Başla"], [25, "event", "sound.preload 6 dosya"]],
    neden: "Sessiz modda / Bluetooth kulaklık bağlanırken ses oturumu (AVAudioSession) kesintiye uğradı.",
    eylem: "Ses yüklemesini oturum kesintisinde yeniden dene; ses hatası oyunu durdurmasın.",
  },
  {
    id: 2190, kind: "java_exception", category: "native", severity: "critical", fatal: true, module: "campaigns", screen: "Kampanyalar",
    title: "IllegalStateException: Fragment ScreenStackFragment not attached to a context",
    message: "java.lang.IllegalStateException: Fragment ScreenStackFragment{a81c2f3} not attached to a context.",
    platforms: ["android"], vw: { "2.4.1": 1, "2.4.0": 1.2, "2.3.8": 1 }, rate: 0.15, ipe: 0.9, first: 52, status: "investigating",
    native: { type: "java_exception", reason: "REASON_CRASH", exceptionType: "java.lang.IllegalStateException", stack: [
      "java.lang.IllegalStateException: Fragment ScreenStackFragment{a81c2f3} not attached to a context.",
      "\tat androidx.fragment.app.Fragment.requireContext(Fragment.java:972)",
      "\tat com.swmansion.rnscreens.ScreenStackFragment.onCreateAnimation(ScreenStackFragment.kt:214)",
      "\tat androidx.fragment.app.FragmentAnim.loadAnimation(FragmentAnim.java:83)",
      "\tat com.swmansion.rnscreens.ScreenStack.onUpdate(ScreenStack.kt:301)",
      "\tat android.os.Handler.handleCallback(Handler.java:958)",
    ].join("\n") },
    crumbs: [[14, "nav", "Kampanyalar"], [3, "tap", "Kampanya kartı"], [1, "tap", "Geri (çift dokunma)"], [0.3, "nav", "Kampanyalar ← detay"]],
    neden: "Geri tuşuna art arda basıldığında ekran yığını animasyonu, ayrılmış fragment üzerinde başladı.",
    eylem: "react-native-screens 4.4+ sürümüne yükselt; detay ekranında çift geri dokunuşunu debounce et.",
  },
  {
    id: 2171, kind: "js_error", category: "qr", severity: "error", fatal: false, module: "qr", screen: "QR Kart",
    title: "QR kodu oluşturulamadı: generate_qr_token boş döndü",
    message: "Error: QR token boş (generate_qr_token → null)",
    platforms: ["android", "ios"], vw: { "2.4.1": 1, "2.4.0": 1, "2.3.8": 1 }, rate: 0.3, ipe: 0.85, first: 27, status: "new",
    endpoint: "rpc/generate_qr_token", http_status: 200,
    frames: [["ensureToken", "src/features/qr/token.ts", 46, 13], ["QRCardScreen.useEffect", "src/screens/qr/QRCardScreen.tsx", 71, 7]],
    crumbs: [[9, "nav", "QR Kart"], [8, "net", "RPC generate_qr_token 200", { ms: 190, body: "null" }]],
    neden: "Hesabı yeni silinip yeniden açılan kullanıcılarda müşteri satırı henüz oluşmadan token istendi.",
    eylem: "generate_qr_token içinde müşteri satırı yoksa oluştur; istemcide 1 sn sonra bir kez yeniden dene.",
  },
  {
    id: 2162, kind: "js_error", category: "push", severity: "warning", fatal: false, module: "push", screen: "Bildirimler",
    title: "Push aboneliği kaydedilemedi: OneSignal subscription id null",
    message: "Warning: OneSignal.User.pushSubscription.id null — izin verilmiş ama abonelik henüz oluşmadı",
    platforms: ["android", "ios"], vw: { "2.4.1": 1, "2.4.0": 1, "2.3.8": 1 }, rate: 1.8, ipe: 0.7, first: 70, status: "ignored",
    frames: [["registerPushToken", "src/features/push/register.ts", 29, 9]],
    crumbs: [[5, "app", "Bildirim izni: granted"]],
    neden: "İzin verildikten hemen sonra abonelik kimliği henüz atanmamış.",
    eylem: "pushSubscription 'change' olayını dinleyip kimlik geldiğinde kaydet.",
  },
  {
    id: 2149, kind: "hang", category: "freeze", severity: "error", fatal: false, module: "profile", screen: "Profil",
    title: "iOS donması: profil fotoğrafı sıkıştırılırken ana thread 2,8 sn kilitlendi",
    message: "Main thread hang 2.8 s (MetricKit hangDiagnostics) — ImageManipulator",
    platforms: ["ios"], vw: { "2.4.1": 1, "2.4.0": 1, "2.3.8": 1 }, rate: 0.26, ipe: 0.9, first: 36, status: "new", hang: 2800,
    native: { type: "hang", reason: "hangDiagnostics", stack: [
      "Thread 0 (main):",
      "0  ImageIO        CGImageSourceCreateThumbnailAtIndex + 412",
      "1  ExpoImageManipulator  ImageManipulatorModule.manipulate(_:actions:) + 288",
      "2  ExpoModulesCore       SyncFunctionDefinition.call(by:withArguments:) + 96",
      "3  UIKitCore      -[UIApplication sendAction:to:from:forEvent:] + 100",
    ].join("\n") },
    crumbs: [[40, "nav", "Profil"], [20, "tap", "Profil fotoğrafını değiştir"], [6, "app", "Galeri: 48 MP görsel seçildi"], [2.8, "event", "image.resize start"]],
    neden: "48 MP fotoğraf ana thread'de tam çözünürlükte açılıp küçültülüyor.",
    eylem: "expo-image-picker'da `quality: 0.7` ve maksimum boyut ver; manipülasyonu async API ile yap.",
  },
  {
    id: 2120, kind: "js_error", category: "storage", severity: "error", fatal: false, module: "profile", screen: "Profil",
    title: "StorageApiError: Payload too large (413) — avatars",
    message: "StorageApiError: The object exceeded the maximum allowed size",
    platforms: ["android", "ios"], vw: { "2.4.1": 1, "2.4.0": 1, "2.3.8": 1 }, rate: 0.2, ipe: 0.95, first: 49, status: "ignored",
    status_note: "Kullanıcıya boyut uyarısı gösteriliyor; 2.4.2'de istemci tarafı sıkıştırma gelecek.",
    endpoint: "storage/avatars", http_status: 413,
    frames: [["uploadAvatar", "src/features/profile/avatar.ts", 58, 17], ["ProfilePhotoSheet.onPick", "src/screens/profile/ProfilePhotoSheet.tsx", 44, 9]],
    crumbs: [[15, "nav", "Profil"], [9, "tap", "Fotoğraf yükle"], [1, "net", "POST storage/avatars 413", { kb: 7340 }]],
    neden: "Sıkıştırılmamış fotoğraf 5 MB bucket sınırını aştı.",
    eylem: "Yüklemeden önce 1080 px'e küçült ve JPEG %80'e sıkıştır.",
  },
  {
    id: 2105, kind: "init_failure", category: "ota", severity: "error", fatal: false, module: "app", screen: "Açılış",
    title: "expo-updates: güncelleme indirilemedi (ERR_UPDATES_FETCH)",
    message: "Error: Failed to download remote update — ERR_UPDATES_FETCH (embedded bundle ile devam edildi)",
    platforms: ["android", "ios"], vw: { "2.4.1": 1, "2.4.0": 1 }, rate: 0.48, ipe: 0.85, first: 25, status: "ignored",
    status_note: "Ağ kaynaklı; bir sonraki açılışta indiriliyor.",
    frames: [["checkForUpdate", "src/lib/updates.ts", 31, 11], ["AppBootstrap", "src/app/_layout.tsx", 58, 5]],
    crumbs: [[2, "app", "Soğuk başlangıç"], [1.5, "net", "GET u.expo.dev manifest 200"], [0.1, "net", "GET asset bundle zaman aşımı", { ms: 10000 }]],
    neden: "Mobil ağda OTA paketi 10 sn içinde inmedi; uygulama gömülü paketle açıldı.",
    eylem: "fallbackToCacheTimeout 0 kalsın; indirmeyi arka planda tamamla.",
  },
  {
    id: 2233, kind: "js_fatal", category: "game", severity: "critical", fatal: true, module: "games", screen: "Oyunlar", game: "balance",
    title: "RangeError: Maximum call stack size exceeded — Kutu Dengesi",
    message: "RangeError: Maximum call stack size exceeded",
    platforms: ["android", "ios"], vw: { "2.4.1": 1 }, rate: 0.26, ipe: 1, first: 3, status: "new",
    frames: [
      ["resolveContacts", "src/games/balance/physics.ts", 142, 21],
      ["resolveContacts", "src/games/balance/physics.ts", 151, 9],
      ["stepWorld", "src/games/balance/physics.ts", 88, 5],
      ["useFrameCallback$worklet", "src/games/balance/BalanceGame.tsx", 63, 7],
    ],
    crumbs: [[200, "nav", "Oyunlar"], [196, "tap", "Kutu Dengesi: Başla"], [30, "event", "game.stack 14 kutu"], [0.3, "event", "physics.contacts 2048"]],
    neden: "14+ pizza kutusu üst üste geldiğinde temas çözümü özyinelemeli olarak sonsuza gidiyor (yeni OTA ile geldi).",
    eylem: "resolveContacts'ı döngüye çevir ve iterasyonu 8 ile sınırla; acil düzeltme OTA ile yayınlanabilir.",
  },
  {
    id: 2196, kind: "js_error", category: "db", severity: "error", fatal: false, module: "loyalty", screen: "Hediye Gönder", op: "gift_send",
    title: "duplicate key value violates unique constraint \"free_coffee_gifts_pkey\"",
    message: "PostgrestError 23505: duplicate key value violates unique constraint \"free_coffee_gifts_pkey\"",
    platforms: ["android", "ios"], vw: { "2.4.1": 1, "2.4.0": 1 }, rate: 0.14, ipe: 1, first: 16, status: "resolved", resolved_in_version: "2.4.1",
    status_note: "Gönder butonu çift dokunmaya karşı kilitlendi.",
    endpoint: "rpc/send_free_coffee_gift", http_status: 409,
    frames: [["sendGift", "src/features/gifts/api.ts", 39, 15], ["GiftSendScreen.onConfirm", "src/screens/gifts/GiftSendScreen.tsx", 102, 11]],
    crumbs: [[18, "nav", "Hediye Gönder"], [6, "tap", "Gönder"], [5.7, "tap", "Gönder"], [5, "net", "RPC send_free_coffee_gift 409"]],
    neden: "Gönder butonuna çift dokunulunca aynı hediye kimliğiyle iki istek gitti; ikincisi reddedildi (ilk hediye başarılı).",
    eylem: "Buton işlem sürerken devre dışı (2.4.1'de yapıldı).",
  },
  {
    id: 2151, kind: "cpu_exception", category: "perf", severity: "warning", fatal: false, module: "games", screen: "Oyunlar", game: "memory",
    title: "Aşırı CPU: 180 sn içinde 92 sn CPU (MetricKit)",
    message: "cpuExceptionDiagnostic: totalCPUTime 92s over 180s",
    platforms: ["ios"], vw: { "2.4.1": 1, "2.4.0": 1 }, rate: 0.22, ipe: 0.9, first: 29, status: "new",
    native: { type: "cpu_exception", reason: "cpuExceptionDiagnostic" },
    crumbs: [[180, "nav", "Oyunlar"], [178, "tap", "Menü Hafıza: Başla"]],
    neden: "Kart çevirme animasyonları ekran dışındayken de çalışmaya devam ediyor.",
    eylem: "Görünmeyen kartlarda animasyonu durdur (useIsFocused).",
  },
  {
    id: 2128, kind: "watchdog", category: "native", severity: "critical", fatal: true, module: "app", screen: "Açılış",
    title: "0x8badf00d: açılışta 20 sn içinde hazır olunmadı (watchdog)",
    message: "Termination Reason: FRONTBOARD 2343432205 <RBSTerminateContext| domain:10 code:0x8BADF00D explanation:scene-create watchdog transgression",
    platforms: ["ios"], vw: { "2.3.8": 1 }, rate: 0.5, ipe: 1, first: 75, status: "resolved", resolved_in_version: "2.4.0",
    native: { type: "watchdog", exceptionType: "EXC_CRASH", signal: "SIGKILL", terminationReason: "FRONTBOARD 0x8badf00d scene-create watchdog transgression" },
    crumbs: [[22, "app", "Soğuk başlangıç"], [20, "event", "asyncstorage.migrate start"]],
    neden: "2.3.8'de açılışta AsyncStorage → MMKV taşıması ana thread'de senkron çalışıyordu.",
    eylem: "2.4.0'da taşıma arka plana alındı; kalan 2.3.8 kullanıcılarına güncelleme hatırlatması.",
  },
];
const ISSUE_BY_ID = new Map(ISSUES.map((i) => [i.id, i]));

// Değişebilir durum (durum değişikliği, AI analizi, kaynak haritası)
const STATE = new Map();
for (const i of ISSUES) {
  const base = Date.now() - (i.regressed ?? Math.min(i.first - 1, 6)) * DAY - 5.3 * 3600e3;
  STATE.set(i.id, {
    status: i.status,
    status_note: i.status_note || null,
    status_changed_at: i.status === "new" ? null : isoAt(base),
    resolved_in_version: i.resolved_in_version || null,
    regressed_at: i.status === "regressed" ? isoAt(Date.now() - i.regressed * DAY - 2.1 * 3600e3) : null,
    ai_analysis: null,
    ai_analyzed_at: null,
    symbolicated: null,
    symbolicated_at: null,
  });
}

// ---------------------------------------------------------------- dağılım yardımcıları

function modelShares(iss, platform) {
  const list = MODELS.filter((m) => m.platform === platform);
  const w = list.map((m) => m.w * (iss?.models?.[m.model] ?? 1));
  const t = sum(w);
  return list.map((m, i) => ({ ...m, share: w[i] / t }));
}
function osShares(platform) {
  return OS.filter((o) => o.platform === platform);
}

/** Filtrelerin (model / marka / OS / build / OTA) bir hücreye uygulanan payı. */
function filterShare(p, iss, platform, version, ago) {
  let f = 1;
  if (p.platform && p.platform !== platform) return 0;
  if (p.version && p.version !== version) return 0;
  if (p.build && BUILDS[platform]?.[version] !== p.build) return 0;
  if (p.model || p.brand) {
    const ms = modelShares(iss, platform).filter((m) => (!p.model || m.model === p.model) && (!p.brand || m.brand === p.brand));
    f *= sum(ms, (m) => m.share);
  }
  if (p.os) f *= OS.find((o) => o.platform === platform && o.os === p.os)?.w || 0;
  if (p.update_id) f *= updShares(version, ago)[p.update_id] || 0;
  return f;
}

/** Sorun bu `p` ile eşleşiyor mu (önem / kategori / modül / platform). */
function issueMatches(iss, p, { ignoreSeverity = false } = {}) {
  if (!ignoreSeverity) {
    if (p.severity) {
      if (iss.severity !== p.severity) return false;
    } else if (iss.severity === "warning") return false;
  }
  if (p.category && iss.category !== p.category) return false;
  if (p.module && iss.module !== p.module) return false;
  if (p.platform && !iss.platforms.includes(p.platform)) return false;
  return true;
}

/** Bir hücrenin (gün × platform × sürüm) beklenen olay sayısı. */
function expectedX(iss, day, platform, version) {
  const ago = agoOf(day);
  const vw = iss.vw[version];
  if (!vw || ago > iss.first || ago < 0) return 0;
  // İki platformlu sorunda `rate` iki platformun toplamıdır
  let x = iss.rate * (dau(day) / DAU) * verShare(version, ago) * vw * (iss.platforms.length > 1 ? PLAT[platform] : 1);
  // Gerileyen sorun: düzeltmeden sonra neredeyse yoktu, son günlerde geri geldi
  if (iss.regressed != null && ago > iss.regressed && ago < iss.regressed + 14) x *= 0.15;
  if (iss.id === 2233) x *= 1 + (3 - ago) * 0.6; // yeni sorun, artıyor
  const r = R("noise", iss.id, day, platform, version);
  return x * (iss.fatal ? 1.15 : 1.7) * (0.55 + r() * 0.9);
}

// Günlük tam sayılar "hata yayma" ile üretilir: kümülatif beklenen değer
// yuvarlanır, böylece kısa aralıklarda bile toplam beklenene yakın kalır.
// Önbellek saat başı yenilenir (bugünün kısmi günü büyüsün diye).
const BASE_CACHE = new Map();
function baseCounts(iss, platform, version) {
  const hourKey = `${todayKey()}T${new Date().getUTCHours()}`;
  const key = `${iss.id}|${platform}|${version}`;
  const hit = BASE_CACHE.get(key);
  if (hit && hit.hourKey === hourKey) return hit.m;
  const m = new Map();
  const o = R("off", iss.id, platform, version)();
  let cum = 0;
  let prev = 0;
  for (let a = Math.min(iss.first, 120); a >= 0; a--) {
    const day = addDays(todayKey(), -a);
    cum += expectedX(iss, day, platform, version);
    const cur = Math.floor(cum + o);
    if (cur - prev > 0) m.set(day, cur - prev);
    prev = cur;
  }
  BASE_CACHE.set(key, { hourKey, m });
  return m;
}

/** Bir sorunun gün × platform × sürüm olay hücreleri (filtre uygulanmış). */
function issueCells(iss, days, p = {}) {
  const out = [];
  for (const day of days) {
    const ago = agoOf(day);
    if (ago > iss.first || ago < 0) continue;
    for (const platform of iss.platforms) {
      for (const version of VERSIONS) {
        if (!iss.vw[version]) continue;
        const f = filterShare(p, iss, platform, version, ago);
        if (!f) continue;
        // Önce filtresiz tam sayı (platform / sürüm filtresi aynı sayıyı verir),
        // sonra model / OS / OTA payı ayrı tohumla uygulanır.
        let n = baseCounts(iss, platform, version).get(day) || 0;
        if (f < 1 && n > 0) n = Math.floor(n * f + R("cellf", iss.id, day, platform, version, p.model, p.brand, p.os, p.update_id)());
        if (n > 0) out.push({ day, ago, platform, version, n });
      }
    }
  }
  return out;
}

/** Olaylardan tekil cihaz tahmini (aynı cihaz tekrar yaşayabilir). */
const installsOf = (iss, events) => (events > 0 ? Math.max(1, Math.min(events, Math.round(events * iss.ipe))) : 0);
const usersOf = (iss, installs) => Math.round(installs * 0.83);

function lastSeenOf(iss, cells) {
  if (!cells.length) return null;
  const last = cells.reduce((a, c) => (c.day > a ? c.day : a), cells[0].day);
  if (last === todayKey()) {
    const r = R("ls", iss.id);
    return isoAt(Date.now() - (4 + r() * Math.min(240, (Date.now() - dayStart(last)) / 60e3 - 300)) * 60e3);
  }
  return isoAt(timeIn(last, R("ls", iss.id, last)));
}
const firstSeenOf = (iss) => isoAt(dayStart(addDays(todayKey(), -iss.first)) + (9 + (iss.id % 11)) * 3600e3 + (iss.id % 53) * 60e3);

function allTimeEvents(iss) {
  const days = [];
  for (let a = Math.min(iss.first, 90); a >= 0; a--) days.push(addDays(todayKey(), -a));
  const cells = issueCells(iss, days);
  return sum(cells, (c) => c.n) + Math.round(iss.rate * Math.max(0, iss.first - 90));
}

/** Sorun satırı (liste / mini listeler). */
function issueRow(iss, days, p) {
  const cells = issueCells(iss, days, p);
  const events = sum(cells, (c) => c.n);
  const st = STATE.get(iss.id);
  const installs = installsOf(iss, events);
  const lastVer = VERSIONS.find((v) => iss.vw[v]) || "2.4.1";
  return {
    id: iss.id,
    title: iss.title,
    kind: iss.kind,
    category: iss.category,
    module: iss.module,
    severity: iss.severity,
    status: st.status,
    fatal: iss.fatal,
    platforms: iss.platforms,
    last_app_version: lastVer,
    top_frame: topFrame(iss, iss.platforms[0]),
    events,
    events_total: Math.max(events, allTimeEvents(iss)),
    installs,
    users: usersOf(iss, installs),
    first_seen: firstSeenOf(iss),
    last_seen: lastSeenOf(iss, cells),
    _cells: cells,
  };
}
const stripCells = ({ _cells, ...x }) => x;

// ---------------------------------------------------------------- stack üretimi

const bundleOf = (platform) => (platform === "ios" ? "main.jsbundle" : "index.android.bundle");
const compiledCol = (fr) => 180000 + ((hash(fr[0] + fr[1]) % 1700000) | 0);
function topFrame(iss, platform) {
  if (iss.frames?.length) return `${iss.frames[0][0]} (${bundleOf(platform)}:1:${compiledCol(iss.frames[0])})`;
  if (iss.native?.stack) return iss.native.stack.split("\n").find((l) => /\S/.test(l) && !/^"main"|^Thread/.test(l))?.trim().slice(0, 140) || null;
  return null;
}
function stackOf(iss, platform) {
  if (!iss.frames?.length) return null;
  const head = iss.message.split("\n")[0];
  const lines = iss.frames.map((fr) => `    at ${fr[0]} (${bundleOf(platform)}:1:${compiledCol(fr)})`);
  lines.push(`    at commitHookEffectListMount (${bundleOf(platform)}:1:${312044})`);
  lines.push(`    at flushPassiveEffects (${bundleOf(platform)}:1:${358917})`);
  return `${head}\n${lines.join("\n")}`;
}

// ---------------------------------------------------------------- olay üretimi

const NETS = ["wifi", "wifi", "cellular", "wifi", "cellular"];
const USERS_BY_PLAT = {
  android: CUSTOMERS.filter((c) => c.platform === "android"),
  ios: CUSTOMERS.filter((c) => c.platform === "ios"),
};

/** n'i ağırlıklara göre tam sayılara böl (en büyük kalan yöntemi; toplam = n). */
function distribute(n, items, wf) {
  const t = sum(items, wf) || 1;
  const raw = items.map((it) => (n * wf(it)) / t);
  const out = raw.map(Math.floor);
  let left = n - sum(out);
  const order = raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; left > 0 && k < order.length; k++, left--) out[order[k][1]]++;
  return items.map((it, i) => ({ it, n: out[i] })).filter((x) => x.n > 0);
}

function pickWeighted(r, list, wf) {
  const t = sum(list, wf);
  let x = r() * t;
  for (const it of list) {
    x -= wf(it);
    if (x <= 0) return it;
  }
  return list[list.length - 1];
}

function makeEvent(iss, cell, idx, ms) {
  const r = R("ev", iss.id, cell.day, cell.platform, cell.version, idx);
  const { platform, version } = cell;
  const dev = pickWeighted(r, modelShares(iss, platform), (m) => m.share);
  const os = pickWeighted(r, osShares(platform), (o) => o.w);
  const upd = updShares(version, cell.ago);
  const updId = pickWeighted(r, Object.keys(upd), (k) => upd[k]) || null;
  const hasUser = r() < 0.86;
  const pool = USERS_BY_PLAT[platform];
  const user = hasUser ? pool[Math.floor(r() * pool.length)] : null;
  const upS = Math.round(30 + r() * 1400);
  const screenS = Math.round(3 + r() * 90);
  const memUsed = Math.round((platform === "ios" ? 210 : 260) + r() * (iss.category === "oom" ? 1200 : 260));
  const memAvail = Math.round(iss.category === "oom" ? 40 + r() * 80 : 600 + r() * 2200);
  const hangMs = iss.hang ? Math.round(iss.hang * (0.7 + r() * 0.8)) : undefined;
  const extra = {
    ctx: { up_s: upS, screen_s: screenS, app_state: "active", mem_used_mb: memUsed, mem_avail_mb: memAvail, mem_low: memAvail < 150, mem_age_s: Math.round(r() * 40) },
  };
  if (iss.game) extra.game = gameLabel(iss.game);
  if (hangMs) extra[iss.kind === "ui_freeze" ? "freeze_ms" : "hang_ms"] = hangMs;
  if (iss.native) extra.uptime_s = upS + Math.round(r() * 20);

  const crumbs = (iss.crumbs || []).map(([s, c, m, d]) => ({ t: ms - Math.round(s * 1000 * (0.8 + r() * 0.4)), c, m, ...(d ? { d } : {}) }));
  const ctxLine = `Uygulama ${upS >= 60 ? `${Math.round(upS / 60)} dk` : `${upS} sn`} açıktı; ${iss.screen} ekranında ${screenS} sn geçmişti; uygulama belleği ${memUsed} MB${memAvail < 150 ? ", cihazın boş belleği düşüktü" : ""}.`;
  const diagnosis = [
    { k: "neden", t: iss.neden },
    { k: "eylem", t: iss.eylem },
    { k: "bağlam", t: ctxLine },
  ];
  if (iss.native?.signal) diagnosis.splice(1, 0, { k: "neden", t: `Sinyal ${iss.native.signal}: süreç işletim sistemi tarafından sonlandırıldı (JS hata sınırı yakalayamaz).` });

  const native = iss.native && (platform === "ios" ? iss.platforms.includes("ios") : iss.platforms.includes("android"))
    ? { ...iss.native, ...(iss.native.memoryKb ? { memoryKb: Math.round(iss.native.memoryKb * (0.95 + r() * 0.1)) } : {}) }
    : null;

  return {
    event_id: uuidFrom(r),
    occurred_at: isoAt(ms),
    source: iss.native ? "native" : iss.category === "edge" ? "server" : "client",
    kind: iss.kind,
    category: iss.category,
    severity: iss.severity,
    fatal: iss.fatal,
    message: iss.message,
    stack: stackOf(iss, platform),
    component_stack: iss.componentStack || null,
    top_frame: topFrame(iss, platform),
    platform,
    os_version: os.os,
    device_brand: dev.brand,
    device_manufacturer: dev.brand,
    device_model: dev.model,
    device_model_id: dev.id,
    device_memory_mb: dev.mem,
    network_type: NETS[Math.floor(r() * NETS.length)],
    locale: r() < 0.94 ? "tr-TR" : "en-US",
    screen: iss.screen,
    module: iss.module,
    op: iss.op || null,
    user_id: user?.id || null,
    has_user: hasUser,
    app_version: version,
    build_number: BUILDS[platform][version],
    runtime_version: version,
    update_id: updId || null,
    update_channel: "production",
    is_embedded_launch: !updId,
    endpoint: iss.endpoint || null,
    http_status: iss.http_status || null,
    request_id: iss.endpoint ? uuidFrom(r) : null,
    duration_ms: iss.duration || (iss.endpoint ? Math.round(300 + r() * 7800) : hangMs ?? null),
    breadcrumbs: crumbs,
    diagnosis,
    extra,
    native,
  };
}

/** Bir sorunun son 7 günlük olayları (en yeni önce). */
function issueEvents(iss, limit, p = {}) {
  const days = [];
  for (let a = 6; a >= 0; a--) days.push(addDays(todayKey(), -a));
  let cells = issueCells(iss, days, p);
  // Son 7 günde olay yoksa (eski / çözülmüş sorun) son 30 güne bak
  let older = false;
  if (!cells.length) {
    const more = [];
    for (let a = 29; a >= 7; a--) more.push(addDays(todayKey(), -a));
    cells = issueCells(iss, more, p);
    older = true;
  }
  cells.sort((a, b) => (a.day < b.day ? 1 : -1));
  const out = [];
  for (const c of cells) {
    const times = [];
    for (let i = 0; i < c.n; i++) times.push(timeIn(c.day, R("t", iss.id, c.day, c.platform, c.version, i)));
    times.sort((a, b) => b - a);
    times.forEach((ms, i) => out.push({ c, i, ms }));
  }
  out.sort((a, b) => b.ms - a.ms);
  return { cells: older ? [] : cells, list: out.slice(0, limit).map(({ c, i, ms }) => makeEvent(iss, c, i, ms)) };
}

// ---------------------------------------------------------------- aktif cihaz / crash-free

// Grup (sürüm / platform / build) crash-free yüzdesi için asgari aktif cihaz
const MIN_SAMPLE = 150;
const uniq = (dailySum, n) => (n <= 1 ? dailySum : (dailySum / n) * (1 + 0.42 * (n - 1)));
const crashFree = (active, crashed) => (active > 0 ? round2(100 * (1 - crashed / active)) : null);

/** Trafik hücreleri: gün × platform × sürüm → günlük aktif cihaz (filtreli). */
function trafficCells(days, p = {}) {
  const out = [];
  for (const day of days) {
    const ago = agoOf(day);
    if (ago < 0) continue;
    const d = dau(day);
    for (const platform of ["android", "ios"]) {
      for (const version of VERSIONS) {
        const f = filterShare(p, null, platform, version, ago);
        const v = d * PLAT[platform] * verShare(version, ago) * f;
        if (v > 0) out.push({ day, ago, platform, version, active: v });
      }
    }
  }
  return out;
}
function activeOf(cells, n, pred = () => true) {
  return Math.round(uniq(sum(cells.filter(pred), (c) => c.active), n));
}

/** Ölümcül sorunların hücreleri — çöken cihaz hesabı için. */
function fatalCells(days, p) {
  const out = [];
  for (const iss of ISSUES) {
    if (!iss.fatal || !issueMatches(iss, p, { ignoreSeverity: true })) continue;
    for (const c of issueCells(iss, days, p)) out.push({ ...c, iss });
  }
  return out;
}
function crashedOf(fcells, pred = () => true) {
  const byIssue = new Map();
  for (const c of fcells.filter(pred)) byIssue.set(c.iss, (byIssue.get(c.iss) || 0) + c.n);
  let t = 0;
  for (const [iss, n] of byIssue) t += installsOf(iss, n);
  return Math.round(t * 0.95);
}

// ---------------------------------------------------------------- RPC: overview

function overview(p) {
  const { days } = rangeOf(p);
  const n = days.length;
  const tcells = trafficCells(days, p);
  const fcells = fatalCells(days, p);
  const active = activeOf(tcells, n);
  const crashed = Math.min(active, crashedOf(fcells));
  const rows = ISSUES.filter((i) => issueMatches(i, p)).map((i) => issueRow(i, days, p)).filter((r) => r.events > 0);
  const allCells = rows.flatMap((r) => r._cells.map((c) => ({ ...c, fatal: r.fatal })));
  const totalErrors = sum(rows, (r) => r.events);
  const fatalEvents = sum(rows.filter((r) => r.fatal), (r) => r.events);
  const affected = Math.round(sum(rows, (r) => r.installs) * 0.78);
  const trend = days.map((day) => ({
    day,
    errors: sum(allCells.filter((c) => c.day === day), (c) => c.n),
    fatal: sum(allCells.filter((c) => c.day === day && c.fatal), (c) => c.n),
  }));
  const platforms = ["android", "ios"]
    .filter((pl) => !p.platform || p.platform === pl)
    .map((pl) => {
      const a = activeOf(tcells, n, (c) => c.platform === pl);
      const cr = crashedOf(fcells, (c) => c.platform === pl);
      return { platform: pl, active: a, crashed: cr, events: sum(allCells.filter((c) => c.platform === pl), (c) => c.n), crash_free: crashFree(a, cr), sample_ok: a >= MIN_SAMPLE };
    })
    .filter((x) => x.active > 0);
  const versions = VERSIONS.map((v) => {
    const a = activeOf(tcells, n, (c) => c.version === v);
    const cr = crashedOf(fcells, (c) => c.version === v);
    const vc = allCells.filter((c) => c.version === v);
    return { version: v, active: a, crashed: Math.min(a, cr), events: sum(vc, (c) => c.n), fatal: sum(vc.filter((c) => c.fatal), (c) => c.n), crash_free: crashFree(a, cr), sample_ok: a >= MIN_SAMPLE };
  }).filter((v) => v.active > 0);
  const mini = (r) => ({ id: r.id, title: r.title, severity: r.severity, status: r.status, category: r.category, fatal: r.fatal, last_seen: r.last_seen, events: r.events, installs: r.installs });
  const activeStatuses = ["new", "investigating", "regressed"];
  const cleanAt = dayStart(todayKey()) + 3.5 * 3600e3;
  return {
    kpi: {
      active_installs: active,
      crashed_installs: crashed,
      crash_free_rate: crashFree(active, crashed),
      sample_ok: active >= 30,
      total_errors: totalErrors,
      fatal_events: fatalEvents,
      affected_installs: affected,
      affected_users: Math.round(affected * 0.84),
      active_critical: ISSUES.filter((i) => i.severity === "critical" && activeStatuses.includes(STATE.get(i.id).status) && issueMatches(i, p)).filter((i) => rows.some((r) => r.id === i.id)).length,
    },
    trend,
    versions,
    platforms,
    top_frequent: [...rows].sort((a, b) => b.events - a.events).slice(0, 5).map(mini),
    top_affecting: [...rows].sort((a, b) => b.installs - a.installs).slice(0, 5).map(mini),
    top_critical: rows.filter((r) => r.severity === "critical").sort((a, b) => b.events - a.events).slice(0, 5).map(mini),
    min_sample: MIN_SAMPLE,
    last_cleanup: {
      started_at: isoAt(Date.now() > cleanAt ? cleanAt : cleanAt - DAY),
      ok: true,
      deleted: 14000 + (hash(todayKey()) % 6000),
    },
  };
}

// ---------------------------------------------------------------- RPC: issues

const SEV_RANK = { critical: 0, error: 1, warning: 2 };
function issues({ p = {}, p_sort = "last_seen", p_limit = 25, p_offset = 0 }) {
  const { days } = rangeOf(p);
  const q = (p.q || "").toLocaleLowerCase("tr");
  let rows = ISSUES.filter((i) => issueMatches(i, p))
    .filter((i) => !p.status || STATE.get(i.id).status === p.status)
    .filter((i) => !q || [i.title, i.module, i.message, i.screen, ...(i.frames || []).map((f) => f[1] + " " + f[0])].join(" ").toLocaleLowerCase("tr").includes(q))
    .map((i) => issueRow(i, days, p))
    .filter((r) => r.events > 0);
  const by = {
    last_seen: (a, b) => (a.last_seen < b.last_seen ? 1 : -1),
    first_seen: (a, b) => (a.first_seen < b.first_seen ? 1 : -1),
    events: (a, b) => b.events - a.events,
    installs: (a, b) => b.installs - a.installs,
    severity: (a, b) => SEV_RANK[a.severity] - SEV_RANK[b.severity] || b.events - a.events,
  }[p_sort] || ((a, b) => (a.last_seen < b.last_seen ? 1 : -1));
  rows.sort(by);
  const total = rows.length;
  rows = rows.slice(p_offset, p_offset + p_limit).map(stripCells);
  return { total, rows };
}

// ---------------------------------------------------------------- RPC: issue detail

function groupOf(iss) {
  const st = STATE.get(iss.id);
  const all = allTimeEvents(iss);
  const days = [];
  for (let a = 6; a >= 0; a--) days.push(addDays(todayKey(), -a));
  const cells = issueCells(iss, days);
  return {
    id: iss.id,
    fingerprint: hash(iss.title).toString(16).padStart(8, "0") + hash(iss.kind + iss.id).toString(16).padStart(8, "0"),
    title: iss.title,
    kind: iss.kind,
    category: iss.category,
    severity: iss.severity,
    module: iss.module,
    fatal: iss.fatal,
    platforms: iss.platforms,
    top_frame: topFrame(iss, iss.platforms[0]),
    first_seen: firstSeenOf(iss),
    last_seen: lastSeenOf(iss, cells) || lastSeenOf(iss, issueCells(iss, Array.from({ length: 60 }, (_, k) => addDays(todayKey(), -59 + k)))) || firstSeenOf(iss),
    events_total: all,
    installs_total: installsOf(iss, all),
    last_app_version: VERSIONS.find((v) => iss.vw[v]) || "2.4.1",
    ...st,
  };
}

function issueDetail({ p_id, p_events = 20 }) {
  const iss = ISSUE_BY_ID.get(Number(p_id));
  if (!iss) return null;
  const limit = Math.max(1, Math.min(200, Number(p_events) || 20));
  const { cells, list } = issueEvents(iss, limit);
  const events = sum(cells, (c) => c.n);
  const installs = installsOf(iss, events);
  const days = [];
  for (let a = 6; a >= 0; a--) days.push(addDays(todayKey(), -a));
  const by_day = days.map((day) => ({ day, n: sum(cells.filter((c) => c.day === day), (c) => c.n) }));

  // Dağılımlar hücrelerden (toplamlar pencereyle tutarlı). Pencere boşsa
  // (eski sorun) gösterilen olaylar kullanılır.
  const dcells = cells.length ? cells : list.map((e) => ({ platform: e.platform, version: e.app_version, ago: 8, n: 1 }));
  const devices = [];
  const os = [];
  const versions = [];
  for (const pl of iss.platforms) {
    const pc = dcells.filter((c) => c.platform === pl);
    const pn = sum(pc, (c) => c.n);
    if (!pn) continue;
    for (const { it, n: nn } of distribute(pn, modelShares(iss, pl), (m) => m.share)) devices.push({ brand: it.brand, model: it.model, n: nn, installs: installsOf(iss, nn) });
    for (const { it, n: nn } of distribute(pn, osShares(pl), (o) => o.w)) os.push({ platform: pl, os: it.os, n: nn });
    for (const v of VERSIONS) {
      const vc = pc.filter((c) => c.version === v);
      const vn = sum(vc, (c) => c.n);
      if (!vn) continue;
      const upd = updShares(v, Math.min(...vc.map((c) => c.ago)));
      for (const { it: uid, n: nn } of distribute(vn, Object.keys(upd), (k) => upd[k])) versions.push({ version: v, build: BUILDS[pl][v], update_id: uid || null, n: nn });
    }
  }
  devices.sort((a, b) => b.n - a.n);
  os.sort((a, b) => b.n - a.n);
  versions.sort((a, b) => b.n - a.n);
  const evN = Math.max(events, list.length);
  const navCrumbs = (iss.crumbs || []).filter((c) => c[1] === "nav").map((c) => c[2]);
  const screens = [{ screen: iss.screen, n: Math.max(1, Math.round(evN * 0.86)) }];
  const alt = navCrumbs.find((s) => s !== iss.screen) || "Ana Sayfa";
  if (evN - screens[0].n > 0) screens.push({ screen: alt, n: evN - screens[0].n });
  const endpoints = iss.endpoint
    ? [{ endpoint: iss.endpoint, status: iss.http_status || null, n: Math.max(1, Math.round(evN * 0.93)) }, ...(evN > 6 ? [{ endpoint: iss.endpoint, status: null, n: evN - Math.round(evN * 0.93) }] : [])].filter((x) => x.n > 0)
    : [];
  // Aynı oturumdaki diğer sorunlar
  const RELATED = {
    2179: [2224, 2158], 2158: [2179, 2117], 2201: [2208], 2208: [2201], 2142: [2220, 2171], 2187: [2171, 2214],
    2233: [2224], 2190: [2220], 2149: [2120], 2120: [2149], 2224: [2179], 2220: [2142], 2171: [2187],
  };
  const related = (RELATED[iss.id] || []).map((gid) => {
    const o = ISSUE_BY_ID.get(gid);
    return { group_id: gid, title: o.title, kind: o.kind, severity: o.severity, n: 1 + (hash(`${iss.id}-${gid}`) % 6) };
  });

  return {
    group: groupOf(iss),
    window: { events, installs, users: usersOf(iss, installs) },
    events: list,
    by_day,
    devices: devices.slice(0, 8),
    versions: versions.slice(0, 8),
    os: os.slice(0, 8),
    screens,
    endpoints,
    related,
  };
}

function setStatus({ p_id, p_status, p_note }, ctx) {
  const iss = ISSUE_BY_ID.get(Number(p_id));
  if (!iss) throw new ctx.MockError("Sorun bulunamadı");
  if (!["new", "investigating", "resolved", "regressed", "ignored"].includes(p_status)) throw new ctx.MockError("Geçersiz durum");
  const st = STATE.get(iss.id);
  st.status = p_status;
  st.status_note = p_note || null;
  st.status_changed_at = new Date().toISOString();
  if (p_status === "resolved") st.resolved_in_version = VERSIONS.find((v) => iss.vw[v]) || "2.4.1";
  else if (p_status !== "regressed") st.resolved_in_version = null;
  const { ai_analysis, symbolicated, ...g } = groupOf(iss); // eslint-disable-line no-unused-vars
  return g;
}

// ---------------------------------------------------------------- RPC: perf

const STARTUP = {
  android: { native: [410, 1180], js_ready: [920, 2350], first_render: [1240, 2980], interactive: [1610, 3720], splash_hidden: [1380, 3200] },
  ios: { native: [260, 640], js_ready: [610, 1420], first_render: [830, 1850], interactive: [1090, 2410], splash_hidden: [940, 2060] },
};
const SCREENS = [
  ["QR Kart", 420, 1180], ["Mayor Dostları", 610, 2240], ["Blog", 380, 1460], ["Oyunlar", 520, 1610],
  ["Profil", 300, 890], ["Kampanyalar", 470, 1930], ["Ana Sayfa", 340, 1040], ["Menü", 290, 820],
  ["Hediye Gönder", 260, 760], ["Bildirimler", 210, 640],
];
function perf(p) {
  const { days } = rangeOf(p);
  const n = days.length;
  const tcells = trafficCells(days, p);
  const sessions = sum(tcells, (c) => c.active) * 2.3;
  const rk = JSON.stringify(p);
  const r = R("perf", rk);
  const plats = ["android", "ios"].filter((pl) => sum(tcells.filter((c) => c.platform === pl), (c) => c.active) > 0);
  const lowEnd = !!(p.model && ["Galaxy A16", "Redmi 13C", "iPhone 11", "iPhone SE (3. nesil)"].includes(p.model));
  const slow = lowEnd ? 1.45 : 1;

  const startup = [];
  for (const pl of plats) {
    const share = sum(tcells.filter((c) => c.platform === pl), (c) => c.active) / Math.max(1, sum(tcells, (c) => c.active));
    for (const [stage, [p50, p95]] of Object.entries(STARTUP[pl])) {
      startup.push({ platform: pl, stage, n: Math.max(3, Math.round(sessions * share * 0.25)), p50: pctl(p50 * slow, r, 0.06), p95: pctl(p95 * slow, r, 0.08) });
    }
  }
  const screens = SCREENS.map(([screen, p50, p95]) => ({ screen, n: Math.max(3, Math.round(sessions * 0.04 * (0.4 + r()))), p50: pctl(p50 * slow, r, 0.08), p95: pctl(p95 * slow, r, 0.1) }))
    .sort((a, b) => b.p95 - a.p95)
    .slice(0, 8);

  // Donmalar: freeze / anr / hang sorunlarından
  const freezes = ISSUES.filter((i) => ["anr", "freeze"].includes(i.category) && issueMatches(i, p, { ignoreSeverity: true }))
    .map((i) => {
      const row = issueRow(i, days, p);
      if (!row.events) return null;
      const devs = modelShares(i, i.platforms[0]).sort((a, b) => b.share - a.share).slice(0, 3).map((m) => m.model);
      return { group_id: i.id, kind: i.kind, place: i.game ? `${i.screen} / ${gameLabel(i.game)}` : i.screen, events: row.events, installs: row.installs, max_ms: Math.round(i.hang * 1.6), avg_ms: Math.round(i.hang * 1.05), last_seen: row.last_seen, devices: devs };
    })
    .filter(Boolean)
    .sort((a, b) => b.events - a.events);

  const stallIss = ISSUES.find((i) => i.id === 2208);
  const stallEvents = issueMatches(stallIss, p, { ignoreSeverity: true }) ? sum(issueCells(stallIss, days, p), (c) => c.n) : 0;
  const sampled = Math.round(sessions * 0.2);
  const js_stalls = {
    events: stallEvents + Math.round(sampled * 0.004),
    sessions: Math.round((stallEvents + Math.round(sampled * 0.004)) * 0.8),
    sampled_sessions: sampled,
    p95_ms: pctl(2900, r, 0.08),
    max_ms: pctl(5200, r, 0.1),
  };
  const stall_screens = js_stalls.events
    ? [
        { screen: "Mayor Dostları", n: Math.round(js_stalls.events * 0.58), max_ms: js_stalls.max_ms },
        { screen: "Blog", n: Math.round(js_stalls.events * 0.2), max_ms: pctl(3100, r) },
        { screen: "Kampanyalar", n: Math.round(js_stalls.events * 0.14), max_ms: pctl(2600, r) },
        { screen: "Oyunlar", n: Math.round(js_stalls.events * 0.08), max_ms: pctl(2300, r) },
      ].filter((x) => x.n > 0)
    : [];
  const memory = plats.map((pl) => ({
    platform: pl,
    n: Math.round(sessions * 0.18 * (pl === "android" ? 0.57 : 0.43)),
    app_used_p50: pl === "ios" ? pctl(238, r, 0.05) : pctl(284, r, 0.05),
    app_used_p95: pl === "ios" ? pctl(612, r, 0.06) : pctl(548, r, 0.06),
    low_memory: Math.round(sessions * (pl === "ios" ? 0.0035 : 0.006) * (lowEnd ? 4 : 1)),
  }));
  const devices_slowest = MODELS.filter((m) => plats.includes(m.platform) && (!p.model || m.model === p.model) && (!p.brand || m.brand === p.brand))
    .map((m) => {
      const base = m.platform === "ios" ? 1500 : 2300;
      const memF = m.mem <= 4096 ? 1.7 : m.mem <= 6144 ? 1.25 : 1;
      return { model: m.model, n: Math.max(3, Math.round(sessions * 0.25 * m.w * (m.platform === "ios" ? 0.43 : 0.57))), p95: pctl(base * memF, r, 0.07) };
    })
    .sort((a, b) => b.p95 - a.p95)
    .slice(0, 8);
  const native_metrics = [];
  const nm = R("nm", rk);
  for (let i = 0; i < Math.min(12, n * 3); i++) {
    const day = days[days.length - 1 - (i % n)];
    const pl = p.platform || (i % 3 === 2 ? "android" : "ios");
    const dev = pickWeighted(nm, modelShares(null, pl), (m) => m.share);
    native_metrics.push(
      pl === "ios"
        ? { day, platform: "ios", device: dev.model, version: p.version || "2.4.1", launch_p50_ms: pctl(820, nm), resume_p50_ms: pctl(140, nm), hang_p95_ms: pctl(410, nm), cpu_time_s: round1(40 + nm() * 90), peak_memory_mb: pctl(430, nm), cell_kb: pctl(5200, nm, 0.4), exits_foreground_abnormal: nm() < 0.2 ? 1 : 0 }
        : { day, platform: "android", device: dev.model, version: p.version || "2.4.1", reason: nm() < 0.85 ? "REASON_USER_REQUESTED" : "REASON_LOW_MEMORY", importance: "CACHED", pss_mb: pctl(310, nm), rss_mb: pctl(420, nm), exits_24h: Math.round(nm() * 4) },
    );
  }
  return { startup, screens, js_stalls, stall_screens, memory, native_metrics, devices_slowest, freezes, sampled_sessions: sampled };
}

// ---------------------------------------------------------------- RPC: games

function games(p) {
  const { days } = rangeOf(p);
  const tcells = trafficCells(days, p);
  const sessionsAll = sum(tcells, (c) => c.active) * 0.62;
  const rk = JSON.stringify(p);
  const W = { catch: 0.31, balance: 0.21, blast: 0.22, ninja: 0.15, memory: 0.11 };
  return {
    games: GAMES.map((g) => {
      const r = R("game", g.key, rk);
      const sessions = Math.round(sessionsAll * W[g.key]);
      const related = ISSUES.filter((i) => i.game === g.key && i.severity !== "warning" && issueMatches(i, p, { ignoreSeverity: true }))
        .map((i) => ({ i, row: issueRow(i, days, p) }))
        .filter((x) => x.row.events > 0);
      const crashes = sum(related.filter((x) => x.i.fatal), (x) => x.row.events);
      const freezeEv = sum(related.filter((x) => x.i.category === "freeze"), (x) => x.row.events);
      const assetErr = sum(related.filter((x) => ["audio", "asset"].includes(x.i.category)), (x) => x.row.events);
      const errors = sum(related, (x) => x.row.events);
      const loadFailed = Math.round(sessions * (0.002 + r() * 0.004));
      const frameSessions = Math.round(sessions * 0.35);
      const scoreTotal = Math.round(sessions * 0.86);
      const queued = Math.round(scoreTotal * (0.012 + r() * 0.01));
      const rejected = Math.round(scoreTotal * (0.004 + r() * 0.004));
      const scoreErr = Math.round(scoreTotal * r() * 0.003);
      const heavy = g.key === "blast" || g.key === "balance";
      const devs = new Map();
      for (const x of related) {
        for (const m of modelShares(x.i, x.i.platforms[0]).sort((a, b) => b.share - a.share).slice(0, 3)) {
          devs.set(m.model, (devs.get(m.model) || 0) + Math.max(1, Math.round(x.row.events * m.share)));
        }
      }
      return {
        key: g.key,
        label: g.label,
        sessions,
        load_ok: sessions - loadFailed,
        load_failed: loadFailed,
        load_p50: pctl(heavy ? 720 : 480, r, 0.08),
        load_p95: pctl(heavy ? 1980 : 1240, r, 0.08),
        frame_sessions: frameSessions,
        ft_p50: round1(16.7 + r() * (heavy ? 2.4 : 0.8)),
        ft_p95: round1(heavy ? 31 + r() * 8 : 21 + r() * 5),
        fps_avg: round1(heavy ? 55.2 + r() * 2.5 : 58.4 + r() * 1.2),
        jank_pct: round2(heavy ? 2.1 + r() * 1.6 : 0.6 + r() * 0.8),
        freezes: Math.round(frameSessions * (heavy ? 0.012 : 0.004)),
        score_ok: scoreTotal - queued - rejected - scoreErr,
        score_queued: queued,
        score_rejected: rejected,
        score_error: scoreErr,
        errors,
        crashes,
        freeze_events: freezeEv,
        asset_errors: assetErr,
        top_issues: related.sort((a, b) => b.row.events - a.row.events).slice(0, 4).map((x) => ({ group_id: x.i.id, kind: x.i.kind, title: x.i.title, n: x.row.events })),
        devices: [...devs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([model, nn]) => ({ model, n: nn })),
      };
    }),
    note: "Kare istatistiği (fps, kare süresi) UI thread kare aralığından (Reanimated frame callback) hesaplanır. Arka plan / kilit ekranı dönüşü donma sayılmaz. Donma olayları (≥ 1,2 sn kare, ≥ 2 sn JS) Hatalar listesinde tüm ayrıntısıyla yer alır.",
  };
}

// ---------------------------------------------------------------- RPC: ops

const OPS_DEF = [
  // op, günlük, başarı dışı kodlar [code, outcome, oran], beklenen [code, oran], p95
  ["qr_earn", 168, [["maybe_applied", "uncertain", 0.004], ["rpc_error", "failure", 0.0015]], [["expired", 0.018], ["cooldown", 0.009]], 1420],
  ["score_submit", 92, [["exception", "failure", 0.002]], [["too_short", 0.03], ["too_frequent", 0.012], ["network", 0.014]], 980],
  ["game_finish", 96, [["server_reject", "rejected", 0.0018]], [["too_short", 0.025], ["session_used", 0.004]], 860],
  ["qr_redeem_free", 19, [["maybe_applied", "uncertain", 0.02], ["exception", "failure", 0.008]], [["expired", 0.02], ["insufficient_free", 0.01]], 2380],
  ["gift_lookup", 7, [], [["invalid_qr", 0.06]], 640],
  ["gift_send", 4.2, [["rpc_error", "failure", 0.02]], [["insufficient_free", 0.03]], 1310],
  ["qr_birthday", 1.4, [], [["expired", 0.05]], 1650],
];
function ops(p) {
  const { days } = rangeOf(p);
  const tcells = trafficCells(days, p);
  const traffic = sum(tcells, (c) => c.active) / DAU;
  const rk = JSON.stringify(p);
  const r = R("ops", rk);
  const opsRows = OPS_DEF.map(([op, daily, probs, exp, p95]) => {
    const total = Math.round(daily * traffic * (0.95 + r() * 0.1));
    const codes = probs.map(([code, outcome, rate]) => ({ code, outcome, n: Math.floor(total * rate + r()) })).filter((c) => c.n > 0);
    const expected_codes = exp.map(([code, rate]) => ({ code, n: Math.floor(total * rate + r()) })).filter((c) => c.n > 0);
    const problems = sum(codes, (c) => c.n);
    const expected = sum(expected_codes, (c) => c.n);
    return { op, total, success: total - problems - expected, problems, expected, codes, expected_codes, uncertain: sum(codes.filter((c) => c.outcome === "uncertain"), (c) => c.n), p95_ms: pctl(p95, r, 0.06) };
  }).filter((o) => o.total > 0);
  const qr = opsRows.filter((o) => o.op.startsWith("qr_"));
  const server = {
    qr_scans: Math.round(sum(qr, (o) => o.total) * 1.03),
    stamps: Math.round((opsRows.find((o) => o.op === "qr_earn")?.success || 0) * 1.32),
    redeems: (opsRows.find((o) => o.op === "qr_redeem_free")?.success || 0) + (opsRows.find((o) => o.op === "qr_birthday")?.success || 0),
    gifts: opsRows.find((o) => o.op === "gift_send")?.success || 0,
  };
  // Son sorunlu işlemler
  const samples = [];
  const { to } = rangeOf(p);
  for (const o of opsRows) {
    for (const c of o.codes) {
      for (let i = 0; i < c.n && samples.length < 60; i++) {
        const rr = R("opsample", o.op, c.code, i, rk);
        const pl = p.platform || (rr() < 0.57 ? "android" : "ios");
        const dev = pickWeighted(rr, modelShares(null, pl), (m) => m.share);
        const version = p.version || pickWeighted(rr, VERSIONS, (v) => verShare(v, 2));
        const upd = updShares(version, 2);
        const uid = pickWeighted(rr, Object.keys(upd), (k) => upd[k]);
        samples.push({
          at: isoAt(timeIn(days[Math.floor(rr() * days.length)], rr)),
          op: o.op,
          outcome: c.outcome,
          code: c.code,
          ms: c.outcome === "uncertain" ? Math.round(9000 + rr() * 6000) : Math.round(400 + rr() * 2400),
          platform: pl,
          device: p.model || dev.model,
          version,
          update_id: uid || null,
          network: rr() < 0.7 ? "cellular" : "wifi",
          data: o.op === "score_submit" || o.op === "game_finish" ? { game: gameLabel(GAMES[Math.floor(rr() * GAMES.length)].key) } : {},
        });
      }
    }
  }
  samples.sort((a, b) => (a.at < b.at ? 1 : -1));
  const cust = (i) => CUSTOMERS[(i * 37 + 11) % CUSTOMERS.length];
  const nDays = days.length;
  const extra = nDays >= 3 ? 1 : 0;
  const mismatch = [
    { member_code: cust(3).member_code, issue: "free_coffees_used", profile_value: cust(3).free_coffees_used, ledger_value: cust(3).free_coffees_used + 1, user_id: cust(3).id },
    { member_code: cust(8).member_code, issue: "total_coffees", profile_value: cust(8).total_coffees, ledger_value: cust(8).total_coffees - 1, user_id: cust(8).id },
  ];
  const uncertain = sum(opsRows, (o) => o.uncertain);
  return {
    ops: opsRows.sort((a, b) => b.total - a.total),
    server,
    checks: [
      { key: "stamp_missing", severity: "critical", label: "QR okutuldu ama damga eklenmedi (veya eksik eklendi)", count: 0, samples: [] },
      {
        key: "stamp_extra", severity: "warning", label: "Bir okutmaya beklenenden fazla damga (çift işlem şüphesi)", count: extra,
        samples: extra ? [{ scan_id: uuidFrom(R("scan", rk)), at: isoAt(to - 2.2 * DAY), expected: 1, found: 2, user_id: cust(5).id }] : [],
      },
      { key: "redeem_missing", severity: "critical", label: "Ücretsiz / doğum günü okutması var ama kullanım kaydı yok", count: 0, samples: [] },
      { key: "gift_unpaired", severity: "critical", label: "Hediye kaydı var ama gönderen/alıcı hareketi eksik", count: 0, samples: [] },
      { key: "ledger_mismatch", severity: "warning", label: "Profil sayaçları işlem defteriyle uyuşmuyor (tüm zamanlar)", count: mismatch.length, samples: mismatch },
      { key: "uncertain", severity: "warning", label: "Ağ koptu, sonuç belirsiz kaldı (istemci)", count: uncertain, samples: [] },
    ],
    problem_samples: samples.slice(0, 20),
    note: "Tutarlılık kontrolleri yalnız raporlar; hiçbir bakiye otomatik değiştirilmez. Beklenen sonuçlar (süresi dolmuş QR, bekleme süresi, kısa tur, kuyruğa alınan skor) hata sayılmaz.",
  };
}

// ---------------------------------------------------------------- RPC: api

const ENDPOINTS = [
  // endpoint, kind, günlük istek, hata oranı, zaman aşımı oranı, ort ms
  ["rest/profiles", "rest", 1480, 0.0012, 0.0008, 168],
  ["rpc/earn_stamp", "rpc", 172, 0.0035, 0.002, 410],
  ["rpc/get_active_campaigns", "rpc", 640, 0.004, 0.0062, 520],
  ["rpc/get_friends_feed", "rpc", 520, 0.0021, 0.0019, 690],
  ["rpc/generate_qr_token", "rpc", 910, 0.0024, 0.0006, 142],
  ["rpc/submit_game_score", "rpc", 188, 0.0026, 0.0011, 236],
  ["rpc/send_free_coffee_gift", "rpc", 4.5, 0.02, 0, 380],
  ["rest/blog_posts", "rest", 430, 0.0007, 0.0005, 190],
  ["rest/notifications", "rest", 380, 0.0005, 0.0003, 120],
  ["fn/redeem-qr", "fn", 21, 0.024, 0.009, 1240],
  ["fn/register-push", "fn", 96, 0.0042, 0.001, 520],
  ["auth/token?grant_type=refresh_token", "auth", 760, 0.0034, 0.0011, 230],
  ["storage/avatars", "storage", 6, 0.03, 0, 1830],
  ["realtime/friends:presence", "realtime", 310, 0.0135, 0, 95],
];
const BUCKETS = [100, 250, 500, 1000, 2500, 5000, 10000];
const bucket = (ms) => BUCKETS.find((b) => b >= ms) || 15000;
function apiStats(p) {
  const { days } = rangeOf(p);
  const tcells = trafficCells(days, p);
  const traffic = sum(tcells, (c) => c.active) / DAU;
  const rk = JSON.stringify(p);
  const r = R("api", rk);
  const rows = ENDPOINTS.map(([endpoint, kind, daily, er, tr, avg]) => {
    const requests = Math.round(daily * traffic * (0.93 + r() * 0.14));
    const errors = Math.floor(requests * er * (0.8 + r() * 0.5) + r());
    const timeouts = Math.min(errors, Math.floor(requests * tr * (0.8 + r() * 0.5) + r()));
    const a = pctl(avg, r, 0.08);
    return {
      endpoint, kind, requests, errors, timeouts,
      error_rate: requests ? round2((100 * errors) / requests) : null,
      avg_ms: a, p95_ms: bucket(a * 2.6), max_ms: Math.round(a * (6 + r() * 10)),
    };
  }).filter((x) => x.requests > 0);
  const tot = { requests: sum(rows, (x) => x.requests), errors: sum(rows, (x) => x.errors), timeouts: sum(rows, (x) => x.timeouts) };
  tot.error_rate = tot.requests ? round2((100 * tot.errors) / tot.requests) : null;
  tot.avg_ms = tot.requests ? Math.round(sum(rows, (x) => x.avg_ms * x.requests) / tot.requests) : null;
  tot.p95_ms = 1000;
  const kinds = ["rest", "rpc", "fn", "auth", "storage", "realtime"];
  const by_kind = kinds.map((k) => {
    const kr = rows.filter((x) => x.kind === k);
    const req = sum(kr, (x) => x.requests);
    const err = sum(kr, (x) => x.errors);
    return { kind: k, requests: req, errors: err, timeouts: sum(kr, (x) => x.timeouts), error_rate: req ? round2((100 * err) / req) : null };
  }).filter((k) => k.requests > 0).sort((a, b) => b.requests - a.requests);
  // Sorun kataloğundaki ağ / sunucu kategorileri
  const catMap = new Map();
  for (const iss of ISSUES.filter((i) => ["edge", "timeout", "auth", "db", "storage", "realtime", "qr"].includes(i.category) && issueMatches(i, p, { ignoreSeverity: true }))) {
    const row = issueRow(iss, days, p);
    if (!row.events) continue;
    const c = catMap.get(iss.category) || { category: iss.category, n: 0, installs: 0 };
    c.n += row.events;
    c.installs += row.installs;
    catMap.set(iss.category, c);
  }
  return {
    totals: tot,
    by_kind,
    error_categories: [...catMap.values()].sort((a, b) => b.n - a.n),
    failing: rows.filter((x) => x.errors > 0).sort((a, b) => b.errors - a.errors).slice(0, 10),
    slowest: rows.filter((x) => x.requests >= 5).sort((a, b) => b.avg_ms - a.avg_ms).slice(0, 10),
    endpoints: [...rows].sort((a, b) => b.requests - a.requests),
    note: "İstek sayıları ve gecikmeler uygulamadaki istemci ölçümüdür (oturum başına toplanır); sunucu tarafı hatalar ayrıca \"edge\" kategorisinde.",
  };
}

// ---------------------------------------------------------------- RPC: push

function pushStats(p) {
  const { days } = rangeOf(p);
  const rk = JSON.stringify(p);
  const pf = p.platform ? PLAT[p.platform] : 1;
  let sent = 0, failed = 0, recipients = 0, opened = 0;
  let schedSent = 0;
  for (const day of days) {
    const r = R("push", day);
    const campaigns = r() < 0.45 ? 1 : r() < 0.2 ? 2 : 0;
    const trans = Math.round(38 * (dau(day) / DAU) * pf);
    const recCamp = Math.round(campaigns * (1650 + r() * 300) * pf);
    sent += trans + campaigns;
    schedSent += campaigns;
    recipients += trans + recCamp;
    failed += Math.floor((trans + campaigns) * 0.009 + r());
    opened += Math.round(trans * 0.31 + recCamp * (0.07 + r() * 0.04));
  }
  const r = R("push2", rk);
  const last = days[days.length - 1];
  const e1 = Math.round(failed * 0.6);
  const e2 = Math.round(failed * 0.25);
  return {
    deliveries: { sent, provider_accepted: sent - failed, provider_failed: failed, recipients },
    scheduled: [
      { status: "sent", n: schedSent },
      { status: "pending", n: 3 },
      { status: "failed", n: days.length >= 4 ? 1 : 0 },
      { status: "cancelled", n: days.length >= 6 ? 1 : 0 },
    ].filter((s) => s.n > 0),
    opened,
    opened_legacy: Math.round(opened * 0.04),
    scheduled_failures: days.length >= 4
      ? [{ at: isoAt(timeIn(addDays(last, -3), r)), error: "OneSignal 400: Segment 'Öğrenciler - Samandağ' bulunamadı", fail_streak: 2 }]
      : [],
    delivery_errors: [
      { source: "onesignal", error: "All included players are not subscribed", n: e1 },
      { source: "send-push", error: "OneSignal 429: Rate limit exceeded (yeniden denendi)", n: e2 },
      { source: "onesignal", error: "invalid_aliases: external_id bulunamadı", n: failed - e1 - e2 },
    ].filter((e) => e.n > 0),
    note: "Sağlayıcının (OneSignal) mesajı kabul etmesi cihaza teslim anlamına gelmez; teslimat yalnız sağlayıcı istatistiği alınabildiğinde gösterilir.",
  };
}

// ---------------------------------------------------------------- RPC: devices

function devicesStats(p) {
  const { days } = rangeOf(p);
  const n = days.length;
  const tcells = trafficCells(days, p);
  const fcells = fatalCells(days, p);
  const errRows = ISSUES.filter((i) => issueMatches(i, p)).map((i) => ({ iss: i, cells: issueCells(i, days, p) }));
  const plats = ["android", "ios"].filter((pl) => !p.platform || pl === p.platform);
  const r = R("dev", JSON.stringify(p));

  // Model / OS: platform toplamlarını paylara göre dağıt
  const models = [];
  for (const pl of plats) {
    const act = activeOf(tcells, n, (c) => c.platform === pl);
    for (const m of modelShares(null, pl)) {
      if (p.model && m.model !== p.model) continue;
      if (p.brand && m.brand !== p.brand) continue;
      const share = p.model ? 1 : p.brand ? m.share / sum(modelShares(null, pl).filter((x) => x.brand === p.brand), (x) => x.share) : m.share;
      let events = 0, crashedEv = 0;
      for (const e of errRows) {
        const ms = modelShares(e.iss, pl).find((x) => x.model === m.model)?.share || 0;
        const pn = sum(e.cells.filter((c) => c.platform === pl), (c) => c.n);
        events += pn * (p.model ? 1 : ms);
      }
      for (const c of fcells.filter((c) => c.platform === pl)) crashedEv += c.n * (p.model ? 1 : modelShares(c.iss, pl).find((x) => x.model === m.model)?.share || 0) * c.iss.ipe;
      const active = Math.round(act * share);
      if (active > 0) models.push({ model: m.model, brand: m.brand, platform: pl, active, crashed: Math.min(active, Math.round(crashedEv + r() * 0.4)), events: Math.round(events) });
    }
  }
  models.sort((a, b) => b.active - a.active);

  const os = [];
  for (const pl of plats) {
    const act = activeOf(tcells, n, (c) => c.platform === pl);
    const evAll = sum(errRows.flatMap((e) => e.cells.filter((c) => c.platform === pl)), (c) => c.n);
    const crAll = crashedOf(fcells, (c) => c.platform === pl);
    for (const o of osShares(pl)) {
      if (p.os && o.os !== p.os) continue;
      const share = p.os ? 1 : o.w;
      const active = Math.round(act * share);
      if (active > 0) os.push({ platform: pl, os: o.os, active, crashed: Math.min(active, Math.round(crAll * share + r() * 0.3)), events: Math.round(evAll * share) });
    }
  }
  os.sort((a, b) => b.active - a.active);

  const builds = [];
  for (const pl of plats) {
    for (const v of VERSIONS) {
      const a = activeOf(tcells, n, (c) => c.platform === pl && c.version === v);
      if (!a) continue;
      const cr = Math.min(a, crashedOf(fcells, (c) => c.platform === pl && c.version === v));
      builds.push({ platform: pl, version: v, build: BUILDS[pl][v], active: a, crashed: cr, crash_free: crashFree(a, cr), sample_ok: a >= MIN_SAMPLE });
    }
  }
  builds.sort((a, b) => (a.version < b.version ? 1 : a.version > b.version ? -1 : a.platform < b.platform ? -1 : 1));

  const updates = [];
  for (const u of UPDATES) {
    const uc = tcells.filter((c) => c.version === u.version && c.ago <= u.ago).map((c) => ({ ...c, active: c.active * (updShares(c.version, c.ago)[u.id] || 0) }));
    const a = Math.round(uniq(sum(uc, (c) => c.active), n));
    if (!a) continue;
    const fc = fcells.filter((c) => c.version === u.version && c.ago <= u.ago).map((c) => ({ ...c, n: Math.round(c.n * (updShares(c.version, c.ago)[u.id] || 0)) }));
    const cr = Math.min(a, crashedOf(fc));
    const lastDay = uc.filter((c) => c.active > 0).map((c) => c.day).sort().pop();
    updates.push({ update_id: u.id, version: u.version, message: u.msg, active: a, crashed: cr, last_seen: lastDay === todayKey() ? isoAt(Date.now() - 3 * 60e3) : isoAt(dayStart(lastDay) + 22 * 3600e3), crash_free: crashFree(a, cr), sample_ok: a >= MIN_SAMPLE });
  }

  // Son 90 gün sürüm geçmişi (yalnız platform filtresi)
  const hp = p.platform ? { platform: p.platform } : {};
  const HIST = [
    { version: "2.4.1", first: 11, last: 0 },
    { version: "2.4.0", first: 40, last: 0 },
    { version: "2.3.8", first: 74, last: 0 },
    { version: "2.3.7", first: 90, last: 66, cf: 99.12 },
    { version: "2.3.6", first: 90, last: 79, cf: 98.84 },
  ];
  const version_history = HIST.map((h) => {
    let act, cr;
    if (!h.cf) {
      const hd = [];
      for (let a = Math.min(90, h.first); a >= h.last; a--) hd.push(addDays(todayKey(), -a));
      const tc = trafficCells(hd, hp).filter((c) => c.version === h.version);
      act = Math.round(sum(tc, (c) => c.active));
      const fc = fatalCells(hd, hp).filter((c) => c.version === h.version);
      cr = Math.round(sum(fc, (c) => c.n) * 0.93);
    } else {
      act = Math.round((h.first - h.last + 1) * 140 * (p.platform ? PLAT[p.platform] : 1));
      cr = Math.round((act * (100 - h.cf)) / 100);
    }
    return { version: h.version, active_installs_days: act, crashed_installs_days: cr, first_day: addDays(todayKey(), -h.first), last_day: addDays(todayKey(), -h.last), crash_free: crashFree(act, cr) };
  }).filter((h) => h.active_installs_days > 0);

  return { models: models.slice(0, 15), os, builds, updates, version_history };
}

// ---------------------------------------------------------------- RPC: filter options

function filterOptions() {
  return {
    platforms: ["android", "ios"],
    versions: [...VERSIONS],
    categories: [...new Set(ISSUES.map((i) => i.category))],
    models: MODELS.map((m) => m.model),
    brands: [...new Set(MODELS.map((m) => m.brand))],
    os: [...new Set(OS.map((o) => o.os))],
    builds: [...new Set(Object.values(BUILDS).flatMap((b) => Object.values(b)))],
    updates: UPDATES.map((u) => u.id),
    modules: [...new Set(ISSUES.map((i) => i.module))],
  };
}

// ---------------------------------------------------------------- uyarılar

const RULES = [
  ["crash_free_low", "Crash-free oranı düştü", "Son pencerede çökme yaşamayan aktif cihaz oranı eşiğin altında.", "crash_free", "%", 99, 1440, 30, 720, "critical"],
  ["version_regression", "Yeni sürümde regresyon", "En yeni sürümün crash-free oranı bir önceki sürümden eşik kadar (puan) düşük.", "version_drop", "puan", 1.5, 4320, 30, 1440, "critical"],
  ["qr_failure_rate", "QR işlemlerinde başarısızlık arttı", "QR damga / ücretsiz / doğum günü işlemlerinde başarısız + belirsiz oranı.", "qr_fail_rate", "%", 10, 60, 10, 120, "critical"],
  ["free_coffee_errors", "Ücretsiz pizza kullanımı hata veriyor", "Ücretsiz pizza / hediye işlemlerinde başarısız + belirsiz sayısı.", "free_errors", "adet", 3, 60, 0, 120, "critical"],
  ["loyalty_inconsistency", "Sadakat tutarsızlığı", "QR okutuldu ama damga/kullanım kaydı eksik ya da hediye hareketi eşleşmiyor (son 24 saat).", "loyalty_gaps", "adet", 1, 1440, 0, 720, "critical"],
  ["edge_errors", "Edge Function hataları arttı", "Sunucu fonksiyonu hataları (istemci + sunucu kaydı).", "edge_errors", "adet", 5, 30, 0, 120, "warning"],
  ["api_error_rate", "API hata oranı yükseldi", "Uygulamanın Supabase isteklerinde hata oranı.", "api_error_rate", "%", 10, 60, 200, 120, "warning"],
  ["game_crash_spike", "Oyunda yoğun çökme", "Bir oyunda pencere içinde ölümcül hata / beklenmedik kapanma (en az 3 cihaz).", "game_crashes", "adet", 5, 60, 3, 360, "critical"],
  ["new_critical_issue", "Yeni kritik sorun", "İlk kez görülen ya da tekrar ortaya çıkan kritik hata grubu.", "new_critical", "adet", 1, 15, 0, 1440, "critical"],
  ["cleanup_failed", "Log temizliği çalışmadı", "Gece temizlik işi son 26 saatte başarıyla tamamlanmadı.", "cleanup_age", "saat", 26, 0, 0, 720, "warning"],
].map(([key, label, description, metric, unit, threshold, window_minutes, min_sample, cooldown_minutes, severity], i) => ({
  key, label, description, metric, unit, threshold, window_minutes, min_sample, cooldown_minutes, severity,
  enabled: key !== "api_error_rate",
  notify_push: !["cleanup_failed", "api_error_rate"].includes(key),
  updated_at: isoAt(Date.now() - (12 + i * 3) * DAY - i * 3600e3),
}));

const H = 3600e3;
const ALERTS = (() => {
  const ra = R("alerts");
  const mk = ({ rule, dk, ...o }) => ({
    id: uuidFrom(ra),
    rule_key: rule,
    severity: RULES.find((r) => r.key === rule).severity,
    threshold: RULES.find((r) => r.key === rule).threshold,
    trigger_count: 1,
    notified_at: null,
    acknowledged_at: null,
    resolved_at: null,
    details: {},
    ...o,
    dedupe_key: `${rule}:${dk || ""}`,
  });
  const ago = (h) => isoAt(Date.now() - h * H);
  const L = [
    mk({ rule: "new_critical_issue", dk: "2233", status: "open", title: "Yeni kritik sorun: RangeError — Kutu Dengesi", message: "İlk kez 2.4.1 (OTA b7e3c1a9) ile görüldü; 3 cihazda oyun sırasında çökme.", value: 1, opened_at: ago(58), last_triggered_at: ago(58), notified_at: ago(58), details: { group_id: 2233 } }),
    mk({ rule: "edge_errors", dk: "redeem-qr", status: "open", title: "Edge Function hataları arttı: redeem-qr", message: "Son 30 dakikada 7 hata (502 Bad Gateway). Ücretsiz pizza kullanımında gecikme olabilir.", value: 7, opened_at: ago(5.2), last_triggered_at: ago(1.4), notified_at: ago(5.2), trigger_count: 3, details: { function: "redeem-qr" } }),
    mk({ rule: "new_critical_issue", dk: "2142", status: "open", title: "Tekrar ortaya çıkan sorun: redeem-qr 502", message: "2.4.0'da çözüldü olarak işaretlenmişti; son 4 günde yeniden görülüyor.", value: 1, opened_at: ago(4 * 24 + 2), last_triggered_at: ago(4 * 24 + 2), notified_at: ago(4 * 24 + 2), details: { group_id: 2142 } }),
    mk({ rule: "game_crash_spike", dk: "blast", status: "acknowledged", title: "Oyunda yoğun çökme: Malzeme Patlaması", message: "Son 60 dakikada 5 çökme (4 cihaz) — çoğu 4 GB RAM'li cihaz.", value: 5, opened_at: ago(30), last_triggered_at: ago(29), notified_at: ago(30), acknowledged_at: ago(27), trigger_count: 2, details: { game: "blast" } }),
    mk({ rule: "free_coffee_errors", status: "acknowledged", title: "Ücretsiz pizza kullanımı hata veriyor", message: "Son 1 saatte 4 başarısız / belirsiz ücretsiz pizza işlemi.", value: 4, opened_at: ago(76), last_triggered_at: ago(75), notified_at: ago(76), acknowledged_at: ago(74) }),
    mk({ rule: "crash_free_low", status: "resolved", title: "Crash-free oranı %98,9'a düştü", message: "Son 24 saatte 412 aktif cihazdan 5'i çöktü (2.4.1 ilk yayın günü).", value: 98.9, opened_at: ago(10 * 24 + 4), last_triggered_at: ago(10 * 24 + 4), notified_at: ago(10 * 24 + 4), acknowledged_at: ago(10 * 24 + 3), resolved_at: ago(9 * 24 + 6) }),
    mk({ rule: "qr_failure_rate", status: "resolved", title: "QR işlemlerinde başarısızlık %12", message: "Şube Wi-Fi kesintisi sırasında 1 saat içinde 25 QR işleminden 3'ü belirsiz kaldı.", value: 12, opened_at: ago(6 * 24 + 9), last_triggered_at: ago(6 * 24 + 9), notified_at: ago(6 * 24 + 9), resolved_at: ago(6 * 24 + 7) }),
    mk({ rule: "loyalty_inconsistency", status: "resolved", title: "Sadakat tutarsızlığı: 1 okutmaya 2 damga", message: "Çift dokunma şüphesi; kayıt elle düzeltildi.", value: 1, opened_at: ago(8 * 24 + 1), last_triggered_at: ago(8 * 24 + 1), notified_at: ago(8 * 24 + 1), acknowledged_at: ago(8 * 24), resolved_at: ago(7 * 24 + 20) }),
    mk({ rule: "edge_errors", dk: "register-push", status: "resolved", title: "Edge Function hataları arttı: register-push", message: "OneSignal API 503 yanıtları (sağlayıcı kesintisi, 40 dk).", value: 9, opened_at: ago(12 * 24 + 5), last_triggered_at: ago(12 * 24 + 4), notified_at: ago(12 * 24 + 5), trigger_count: 2, resolved_at: ago(12 * 24 + 3) }),
    mk({ rule: "new_critical_issue", dk: "2201", status: "resolved", title: "Yeni kritik sorun: ANR — Mayor Dostları listesi", message: "Android'de 5 sn'den uzun donma; inceleme başlatıldı.", value: 1, opened_at: ago(22 * 24), last_triggered_at: ago(22 * 24), notified_at: ago(22 * 24), acknowledged_at: ago(22 * 24 - 2), resolved_at: ago(21 * 24) }),
    mk({ rule: "version_regression", status: "resolved", title: "Yeni sürümde regresyon: 2.4.0", message: "2.4.0 crash-free %98,7 (önceki 2.3.8: %99,6). Watchdog düzeltmesiyle toparlandı.", value: 1.6, opened_at: ago(38 * 24), last_triggered_at: ago(38 * 24), notified_at: ago(38 * 24), acknowledged_at: ago(38 * 24 - 1), resolved_at: ago(35 * 24) }),
    mk({ rule: "game_crash_spike", dk: "catch", status: "resolved", title: "Oyunda yoğun çökme: Pizza Yakala", message: "Skor gönderiminde tekrar eden çökme — 2.4.0 OTA ile giderildi.", value: 6, opened_at: ago(27 * 24), last_triggered_at: ago(27 * 24 - 1), notified_at: ago(27 * 24), trigger_count: 2, resolved_at: ago(26 * 24) }),
    mk({ rule: "cleanup_failed", status: "resolved", title: "Log temizliği 31 saattir çalışmadı", message: "pg_cron işi zaman aşımına uğradı; elle yeniden çalıştırıldı.", value: 31, opened_at: ago(45 * 24), last_triggered_at: ago(45 * 24), resolved_at: ago(44 * 24 + 18) }),
  ];
  return L;
})();
const statusOrder = { open: 0, acknowledged: 1, resolved: 2 };

function alertsList({ p_status = null, p_limit = 50, p_offset = 0 }) {
  const rows = ALERTS.filter((a) => !p_status || a.status === p_status).sort(
    (a, b) => statusOrder[a.status] - statusOrder[b.status] || (a.last_triggered_at < b.last_triggered_at ? 1 : -1),
  );
  return { total: rows.length, rows: rows.slice(p_offset, p_offset + p_limit) };
}
function alertUpdate({ p_id, p_status }, ctx) {
  const a = ALERTS.find((x) => x.id === p_id);
  if (!a) throw new ctx.MockError("Uyarı bulunamadı");
  if (!["acknowledged", "resolved", "open"].includes(p_status)) throw new ctx.MockError("Geçersiz durum");
  const now = new Date().toISOString();
  a.status = p_status;
  if (p_status === "acknowledged") a.acknowledged_at = now;
  if (p_status === "resolved") a.resolved_at = now;
  return a;
}
function ruleUpdate({ p_key, p_patch = {} }, ctx) {
  const r = RULES.find((x) => x.key === p_key);
  if (!r) throw new ctx.MockError("Kural bulunamadı");
  for (const [k, v] of Object.entries(p_patch)) {
    if (["threshold", "window_minutes", "min_sample", "cooldown_minutes"].includes(k)) {
      if (v != null && !Number.isFinite(Number(v))) throw new ctx.MockError(`Geçersiz değer: ${k}`);
      if (v != null && Number(v) < 0) throw new ctx.MockError("Değer negatif olamaz");
      r[k] = v == null ? null : Number(v);
    } else if (k === "severity") {
      if (!["critical", "warning"].includes(v)) throw new ctx.MockError("Geçersiz önem");
      r.severity = v;
    } else if (k === "enabled" || k === "notify_push") r[k] = !!v;
  }
  r.updated_at = new Date().toISOString();
  return r;
}

// ---------------------------------------------------------------- export

function exportAll({ p = {} }) {
  const from = p.from || isoAt(Date.now() - 2 * DAY);
  const to = p.to || isoAt(Date.now());
  const rp = { from, to };
  const { days } = rangeOf(rp);
  const problems = ISSUES.map((i) => ({ i, row: issueRow(i, days, rp) }))
    .filter((x) => x.row.events > 0 && x.i.severity !== "warning")
    .map(({ i, row }) => {
      const d = issueDetail({ p_id: i.id, p_events: 40 });
      d.events = d.events.filter((e) => e.occurred_at >= from).map(({ user_id, ...e }) => ({ ...e, user_ref: user_id ? hash(user_id).toString(16) : null }));
      return { ...d, in_range: stripCells(row) };
    });
  const warnings = ISSUES.filter((i) => i.severity === "warning").map((i) => stripCells(issueRow(i, days, { ...rp, severity: "warning" })));
  const perfEvents = [];
  const pr = R("exp-perf", from, to);
  const tc = trafficCells(days, rp);
  const nPerf = Math.round(sum(tc, (c) => c.active) * 2.3 * 0.6);
  for (let k = 0; k < Math.min(nPerf, 1500); k++) {
    const pl = pr() < 0.57 ? "android" : "ios";
    const sc = SCREENS[Math.floor(pr() * SCREENS.length)];
    perfEvents.push({ at: isoAt(Date.parse(from) + pr() * (Date.parse(to) - Date.parse(from))), kind: "screen", name: sc[0], value_ms: Math.round(sc[1] * (0.6 + pr() * 1.4)), platform: pl, app_version: pickWeighted(pr, VERSIONS, (v) => verShare(v, 1)) });
  }
  const problemEvents = sum(problems, (x) => x.events.length);
  return {
    meta: {
      app: "Mayor Cafe in Pizza (iOS / Android)",
      generated_at: new Date().toISOString(),
      from, to,
      counts: { problems: problems.length, problem_events: problemEvents, warnings: warnings.length, performance_events: perfEvents.length },
      guide: {
        what: "Mayor Cafe in Pizza mobil uygulamasının (Expo / React Native, Hermes) gerçek sorunları ve panel özetleri.",
        read: "problems[]: her sorun grup + son olaylar (teşhis, iz kaydı, bağlam). panels: ekrandaki özetler. raw: ham ölçümler.",
        ask: "En kritik 3 sorunun kök nedenini ve düzeltmesini öner.",
      },
    },
    problems,
    panels: { overview: overview(rp), perf: perf(rp), games: games(rp), ops: ops(rp), api: apiStats(rp), push: pushStats(rp), devices: devicesStats(rp) },
    raw: {
      warnings,
      performance_events: perfEvents,
      op_problems: ops(rp).problem_samples,
      installs_daily: days.map((d) => ({ day: d, active: Math.round(dau(d)) })),
      daily_stats: overview(rp).trend,
      alerts: ALERTS,
      alert_rules: RULES,
      cleanup_runs: [0, 1, 2].map((k) => ({ started_at: isoAt(dayStart(addDays(todayKey(), -k)) + 3.5 * H), ok: true, deleted: 14000 + (hash(String(k)) % 6000) })),
    },
  };
}

// ---------------------------------------------------------------- edge: AI + symbolicate

const AI_SPECIFIC = {
  2187: {
    summary: "QR Kart ekranı, OTA güncellemesinden sonraki ilk açılışta sadakat anlık görüntüsü (profil + damga sayısı) henüz önbellekte yokken çiziliyor. StampProgress bileşeni `profile.stamps` alanına korumasız eriştiği için Hermes TypeError fırlatıyor ve hata sınırı olmadığından uygulama kapanıyor.",
    severity: { level: "Yüksek", reason: "Ölümcül; uygulamanın en sık kullanılan ekranında, yalnız 2.4.1 kullanıcılarında." },
    root_causes: [
      "useLoyaltySnapshot ilk render'da `undefined` dönüyor; 2.4.1'de önbellek anahtarı değiştiği için eski önbellek okunmuyor.",
      "StampProgress, ebeveyn ekrandaki yükleniyor kontrolünden önce render ediliyor (Suspense sınırı yok).",
      "QR Kart ekranında ErrorBoundary olmadığından render hatası tüm uygulamayı düşürüyor.",
    ],
    files: ["src/screens/qr/components/StampProgress.tsx:38", "src/features/loyalty/useLoyaltySnapshot.ts:54", "src/screens/qr/QRCardScreen.tsx:112"],
    fixes: [
      "StampProgress içinde `const stamps = profile?.stamps ?? 0;` kullan ve profil yoksa iskelet göster.",
      "useLoyaltySnapshot'ta eski önbellek anahtarını (v2) bir kez okuyup yeni anahtara taşı.",
      "QR Kart ekranını ErrorBoundary ile sar; hata durumunda 'Yeniden dene' butonu göster.",
      "Düzeltmeyi OTA ile 2.4.1 kanalına yayınla; native değişiklik gerekmiyor.",
    ],
  },
  2142: {
    summary: "redeem-qr Edge Function'ı soğuk başlangıçta veritabanı bağlantısı kurarken 8 sn'yi aşıyor ve ağ geçidi 502 döndürüyor. İşlem sunucu tarafında çoğunlukla tamamlandığından kullanıcı ikinci denemede 'hak yetersiz' görebiliyor.",
    severity: { level: "Orta", reason: "Ölümcül değil ama ücretsiz pizza kullanımı (gelir/memnuniyet) doğrudan etkileniyor; tekrar ortaya çıktı." },
    root_causes: [
      "Fonksiyon her çağrıda yeni Postgres istemcisi oluşturuyor (pooler yerine doğrudan bağlantı).",
      "2.4.0'daki önbellekli bağlantı düzeltmesi, son deploy'da `deno.json` güncellenirken geri alınmış görünüyor.",
      "İstemci 502'yi kesin hata sayıyor; işlem kimliği (idempotency) ile durum sorgulanmıyor.",
    ],
    files: ["supabase/functions/redeem-qr/index.ts", "src/features/loyalty/api.ts:141", "src/screens/qr/useRedeemFlow.ts:77"],
    fixes: [
      "redeem-qr'da bağlantıyı modül düzeyinde (Supavisor transaction modu, 6543) tek sefer oluştur.",
      "İstemcide `op_id` gönder; 502/zaman aşımında aynı op_id ile durum sorgula, ikinci kez düşme.",
      "Deploy sonrası duman testi: redeem-qr soğuk başlangıç süresi < 2 sn.",
    ],
  },
  2179: {
    summary: "Android'de Malzeme Patlaması oyunu açıkken uygulama arka plana alınıp geri getirildiğinde Skia görünümü (RNSkView) yeniden oluşturulmadan redraw isteniyor ve native katmanda geçersiz bellek erişimi (SIGSEGV) oluşuyor.",
    severity: { level: "Yüksek", reason: "Native çökme; JS tarafında yakalanamıyor, düşük bellekli Android cihazlarda yoğun." },
    root_causes: [
      "Arka plana geçişte sistem GL yüzeyini serbest bırakıyor; oyun döngüsü (useFrameCallback) durdurulmuyor.",
      "@shopify/react-native-skia 1.10'daki bilinen yüzey yeniden oluşturma hatası.",
    ],
    files: ["src/games/blast/BlastGame.tsx", "src/games/shared/useGameLoop.ts", "package.json (@shopify/react-native-skia)"],
    fixes: [
      "AppState 'background' olduğunda oyun döngüsünü durdur ve Canvas'ı unmount et; 'active' dönüşünde yeniden kur.",
      "@shopify/react-native-skia'yı 1.12.x'e yükselt (native değişiklik — mağaza sürümü 2.4.2 gerekir).",
    ],
  },
};
function aiFor(iss) {
  const s = AI_SPECIFIC[iss.id];
  const files = (iss.frames || []).filter((f) => f[1].startsWith("src/")).map((f) => `${f[1]}:${f[2]}`);
  return {
    summary: s?.summary || `${iss.screen} ekranında görülen "${iss.title}" sorunu: ${iss.neden}`,
    severity: s?.severity || {
      level: iss.severity === "critical" ? "Yüksek" : iss.severity === "error" ? "Orta" : "Düşük",
      reason: iss.fatal ? "Ölümcül — kullanıcı oturumu kapanıyor." : "Ölümcül değil; kullanıcı akışı kısmen etkileniyor.",
    },
    root_causes: s?.root_causes || [iss.neden, `Olaylar ağırlıkla ${iss.platforms.map((x) => (x === "ios" ? "iOS" : "Android")).join(" ve ")} tarafında, ${Object.keys(iss.vw).join(" / ")} sürümlerinde.`],
    files: s?.files || (files.length ? files : [`${iss.module} modülü (native rapor — JS kaynak konumu yok)`]),
    fixes: s?.fixes || [iss.eylem, "Düzeltmeden sonra 48 saat bu sorunun olay sayısını izle; sıfırlanırsa 'Çözüldü' olarak işaretle."],
    disclaimer: "Yapay zekâ önerisidir; olay kayıtları ve yığından çıkarılmıştır. Değişiklik yapmadan önce kodda doğrulayın.",
    model: "claude",
    events_used: 20,
  };
}
// Önceden analiz edilmiş iki sorun (panel açılışında dolu görünsün)
for (const id of [2187, 2142]) {
  const st = STATE.get(id);
  st.ai_analysis = aiFor(ISSUE_BY_ID.get(id));
  st.ai_analyzed_at = isoAt(Date.now() - (id === 2187 ? 26 : 50) * H);
}

function aiFn(body, ctx) {
  const iss = ISSUE_BY_ID.get(Number(body?.group_id));
  if (!iss) throw new ctx.MockError("Sorun bulunamadı");
  const st = STATE.get(iss.id);
  if (st.ai_analysis && !body.force) return { analysis: st.ai_analysis, analyzed_at: st.ai_analyzed_at, cached: true };
  st.ai_analysis = aiFor(iss);
  st.ai_analyzed_at = new Date().toISOString();
  return { analysis: st.ai_analysis, analyzed_at: st.ai_analyzed_at, cached: false };
}

function symbolicateFn(body, ctx) {
  const iss = ISSUE_BY_ID.get(Number(body?.group_id));
  if (!iss) throw new ctx.MockError("Sorun bulunamadı");
  if (!iss.frames?.length) {
    return { available: false, reason: "Bu sorun native rapordan geliyor; JS kaynak haritası uygulanamaz (native semboller için dSYM / mapping.txt gerekir)." };
  }
  const frames = iss.frames.map(([fn, file, line, column]) => ({ fn, file, line, column }));
  const st = STATE.get(iss.id);
  st.symbolicated = { frames };
  st.symbolicated_at = new Date().toISOString();
  return { available: true, frames, version: VERSIONS.find((v) => iss.vw[v]), bundle: "index.android.bundle.map" };
}

// ---------------------------------------------------------------- dışa

export default {
  tables: {},
  rpc: {
    app_health_overview: ({ p }) => overview(p || {}),
    app_health_issues: (args) => issues(args || {}),
    app_health_issue: (args) => issueDetail(args || {}),
    app_health_set_status: (args, ctx) => setStatus(args || {}, ctx),
    app_health_perf: ({ p }) => perf(p || {}),
    app_health_games: ({ p }) => games(p || {}),
    app_health_ops: ({ p }) => ops(p || {}),
    app_health_api: ({ p }) => apiStats(p || {}),
    app_health_push: ({ p }) => pushStats(p || {}),
    app_health_devices: ({ p }) => devicesStats(p || {}),
    app_health_filter_options: () => filterOptions(),
    app_health_alerts_list: (args) => alertsList(args || {}),
    app_health_alert_update: (args, ctx) => alertUpdate(args || {}, ctx),
    app_health_alert_rules: () => [...RULES].sort((a, b) => (a.severity === b.severity ? (a.key < b.key ? -1 : 1) : a.severity < b.severity ? -1 : 1)),
    app_health_alert_rule_update: (args, ctx) => ruleUpdate(args || {}, ctx),
    app_health_export: (args) => exportAll(args || {}),
  },
  functions: {
    "app-health-ai": (body, ctx) => aiFn(body || {}, ctx),
    "app-health-symbolicate": (body, ctx) => symbolicateFn(body || {}, ctx),
  },
};

