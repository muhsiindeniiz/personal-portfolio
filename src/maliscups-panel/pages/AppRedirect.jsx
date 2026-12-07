// =============================================================================
// AppRedirect — "/indir" akıllı indirme bağlantısı
// =============================================================================
// TEK LİNK, DOĞRU MAĞAZA. Bu sayfayı açan kişinin cihazına bakıp otomatik
// yönlendirir: iOS → App Store, Android → Play Store, masaüstü → iki buton.
//
// NEDEN GEREKLİ: Şimdiye kadar QR/paylaşım linkleri, PAYLAŞAN kişinin
// platformuna göre üretiliyordu (config/share.js). Yani bir iPhone kullanıcısı
// davetini paylaştığında Android'deki arkadaşı App Store'a düşüyordu. Tek bir
// "/indir" adresi bu sorunu kökten çözer — afiş, kartvizit, Instagram bio,
// masa QR'ı gibi her yerde AYNI link kullanılabilir.
//
// GİRİŞ GEREKTİRMEZ: App.jsx içinde auth kontrolünden ÖNCE ele alınır
// (/qr-ekran ile aynı desen) — müşteriler admin paneline giriş yapamaz.
//
// SEO/ÖNİZLEME NOTU: Bu bir SPA olduğu için WhatsApp/Instagram önizlemesi
// index.html'deki meta etiketlerini gösterir. Zengin önizleme istenirse
// sunucu tarafı meta gerekir (Vercel edge function) — ayrı iş.
// -----------------------------------------------------------------------------

import { useEffect, useRef, useState } from "react";
import { BASE_URL } from "../lib/base";

// Mağaza bağlantıları — mobil uygulamadaki config/stores.js ile AYNI değerler.
// Burada tekrar tanımlı çünkü kasa-web ayrı bir Vite projesi (RN kodunu
// import edemez). Uygulama kimlikleri değişirse İKİ dosya da güncellenmeli.
// Demo: mağaza araması (gerçek uygulama kimlikleri yayında güncellenir).
const APP_STORE_URL = "https://apps.apple.com/tr/search?term=maliscups";
const PLAY_STORE_URL = "https://play.google.com/store/search?q=maliscups&c=apps";

// Yönlendirmeden önceki kısa bekleme: kullanıcı "Mali'scups" markasını görsün,
// boş beyaz ekrandan mağazaya ışınlanmış hissetmesin. Çok uzun tutulmamalı —
// sürtünme dönüşümü düşürür.
const REDIRECT_DELAY_MS = 900;

// Cihaz tespiti. Not: iPadOS 13+ kendini "MacIntel" olarak tanıtır; dokunmatik
// nokta sayısına bakarak gerçek Mac'ten ayırıyoruz (yaygın ve güvenilir yöntem).
function detectPlatform() {
  if (typeof navigator === "undefined") return "desktop";

  const ua = navigator.userAgent || navigator.vendor || "";
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1);

  if (isIOS) return "ios";
  if (/android/i.test(ua)) return "android";
  return "desktop";
}

// --- Mağaza logoları (inline SVG) --------------------------------------------
// EMOJİ KULLANILMIYOR: Apple logosu () yalnızca Apple cihazlarında bir font
// karakteri olarak var; Android ve Windows'ta boş kutu (tofu) olarak görünür.
// Play Store'un da emoji karşılığı yok. İkisi de resmî vektör çizimleriyle
// gömüldü — her cihazda aynı, keskin ve dosya bağımlılığı olmadan görünür.

function AppleLogo({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.05 12.53c-.02-2.2 1.8-3.26 1.88-3.31-1.02-1.5-2.62-1.7-3.19-1.72-1.36-.14-2.65.8-3.34.8-.69 0-1.75-.78-2.87-.76-1.48.02-2.84.86-3.6 2.18-1.53 2.66-.39 6.6 1.1 8.76.73 1.06 1.6 2.25 2.74 2.2 1.1-.04 1.52-.71 2.85-.71 1.33 0 1.7.71 2.87.69 1.18-.02 1.93-1.08 2.65-2.14.83-1.23 1.18-2.42 1.2-2.48-.03-.01-2.3-.88-2.32-3.5zM14.88 5.9c.6-.74 1.01-1.75.9-2.77-.87.04-1.93.58-2.56 1.31-.56.65-1.05 1.69-.92 2.68.97.08 1.96-.49 2.58-1.22z" />
    </svg>
  );
}

// Google Play'in dört renkli üçgeni — resmî marka renkleriyle.
function PlayLogo({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3.6 1.85a1 1 0 0 0-.35.77v18.76a1 1 0 0 0 .35.77l.1.06 10.5-10.15v-.24L3.7 1.79l-.1.06z" fill="#00D2FF" />
      <path d="M17.7 15.66l-3.5-3.4v-.24l3.5-3.4.08.05 4.15 2.3c1.19.66 1.19 1.74 0 2.4l-4.15 2.3-.08-.01z" fill="#FFCE00" />
      <path d="M17.78 15.6L14.2 12.14 3.6 22.38c.39.4 1.04.45 1.77.05l12.41-6.83" fill="#FF3A44" />
      <path d="M17.78 8.67L5.37 1.85c-.73-.4-1.38-.35-1.77.05L14.2 12.14l3.58-3.47z" fill="#00E676" />
    </svg>
  );
}

export default function AppRedirect() {
  const [platform, setPlatform] = useState(null);
  const [redirecting, setRedirecting] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    const p = detectPlatform();
    setPlatform(p);

    // Masaüstünde otomatik yönlendirme YOK — kullanıcı hangi mağazayı
    // istediğini kendisi seçsin (bilgisayarda mağaza açmak anlamsız olabilir,
    // ama QR göstermek yerine iki net buton sunmak daha dürüst).
    if (p === "desktop") return undefined;

    setRedirecting(true);
    const url = p === "ios" ? APP_STORE_URL : PLAY_STORE_URL;

    timerRef.current = setTimeout(() => {
      // replace(): geri tuşuna basınca bu ara sayfaya dönüp tekrar
      // yönlendirilmesin (sonsuz döngü hissi vermesin).
      window.location.replace(url);
    }, REDIRECT_DELAY_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const openStore = (url) => {
    window.location.href = url;
  };

  return (
    <div style={S.page}>
      {/* Zeminde yumuşak marka ışıması — kart havada duruyormuş hissi verir */}
      <div style={S.glowTop} />
      <div style={S.glowBottom} />

      <div style={S.card}>
        {/* MARKA LOGOSU — yuvarlak Mali'scups logosu marka adını
            içeriyor, bu yüzden ayrı bir <h1> başlık YOK. Tekrar eden metin
            kartı kalabalıklaştırır ve logonun etkisini zayıflatır. */}
        <img
          src={`${BASE_URL}assets/malis-logo.png`}
          alt="Mali'scups Coffee"
          style={S.logo}
          // Kare yuvarlak logo — yüklenmeden önce yer ayrılır,
          // sayfa oturunca içerik zıplamaz (layout shift yok).
          width={120}
          height={120}
        />

        {/* ⚠️ SAYI YAZILMAZ — SAYFA KENDİ KENDİYLE ÇELİŞİYORDU.
            Bu iki satır ayrı ayrı güncellenmişti: başlık "11. kahven bizden"
            (yeni sistem) derken rozet "5. kahve bedava" (eski sistem) diyordu.
            Sayfa herkese açık ve OTURUMSUZ, yani eşiği (5/10) sunucudan
            okuyacak güvenilir bir bağlam yok — ayrıca eşik panelden
            değiştiğinde bu metni kimse güncellemeyecek. Eşikten bağımsız
            ifade her iki sistemde de doğru kalır. */}
        <p style={S.subtitle}>
          Her kahvende rozet topla,
          <br />
          <strong style={S.subtitleStrong}>kartın dolunca kahven bizden.</strong>
        </p>

        {/* Değer önerisi rozetleri — indirme sebebini tek bakışta anlatır */}
        <div style={S.perks}>
          <Perk icon="🎁" label="Bedava kahve" />
          <Perk icon="🔮" label="Ücretsiz fal" />
          <Perk icon="🎮" label="Oyunlar" />
        </div>

        <div style={S.divider} />

        {/* Durum: yönlendiriliyor / seçim bekleniyor */}
        {redirecting ? (
          <div style={S.statusBox}>
            <div style={S.spinner} />
            <span style={S.statusInline}>
              {platform === "ios" ? "App Store" : "Google Play"}'a
              yönlendiriliyorsun...
            </span>
          </div>
        ) : (
          <p style={S.statusText}>Uygulamayı indirmek için mağazanı seç</p>
        )}

        {/* Butonlar — yönlendirme çalışmazsa (pop-up engeli, eski tarayıcı)
            kullanıcı elle devam edebilsin. Mobilde de gösterilir: yönlendirme
            başarısız olduğunda sayfa ölü kalmasın. */}
        <div style={S.buttons}>
          {(platform === "ios" || platform === "desktop") && (
            <StoreButton
              onClick={() => openStore(APP_STORE_URL)}
              logo={<AppleLogo size={28} />}
              small="App Store'dan"
              big="İNDİR"
            />
          )}

          {(platform === "android" || platform === "desktop") && (
            <StoreButton
              onClick={() => openStore(PLAY_STORE_URL)}
              logo={<PlayLogo size={26} />}
              small="Google Play'den"
              big="İNDİR"
            />
          )}
        </div>

        {redirecting && (
          <p style={S.hint}>
            Otomatik açılmadıysa yukarıdaki butona dokun.
          </p>
        )}
      </div>
    </div>
  );
}

// --- Değer önerisi rozeti -----------------------------------------------------
// "Neden indireyim?" sorusunun cevabı. İndirme sayfalarında dönüşümü en çok
// artıran şey, mağazaya gitmeden ÖNCE somut faydayı görmektir.
function Perk({ icon, label }) {
  return (
    <div style={S.perk}>
      <span style={S.perkIcon}>{icon}</span>
      <span style={S.perkLabel}>{label}</span>
    </div>
  );
}

// --- Mağaza butonu ------------------------------------------------------------
// Resmî App Store / Google Play rozetlerinin düzenini izler: solda logo, sağda
// iki satır metin ("... 'dan" üstte küçük, "İNDİR" altta büyük). Kullanıcılar
// bu düzeni tanır — tanıdıklık tıklama oranını artırır.
//
// Rozet GÖRSELLERİNİ kullanmıyoruz çünkü Apple/Google marka kuralları ölçü ve
// boşluk konusunda katı; kendi butonumuzda logo + net metin hem uyumlu hem de
// dosya bağımlılığı olmadan her ekranda keskin.
function StoreButton({ onClick, logo, small, big }) {
  const [hover, setHover] = useState(false);
  const [press, setPress] = useState(false);

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        setHover(false);
        setPress(false);
      }}
      onMouseDown={() => setPress(true)}
      onMouseUp={() => setPress(false)}
      onTouchStart={() => setPress(true)}
      onTouchEnd={() => setPress(false)}
      style={{
        ...S.btn,
        borderColor: hover ? "rgba(255,255,255,0.42)" : "rgba(255,255,255,0.20)",
        transform: press ? "scale(0.975)" : hover ? "translateY(-1px)" : "none",
        boxShadow: hover
          ? "0 8px 22px rgba(0,0,0,0.45)"
          : "0 3px 10px rgba(0,0,0,0.3)",
      }}
    >
      <span style={S.btnLogo}>{logo}</span>
      <span style={S.btnTextWrap}>
        <span style={S.btnSmall}>{small}</span>
        <span style={S.btnBig}>{big}</span>
      </span>
    </button>
  );
}

// --- Stiller ------------------------------------------------------------------
// Panelin global styles.css'i admin arayüzü için; bu sayfa MÜŞTERİYE görünür ve
// tamamen bağımsız durmalı. Bu yüzden inline stil: hiçbir panel sınıfına
// bağımlı değil, tek başına taşınabilir.
const S = {
  page: {
    position: "relative",
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    overflow: "hidden",
    background: "linear-gradient(160deg, #0F6B3F 0%, #083A22 52%, #062B17 100%)",
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  },
  // Zemin ışımaları — marka paletinden (config/brand.js: açık turuncu +
  // ana turuncu) beslenen çok yumuşak haleler; tek renkli palet, teal yok.
  // Düz gradient'i kırar, derinlik verir.
  glowTop: {
    position: "absolute",
    top: "-18%",
    left: "50%",
    transform: "translateX(-50%)",
    width: 520,
    height: 520,
    borderRadius: "50%",
    background:
      "radial-gradient(circle, rgba(76,195,134,0.28) 0%, rgba(76,195,134,0) 68%)",
    pointerEvents: "none",
  },
  glowBottom: {
    position: "absolute",
    bottom: "-22%",
    right: "-12%",
    width: 420,
    height: 420,
    borderRadius: "50%",
    background:
      "radial-gradient(circle, rgba(35,161,93,0.16) 0%, rgba(35,161,93,0) 70%)",
    pointerEvents: "none",
  },
  card: {
    position: "relative",
    width: "100%",
    maxWidth: 372,
    textAlign: "center",
    padding: "34px 26px 28px",
    borderRadius: 28,
    background:
      "linear-gradient(180deg, rgba(255,255,255,0.075) 0%, rgba(255,255,255,0.03) 100%)",
    border: "1px solid rgba(255,255,255,0.12)",
    boxShadow:
      "0 24px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.10)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
  },
  // Logo beyaz zemin için tasarlandı; koyu kartta parlaklığını korusun diye
  // hafif bir "ışık" gölgesi verilir (kırpma/maskeleme gerektirmez).
  logo: {
    width: 120,
    maxWidth: "50%",
    height: "auto",
    aspectRatio: "1 / 1",
    borderRadius: "50%",
    display: "block",
    margin: "0 auto 16px",
    filter: "drop-shadow(0 4px 16px rgba(0,0,0,0.45))",
  },
  subtitle: {
    margin: "0 0 20px",
    fontSize: 15,
    lineHeight: 1.55,
    color: "#BFE6CF",
  },
  subtitleStrong: { color: "#4CC386", fontWeight: 700 },
  perks: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 6,
    marginBottom: 22,
  },
  perk: {
    display: "flex",
    alignItems: "center",
    gap: 5,
    padding: "6px 10px",
    borderRadius: 999,
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.09)",
  },
  perkIcon: { fontSize: 12.5, lineHeight: 1 },
  perkLabel: {
    fontSize: 11,
    color: "#DDF1E4",
    fontWeight: 600,
    whiteSpace: "nowrap",
  },
  divider: {
    height: 1,
    margin: "0 0 18px",
    background:
      "linear-gradient(90deg, transparent, rgba(255,255,255,0.13), transparent)",
  },
  statusBox: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    marginBottom: 18,
  },
  statusInline: { fontSize: 13, color: "#BFE6CF" },
  statusText: {
    fontSize: 13,
    color: "#BFE6CF",
    margin: "0 0 18px",
  },
  spinner: {
    width: 16,
    height: 16,
    borderRadius: "50%",
    border: "2px solid rgba(76,195,134,0.25)",
    borderTopColor: "#4CC386",
    // styles.css'te global olarak tanımlı: @keyframes spin
    animation: "spin 0.8s linear infinite",
    flexShrink: 0,
  },
  buttons: { display: "flex", flexDirection: "column", gap: 11 },
  btn: {
    display: "flex",
    alignItems: "center",
    // Resmî rozetlerde logo SOLA yaslıdır, blok ortada değil. Metin de sola
    // hizalı akar — tanıdık düzen tıklama oranını artırır.
    justifyContent: "flex-start",
    gap: 13,
    width: "100%",
    padding: "11px 22px",
    borderRadius: 13,
    background: "#000",
    color: "#fff",
    border: "1px solid rgba(255,255,255,0.20)",
    cursor: "pointer",
    // Tarayıcının varsayılan buton yazı tipini ezmezsek metin Times görünüyor.
    fontFamily: "inherit",
    WebkitTapHighlightColor: "transparent",
    transition:
      "transform 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease",
  },
  btnLogo: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    // currentColor kullanan Apple logosu buradan beyaz alır; Play logosu
    // kendi renklerini taşıdığı için etkilenmez.
    color: "#fff",
  },
  btnTextWrap: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    lineHeight: 1.15,
  },
  btnSmall: {
    fontSize: 10.5,
    opacity: 0.82,
    letterSpacing: 0.2,
    fontWeight: 500,
  },
  btnBig: {
    fontSize: 18,
    fontWeight: 700,
    letterSpacing: 0.6,
    marginTop: 1,
  },
  hint: {
    margin: "18px 0 0",
    fontSize: 12,
    color: "#8FD9B0",
  },
};
