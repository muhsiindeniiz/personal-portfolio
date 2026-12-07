import { NavLink, useLocation } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { NAV_BADGES_REFRESH } from "../lib/navBadges";
import { can, usePanelAccess } from "../lib/panelAccess";
import {
  BellRing, ChartColumn, Coffee, GraduationCap, HeartPulse, LayoutDashboard, LogOut,
  ChevronLeft, Menu, MessageSquare, Percent, QrCode, Scale, Settings, Sparkles, Users, X,
} from "lucide-react";

// Masaüstünde sidebar daraltılabilir (yalnız ikonlar) → içerik genişler.
// Tercih tarayıcıda hatırlanır; <html data-sidebar="collapsed"> CSS'te
// --sidebar-w'yi küçültür (styles.css → "Daraltılmış sidebar").
const COLLAPSE_KEY = "kasa.sidebarCollapsed";
function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
}
// İlk render'dan ÖNCE uygula: aksi halde açılışta bir kare geniş sidebar
// görünüp içerik kayıyordu.
if (readCollapsed()) document.documentElement.dataset.sidebar = "collapsed";

// Yönetim paneli navigasyonu — sol sidebar, mantıksal gruplar halinde.
// Mobilde (dar ekran) üstte başlık çubuğu + açılır menü olur (CSS ile).
// Görünüm koordinat-muhasebe sidebar'ıyla aynı: beyaz yüzey, logo, lucide
// ikonlar, altta oturum sahibi + çıkış.
// badge: NAV_BADGES içindeki sayaç anahtarı (bekleyen iş varsa sayı çıkar).
// module: lib/panelAccess.js → PANEL_MODULES anahtarı; personel yalnız
// görme yetkisi olan öğeleri görür (boş kalan grup başlığı da gizlenir).
const NAV_GROUPS = [
  {
    title: "Operasyon",
    items: [{ to: "/", module: "qr", label: "QR Ekranı", icon: QrCode, end: true }],
  },
  {
    title: "İçerik",
    items: [
      { to: "/icerik", module: "content", label: "Anasayfa İçeriği", icon: LayoutDashboard },
      { to: "/geri-bildirimler", module: "feedback", label: "Öneri & Şikayet", icon: MessageSquare, badge: "feedback" },
      { to: "/bildirim-gonder", module: "notifications", label: "Bildirim Gönder", icon: BellRing },
    ],
  },
  {
    title: "Müşteriler",
    items: [
      { to: "/mudavim", module: "loyalty", label: "Kahve Dostları", icon: Coffee },
      { to: "/kullanicilar", module: "users", label: "Kullanıcılar", icon: Users },
      { to: "/ogrenci-dogrulama", module: "students", label: "Öğrenci Doğrulama", icon: GraduationCap, badge: "students" },
      { to: "/seviye-indirimleri", module: "discounts", label: "Seviye İndirimleri", icon: Percent },
      { to: "/analiz", module: "analytics", label: "Analiz", icon: ChartColumn },
    ],
  },
  {
    title: "Sistem",
    items: [
      { to: "/ayarlar", module: "settings", label: "Ayarlar", icon: Settings },
      { to: "/akilli-moduller", module: "settings", label: "Akıllı Modüller", icon: Sparkles },
      { to: "/yasal", module: "legal", label: "Yasal", icon: Scale },
      { to: "/uygulama-sagligi", module: "app_health", label: "Uygulama Sağlığı", icon: HeartPulse, badge: "health" },
    ],
  },
];

// Sayaçlar — admin RLS'i iki tabloyu da okuyabiliyor; head:true yalnız sayıyı
// getirir, satır taşımaz.
//   students: incelenmeyi bekleyen öğrenci başvuruları
//   feedback: admin'in henüz açmadığı kullanıcı mesajları (feedback_mark_read
//             sohbet açılınca read_at'i doldurur)
//   health:   açık (onaylanmamış) uygulama sağlığı uyarıları — yalnız modül
//             yetkisi olana sorulur (supabase/app_health_alerts.sql)
async function fetchBadgeCounts(withHealth) {
  const [sv, fb, ah] = await Promise.all([
    supabase.from("student_verifications").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase
      .from("feedback_messages")
      .select("id", { count: "exact", head: true })
      .eq("sender", "user")
      .is("read_at", null),
    withHealth
      ? supabase.rpc("app_health_alerts_list", { p_status: "open", p_limit: 1, p_offset: 0 })
      : Promise.resolve({ data: null }),
  ]);
  return {
    students: sv.error ? 0 : sv.count || 0,
    feedback: fb.error ? 0 : fb.count || 0,
    health: ah.error ? 0 : Number(ah.data?.total) || 0,
  };
}

// student_verifications realtime yayınında DEĞİL; o yüzden sayaçlar rota
// değişiminde, sekmeye dönünce, panellerin NAV_BADGES_REFRESH olayında ve
// dakikada bir tazelenir. feedback_messages realtime'da → yeni mesaj anında.
function useNavBadges(withHealth) {
  const [counts, setCounts] = useState({ students: 0, feedback: 0, health: 0 });
  const location = useLocation();

  const refresh = useCallback(async () => {
    setCounts(await fetchBadgeCounts(withHealth));
  }, [withHealth]);

  useEffect(() => {
    refresh();
  }, [refresh, location.pathname]);

  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(NAV_BADGES_REFRESH, refresh);
    const timer = setInterval(refresh, 60_000);
    const ch = supabase
      .channel("sidebar-nav-badges")
      .on("postgres_changes", { event: "*", schema: "public", table: "feedback_messages" }, refresh)
      .subscribe();
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(NAV_BADGES_REFRESH, refresh);
      clearInterval(timer);
      supabase.removeChannel(ch);
    };
  }, [refresh]);

  return counts;
}

export default function Sidebar({ onLogout }) {
  const [open, setOpen] = useState(false); // mobil menü
  const [collapsed, setCollapsed] = useState(readCollapsed); // masaüstü daraltma
  const location = useLocation();
  const access = usePanelAccess();
  const rawBadges = useNavBadges(can(access, "app_health"));
  // Yetkisi olmayan modülün sayacı (menüde görünmüyorsa) hamburger noktasını da yakmasın.
  const badges = {
    students: can(access, "students") ? rawBadges.students : 0,
    feedback: can(access, "feedback") ? rawBadges.feedback : 0,
    health: can(access, "app_health") ? rawBadges.health : 0,
  };
  const badgeTotal = badges.students + badges.feedback + badges.health;
  const groups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((n) => can(access, n.module)),
  })).filter((g) => g.items.length);
  const [email, setEmail] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setEmail(data?.session?.user?.email || ""));
  }, []);

  // Sayfa değişince menüyü kapat. NavLink'in kendi onClick'i çoğu durumu
  // kapsıyor ama geri/ileri tuşu veya programatik yönlendirmede menü açık
  // kalıyordu — rota değişimini dinlemek tüm yolları kapatır.
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // Menü açıkken ARKADAKİ sayfa kaymasın. Mobilde açık menünün altındaki
  // içeriğin kaydırılabilmesi "menüyü kapattım sandım ama sayfa oynadı"
  // hissi veriyordu.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    const root = document.documentElement;
    if (collapsed) root.dataset.sidebar = "collapsed";
    else delete root.dataset.sidebar;
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
    } catch {
      /* gizli pencere vb. — tercih yalnız bu oturumda kalır */
    }
  }, [collapsed]);

  async function logout() {
    // "local": YALNIZ bu tarayıcının oturumu. Varsayılan "global" hesabın TÜM
    // oturumlarını siliyordu — bir kasada çıkış, öteki kasa/sekme ve aynı
    // hesabın telefonundaki uygulamayı da attı (refresh_token_not_found).
    await supabase.auth.signOut({ scope: "local" });
    onLogout?.();
  }

  return (
    <>
      {/* Mobil üst çubuk */}
      <header className="topbar">
        <button
          className="hamburger"
          aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
          {/* Menü kapalıyken rozetler görünmez — bekleyen iş olduğunu nokta söyler. */}
          {!open && badgeTotal > 0 && <span className="hamburger-dot" aria-hidden="true" />}
        </button>
        <span className="topbar-logo ms-brand">
          <img src={`${import.meta.env.BASE_URL}assets/malis-logo.png`} alt="" />
          <b>Mali'scups</b>
        </span>
        <span className="topbar-spacer" />
      </header>

      {/* Karartma (mobil menü açıkken) */}
      {open && (
        <div
          className="scrim"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={"sidebar" + (open ? " open" : "")}>
        <div className="sidebar-brand">
          <span className="sidebar-logo ms-brand">
            <img src={`${import.meta.env.BASE_URL}assets/malis-logo.png`} alt="Mali'scups Coffee" />
            <span><b>Mali'scups</b><small>Coffee · Yönetim</small></span>
          </span>
          <img className="sidebar-logo-mini" src={`${import.meta.env.BASE_URL}assets/malis-logo.png`} alt="Mali'scups" />
        </div>
        {/* Daralt/genişlet — sidebar'ın sağ kenarına oturan yuvarlak tutamak
            (yalnız masaüstü). Ok, daraltılınca CSS ile döner. */}
        <button
          type="button"
          className="sidebar-toggle"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? "Menüyü genişlet" : "Menüyü daralt"}
          title={collapsed ? "Menüyü genişlet" : "Menüyü daralt"}
          aria-pressed={collapsed}
        >
          <ChevronLeft size={16} strokeWidth={2.5} />
        </button>
        <div className="sidebar-caption">Kasa · Yönetim Paneli</div>

        <nav className="sidebar-nav">
          {groups.map((g) => (
            <div className="nav-group" key={g.title}>
              <div className="nav-group-title">{g.title}</div>
              {g.items.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.end}
                  className={({ isActive }) =>
                    "nav-item" + (isActive ? " active" : "")
                  }
                  onClick={() => setOpen(false)}
                  // Daraltılmışken etiket görünmüyor → üzerine gelince adı çıksın
                  title={collapsed ? n.label : undefined}
                >
                  <n.icon className="nav-icon" size={18} strokeWidth={2} />
                  <span className="nav-label">{n.label}</span>
                  {n.badge && badges[n.badge] > 0 && (
                    <span className="nav-badge" aria-label={`${badges[n.badge]} yeni`}>
                      {badges[n.badge] > 99 ? "99+" : badges[n.badge]}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          {email && (
            <div className="sidebar-user" title={email}>
              {email}
              <small>{access?.role === "admin" ? "Yönetici" : "Personel"}</small>
            </div>
          )}
          <button className="logout-btn" onClick={logout} title={collapsed ? "Çıkış yap" : undefined}>
            <LogOut size={16} />
            <span>Çıkış yap</span>
          </button>
        </div>
      </aside>
    </>
  );
}
