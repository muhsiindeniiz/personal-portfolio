import { useEffect, useLayoutEffect, useState, useCallback, lazy, Suspense } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { supabase, setWriteAllowed } from "./lib/supabase";
import {
  PANEL_MODULES, PanelAccessContext, can, fetchPanelAccess, firstAllowedPath,
} from "./lib/panelAccess";
import Sidebar from "./components/Sidebar.jsx";
import PanelHeader from "./components/PanelHeader.jsx";
import { ToastProvider } from "./components/Toast.jsx";

// Route bazlı kod bölme (code-splitting): her sayfa ayrı bir chunk olur ve
// yalnızca o sayfaya gidilince indirilir. İlk açılış (QR ekranı) böylece çok
// daha hızlı yüklenir — TipTap (LegalPanel) gibi ağır bağımlılıklar ancak o
// sayfa açılınca yüklenir.
const Login = lazy(() => import("./pages/Login.jsx"));
const QRScreen = lazy(() => import("./pages/QRScreen.jsx"));
const AdminPanel = lazy(() => import("./pages/AdminPanel.jsx"));
const UsersPanel = lazy(() => import("./pages/UsersPanel.jsx"));
const LevelDiscountsPanel = lazy(() => import("./pages/LevelDiscountsPanel.jsx"));
const ContentPanel = lazy(() => import("./pages/ContentPanel.jsx"));
const SettingsPanel = lazy(() => import("./pages/SettingsPanel.jsx"));
const LegalPanel = lazy(() => import("./pages/LegalPanel.jsx"));
const FeedbackPanel = lazy(() => import("./pages/FeedbackPanel.jsx"));
const NotificationsPanel = lazy(() => import("./pages/NotificationsPanel.jsx"));
const AnalyticsPanel = lazy(() => import("./pages/AnalyticsPanel.jsx"));
const StudentVerificationPanel = lazy(() => import("./pages/StudentVerificationPanel.jsx"));
const AppHealthPanel = lazy(() => import("./pages/AppHealthPanel.jsx"));
const AppHealthIssue = lazy(() => import("./pages/AppHealthIssue.jsx"));
const CustomerScreen = lazy(() => import("./pages/CustomerScreen.jsx"));
const AppRedirect = lazy(() => import("./pages/AppRedirect.jsx"));
const SmartModulesPanel = lazy(() => import("./pages/SmartModulesPanel.jsx"));

// Chunk indirilirken gösterilen kısa yükleniyor durumu.
function PageFallback() {
  return (
    <div className="loading">
      <div className="spinner" />
    </div>
  );
}

// Rota koruması: modülü görme yetkisi yoksa açabildiği ilk sayfaya gönderir;
// yalnız görüntüleme yetkisi varsa üstte uyarı gösterir ve tablolara yazmayı
// istemcide de kapatır (bkz. lib/supabase.js → setWriteAllowed). Asıl yetki
// kontrolü sunucuda (supabase/panel_users.sql).
function Guard({ access, module, children }) {
  const allowed = can(access, module);
  // Düzenlenecek bir şeyi olmayan sayfa (QR, Kahve Dostları) "salt
  // görüntüleme" uyarısı göstermez — orada görüntüleme tam erişimdir.
  const editableModule = PANEL_MODULES.find((m) => m.key === module)?.editable !== false;
  const editable = can(access, module, true) || !editableModule;
  useLayoutEffect(() => {
    setWriteAllowed(editable);
  }, [editable]);
  if (!allowed) return <Navigate to={firstAllowedPath(access)} replace />;
  return (
    <>
      {editableModule && !can(access, module, true) && (
        <div className="readonly-banner" role="status">
          Bu sayfada yalnız <b>görüntüleme</b> yetkin var — değişiklikler kaydedilmez.
        </div>
      )}
      {children}
    </>
  );
}

export default function App() {
  const [auth, setAuth] = useState("loading");
  // { role: "admin" | "staff", perms } — bkz. lib/panelAccess.js
  const [access, setAccess] = useState(null);
  const location = useLocation();

  // Müşteri ekranı (2. monitör) — oturum/sidebar gerektirmez. Yalnızca ana
  // pencereden postMessage ile gelen token'ı QR olarak gösterir. Token zaten
  // herkese açık QR olduğu için bu ekranda hassas veri yoktur. Auth kontrolünü
  // atlar ki Presentation receiver penceresi login'e takılmasın.
  if (location.pathname === "/qr-ekran") {
    return (
      <Suspense fallback={<PageFallback />}>
        <CustomerScreen />
      </Suspense>
    );
  }

  // Uygulama indirme yönlendirmesi (/indir) — MÜŞTERİYE açık sayfa.
  // Auth kontrolünden ÖNCE ele alınır: müşteriler admin paneline giriş yapamaz,
  // login ekranına takılıp linkin çalışmaması kabul edilemez. Sayfa hiçbir
  // Supabase çağrısı yapmaz, yalnızca cihaza bakıp mağazaya yönlendirir.
  // "/app" ve "/download" aynı sayfaya düşer (basılı materyalde hangisi
  // yazıldıysa çalışsın).
  if (["/indir", "/app", "/download"].includes(location.pathname)) {
    return (
      <Suspense fallback={<PageFallback />}>
        <AppRedirect />
      </Suspense>
    );
  }

  // Oturum + panel yetkisi kontrolü. Bitene kadar "loading" → flicker YOK.
  const check = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const next = data?.session ? await fetchPanelAccess() : null;
    // Aynı yetki tekrar gelince tüm ağaç boşuna yeniden çizilmesin.
    setAccess((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    if (!next) setWriteAllowed(true);
    setAuth(next ? "in" : "out");
  }, []);

  useEffect(() => {
    check();
    // Oturum değişince (login/logout, saatlik token yenileme) ve sekmeye
    // dönünce yetkiyi tazele — yönetici yetkiyi değiştirdiyse panel uyar.
    const { data: sub } = supabase.auth.onAuthStateChange(() => check());
    const onVisible = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      sub?.subscription?.unsubscribe?.();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [check]);

  if (auth === "loading") {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  if (auth === "out") {
    return (
      <ToastProvider>
        <Suspense fallback={<PageFallback />}>
          <Login onSuccess={check} />
        </Suspense>
      </ToastProvider>
    );
  }

  // Giriş yapılmış — sidebar + içerik
  const guard = (module, el) => (
    <Guard access={access} module={module}>
      {el}
    </Guard>
  );
  return (
    <PanelAccessContext.Provider value={access}>
      <ToastProvider>
        <div className="app-shell">
          <Sidebar onLogout={() => setAuth("out")} />
          <main className="app-main">
            <PanelHeader />
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={guard("qr", <QRScreen />)} />
                <Route path="/mudavim" element={guard("loyalty", <AdminPanel />)} />
                <Route path="/kullanicilar" element={guard("users", <UsersPanel />)} />
                <Route path="/ogrenci-dogrulama" element={guard("students", <StudentVerificationPanel />)} />
                <Route path="/seviye-indirimleri" element={guard("discounts", <LevelDiscountsPanel />)} />
                <Route path="/analiz" element={guard("analytics", <AnalyticsPanel />)} />
                <Route path="/icerik" element={guard("content", <ContentPanel />)} />
                {/* Blog artık Anasayfa İçeriği'nde bir sekme — eski yol/yer imi oraya gider. */}
                <Route path="/blog" element={<Navigate to="/icerik?tab=blog" replace />} />
                {/* "Mekânda Kimler Var" sayfası kaldırıldı (2026-10); süre ayarı
                    Ayarlar > Sadakat & Kampanya'da. Eski yer imleri oraya gider. */}
                <Route path="/mekanda" element={<Navigate to="/ayarlar?sekme=loyalty" replace />} />
                {/* Eski yol: check-in özelliği kaldırıldı ama kayıtlı yer
                    imleri / açık sekmeler kırılmasın diye yönlendiriliyor. */}
                <Route
                  path="/check-in"
                  element={<Navigate to="/ayarlar?sekme=loyalty" replace />}
                />
                <Route path="/ayarlar" element={guard("settings", <SettingsPanel />)} />
                {/* Akıllı Modüller (dil, kişisel anasayfa, churn, takvim, hava) —
                    Ayarlar yetkisiyle; churn verisi ayrıca Analiz, takvim İçerik ister. */}
                <Route path="/akilli-moduller" element={guard("settings", <SmartModulesPanel />)} />
                <Route path="/geri-bildirimler" element={guard("feedback", <FeedbackPanel />)} />
                <Route path="/bildirim-gonder" element={guard("notifications", <NotificationsPanel />)} />
                <Route path="/yasal" element={guard("legal", <LegalPanel />)} />
                <Route path="/uygulama-sagligi" element={guard("app_health", <AppHealthPanel />)} />
                <Route path="/uygulama-sagligi/sorun/:id" element={guard("app_health", <AppHealthIssue />)} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </main>
        </div>
      </ToastProvider>
    </PanelAccessContext.Provider>
  );
}
