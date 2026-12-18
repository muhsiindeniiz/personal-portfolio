// =============================================================================
// useStampGoal — damga eşiğini panel ayarından okuyan hook
// =============================================================================
// NEDEN: eşik panelden SERBESTÇE ayarlanıyor (app_settings.loyalty_v2 →
// stamps_per_card) ama AdminPanel/UsersPanel gibi ekranlar `STAMP_GOAL = 5`
// sabitini kullanıyordu. Eşik 8 iken kasa personeli "3/5 damga" görürken
// müşteri telefonunda "3/8" görüyordu — aynı veriye iki farklı yorum.
//
// Ayar okunamazsa ESKİ sisteme (5) düşer: QRScreen ile aynı gerekçe, yanlış
// tarafa düşmek pahalı.
//
// Tek sorgu, mount başına bir kez. Eşik gün içinde değişen bir değer değil;
// panelde kaydedildiğinde sayfa yenilenir (SettingsPanel save sonrası load()
// çağırıyor).
// -----------------------------------------------------------------------------

import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { LEGACY, loyaltyConfig } from "./loyalty";

/**
 * Eşik + kart dolunca verilen ücretsiz tatlı adedi (panelden ayarlanır).
 * @returns {{ stampsPerCard: number, freePerCard: number }}
 */
export function useLoyaltyConfig() {
  const [cfg, setCfg] = useState({
    stampsPerCard: LEGACY.stampsPerCard,
    freePerCard: LEGACY.freePerCard,
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data, error } = await supabase
        .from("app_settings")
        .select("value")
        .eq("section", "loyalty_v2")
        .maybeSingle();
      // Hata veya kayıt yoksa LEGACY'de kal (state'e dokunma).
      if (!alive || error) return;
      const c = loyaltyConfig({ loyalty_v2: data?.value });
      setCfg({ stampsPerCard: c.stampsPerCard, freePerCard: c.freePerCard });
    })();
    return () => {
      alive = false;
    };
  }, []);

  return cfg;
}

/**
 * @returns {number} kart başına damga sayısı (panelden ayarlanır, 1…50)
 */
export function useStampGoal() {
  return useLoyaltyConfig().stampsPerCard;
}
