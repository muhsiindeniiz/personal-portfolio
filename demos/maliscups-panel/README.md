# Mali'scups Coffee — Yönetim Paneli (demo)

Koordinat kasa-web panelinin Mali'scups Coffee için hazırlanmış **demo** kopyası.
Arayüz kodu birebir aynıdır; Supabase yerine `src/mock/` altındaki bellek içi
sahte istemci çalışır. Tüm veriler örnek veridir, sayfa yenilenince başa döner.

- Canlı adres: `/maliscups-panel` (portfolyo sitesi)
- Görseller: `public/media/` (kaynak: repo kökündeki `maliscups/` klasörü)

## Geliştirme
```bash
npm install
npm run dev     # http://localhost:5173/maliscups-panel/
npm run build   # çıktı → ../../public/maliscups-panel
```
Build çıktısı commit'lenir; Next.js deploy'u ayrıca Vite çalıştırmaz.

## Demo verisi
`src/mock/areas/*.js` — her alan kendi tablolarını, RPC'lerini ve edge
function cevaplarını tanımlar; `src/mock/index.js` hepsini birleştirir.
