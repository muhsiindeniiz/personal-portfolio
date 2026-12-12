// =============================================================================
// media — panelin TEK görsel yükleme/silme yolu
// =============================================================================
// DEMO SÜRÜMÜ: gerçek panelde dosya tarayıcıda küçültülüp Edge Function
// `media-upload` ile bulut depolamaya yazılır. Demoda hiçbir ağ isteği
// yapılmaz — görsel tarayıcıda en fazla 1080 px genişliğe küçültülür ve
// yerel bir nesne adresi (blob:) olarak döner. Panelin geri kalanı bu adresi
// normal bir "yüklenmiş görsel" gibi kullanır (önizleme, kayıt, liste).
// Sayfa yenilenince demo verisi zaten sıfırlandığı için adres de geçerliliğini
// yitirir; bu beklenen davranıştır.
//
//   const url = await uploadImage(file, "home");
//   const url = await uploadImage(file, "notifications", { format: "jpeg" });
//   await deleteImage(url);  // artık kullanılmıyorsa bırakır
//   releaseReplaced(eskiDeğer, yeniDeğer); // kayıttan sonra: çıkan görselleri bırak
// =============================================================================

import { supabase } from "./supabase";

const MAX_W = 1080;
const MEDIA_HOSTS = ["blob:", "https://content.monarchcoffee.com.tr/", "https://avatars.monarchcoffee.com.tr/"];

export const isR2Url = (url) => typeof url === "string" && MEDIA_HOSTS.some((h) => url.startsWith(h));

async function loadBitmap(file) {
  // createImageBitmap EXIF yönünü uygular (telefon fotoğrafları yan dönmesin).
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      /* eski tarayıcı → <img> yolu */
    }
  }
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error("Görsel okunamadı"));
    img.src = URL.createObjectURL(file);
  });
}

function toBlob(canvas, type, quality) {
  return new Promise((res) => canvas.toBlob((b) => res(b), type, quality));
}

/** Görseli en fazla 1080 px genişliğe küçültüp yeniden kodlar (EXIF atılır). */
async function shrink(file, format) {
  const src = await loadBitmap(file);
  const scale = Math.min(1, MAX_W / src.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(src.width * scale));
  canvas.height = Math.max(1, Math.round(src.height * scale));
  const ctx = canvas.getContext("2d");
  const type = format === "jpeg" || file.type === "image/jpeg" ? "image/jpeg" : "image/webp";
  if (type === "image/jpeg") {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  src.close?.();
  return toBlob(canvas, type, 0.84);
}

/**
 * Görseli "yükler" ve veritabanına yazılacak adresi döner.
 * Demoda adres yerel bir blob: URL'sidir.
 */
export async function uploadImage(file, folder, opts = {}) {
  void folder;
  if (!file || !file.type?.startsWith("image/")) throw new Error("Lütfen bir resim dosyası seç.");
  // Gerçek yüklemeye benzer kısa bir bekleme — "Yükleniyor…" durumu görünsün.
  await new Promise((r) => setTimeout(r, 450 + Math.random() * 400));
  let blob = null;
  try {
    blob = await shrink(file, opts.format);
  } catch {
    blob = null;
  }
  return URL.createObjectURL(blob && blob.size ? blob : file);
}

/** Görsel artık hiçbir yerde kullanılmıyorsa bırakır. Hata akışı bozmaz. */
export async function deleteImage(url) {
  if (!isR2Url(url)) return;
  try {
    await supabase.functions.invoke("media-upload", { body: { action: "release", url } });
  } catch (e) {
    console.error("Görsel silme hatası:", e);
  }
}

const MEDIA_URL_RE = /(?:blob:[^"\s\\,)<>]+|https:\/\/(?:content|avatars)\.monarchcoffee\.com\.tr\/[^"\s\\,)<>]+)/g;
const mediaUrlsIn = (v) => new Set(JSON.stringify(v ?? null).match(MEDIA_URL_RE) || []);

/** Kayıttan SONRA çağır: eski değerde olup yenisinde olmayan görselleri bırakır. */
export function releaseReplaced(oldValue, newValue) {
  const now = mediaUrlsIn(newValue);
  for (const url of mediaUrlsIn(oldValue)) if (!now.has(url)) deleteImage(url);
}
