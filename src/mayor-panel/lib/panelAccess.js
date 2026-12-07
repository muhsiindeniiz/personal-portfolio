import { createContext, useContext } from "react";
import { supabase } from "./supabase";

// Panel modülleri — yetki verilebilen her sayfa bir modüldür.
// ⚠️ Anahtarlar supabase/panel_users.sql (panel_permissions.module CHECK) ve
// supabase/functions/panel-users (MODULES) ile AYNI olmalı. Sunucu, tablo ve
// RPC erişimini bu anahtarlarla kontrol eder; buradaki liste yalnız arayüzü
// (menü, rota, yetki formu) çizer.
//
// editable: sayfada ekleme / güncelleme / silme / gönderme gibi bir işlem var
// mı. false ise yetki formunda "Düzenle" seçeneği çıkmaz (verilse de hiçbir
// şeyi açmazdı). Sayfaya yazma işlemi eklenirse true yapın.
// does: "Düzenle" yetkisinin açtığı işlemler (yetki formunda gösterilir).
export const PANEL_MODULES = [
  // QR ekranının tek işi QR göstermek → erişim = QR üretebilir (sunucu da
  // issue_qr_token'da yalnız görüntüleme yetkisi ister).
  { key: "qr", label: "QR Ekranı", path: "/", group: "Operasyon", editable: false,
    does: "QR gösterip damga / ücretsiz pizza okutur" },
  { key: "content", label: "Anasayfa İçeriği", path: "/icerik", group: "İçerik", editable: true,
    does: "Anasayfa, blog ve hikâye ekleme, düzenleme, silme" },
  { key: "feedback", label: "Öneri & Şikayet", path: "/geri-bildirimler", group: "İçerik", editable: true,
    does: "Yanıtlama, kapatma, silme" },
  { key: "notifications", label: "Bildirim Gönder", path: "/bildirim-gonder", group: "İçerik", editable: true,
    does: "Bildirim gönderme ve zamanlama" },
  { key: "loyalty", label: "Mayor Dostları", path: "/mudavim", group: "Müşteriler", editable: false,
    does: "Müdavim listesi — yalnız görüntülenir" },
  { key: "users", label: "Kullanıcılar", path: "/kullanicilar", group: "Müşteriler", editable: true,
    does: "Ücretsiz pizza, rol atama, pasifleştirme, silme" },
  { key: "students", label: "Öğrenci Doğrulama", path: "/ogrenci-dogrulama", group: "Müşteriler", editable: true,
    does: "Başvuruları onaylama / reddetme" },
  { key: "discounts", label: "Seviye İndirimleri", path: "/seviye-indirimleri", group: "Müşteriler", editable: true,
    does: "Seviye ve indirim oranlarını değiştirme" },
  { key: "analytics", label: "Analiz", path: "/analiz", group: "Müşteriler", editable: true,
    does: "AI kampanya oluşturma ve gönderme" },
  // "presence" (Mekânda Kimler Var) kaldırıldı — sayfa yok; süre ayarı artık
  // Ayarlar modülünde. DB CHECK'inde anahtar duruyor (eski satırlar zararsız).
  { key: "settings", label: "Ayarlar", path: "/ayarlar", group: "Sistem", editable: true,
    does: "Uygulama ayarları, sadakat kuralları, oyunlar, mekânda süresi" },
    // Mobil uygulama sağlık merkezi (supabase/app_health*.sql). Düzenleme:
    // sorun durumu, uyarı onayı/kapatma, uyarı kuralları, AI analizi.
    { key: "app_health", label: "Uygulama Sağlığı", path: "/uygulama-sagligi", group: "Sistem", editable: true,
      does: "Mobil uygulama hata, çökme ve performans izleme" },
  { key: "legal", label: "Yasal", path: "/yasal", group: "Sistem", editable: true,
    does: "Yasal metinleri düzenleme" },
];

/**
 * Oturumdaki kullanıcının panel yetkisi (my_panel_access RPC).
 *   { role: "admin", perms: {} }                       → her şey
 *   { role: "staff", perms: { qr: "edit", … } }        → yalnız listelenenler
 *   null                                               → panele erişim yok
 */
export async function fetchPanelAccess() {
  const { data, error } = await supabase.rpc("my_panel_access");
  if (error || !data?.role) return null;
  // Panelde artık olmayan modüllerin (ör. kaldırılan "presence") eski yetki
  // satırları sayılmaz — yalnız onlara sahip personelin açabileceği sayfa
  // olmadığından rota koruması sonsuz yönlendirmeye düşerdi.
  const known = new Set(PANEL_MODULES.map((m) => m.key));
  const perms = Object.fromEntries(
    Object.entries(data.perms || {}).filter(([k]) => known.has(k))
  );
  if (data.role === "staff" && !Object.keys(perms).length) return null;
  return { role: data.role, perms };
}

/** access üzerinde yetki sorgusu. edit=false → görüntüleme yeterli. */
export function can(access, module, edit = false) {
  if (!access) return false;
  if (access.role === "admin") return true;
  const lvl = access.perms?.[module];
  return edit ? lvl === "edit" : lvl === "view" || lvl === "edit";
}

/** Personelin açabildiği ilk sayfa (QR'a yetkisi yoksa "/" yerine). */
export function firstAllowedPath(access) {
  return PANEL_MODULES.find((m) => can(access, m.key))?.path || "/";
}

export const PanelAccessContext = createContext(null);

export function usePanelAccess() {
  return useContext(PanelAccessContext);
}
