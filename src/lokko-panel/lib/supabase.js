// DEMO SÜRÜMÜ — gerçek Supabase yerine bellek içi sahte istemci (src/mock).
// Panel sayfaları aynı API'yi kullanır; tüm veriler Lokko Chocolate World için
// üretilmiş örnek verilerdir ve sayfa yenilenince başa döner.
import { buildClient } from "../mock";

// Salt görüntüleme koruması (orijinal davranış korunur): açık sayfanın
// modülünde düzenleme yetkisi yoksa tablolara yazma reddedilir.
let writeAllowed = true;
export function setWriteAllowed(v) {
  writeAllowed = !!v;
}

export const supabase = buildClient({ isWriteAllowed: () => writeAllowed });

/**
 * ⚠️ ESKİ SİSTEM VARSAYILANI — SABİT EŞİK DEĞİL.
 * Damga eşiği panelden yönetiliyor (app_settings.loyalty_v2). Bu sabit yalnızca
 * ayar OKUNAMADIĞINDA kullanılacak yedek değerdir.
 */
export const STAMP_GOAL = 5;
