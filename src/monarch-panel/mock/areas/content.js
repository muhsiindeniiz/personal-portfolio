// İÇERİK & GERİ BİLDİRİM alanı — Anasayfa İçeriği (home_content), Monarch
// Blog (blog_posts / blog_comments), Yasal Dokümanlar (legal_documents),
// Öneri & Şikayet sohbetleri (feedback / feedback_messages) ve sohbet başlığındaki
// "son görülme" için app_events.
import { rng, uuidFrom, daysAgo, hoursAgo, minutesAgo, daysAhead, IMAGES, T } from "../util";
import { CUSTOMERS, STAFF, ADMIN } from "../customers";
import { LEGAL_DOCUMENTS } from "./content-legal";

const r = rng(77031);
const id = () => uuidFrom(r);
const nowIso = () => new Date().toISOString();
const at = (baseIso, plusMin) => new Date(Date.parse(baseIso) + plusMin * T.MIN).toISOString();

// =============================================================================
// home_content
// =============================================================================

const carousel = [
  {
    id: "car-aralik",
    title: "Aralık cumartesileri başka",
    subtitle: "Yeni · Sınırlı sayıda",
    text: "Normal bir cumartesi mi, aralıkta bir cumartesi mi? Kırmızı Noel bardağımız ve Raspberry Macaron Iced Latte seni bekliyor.",
    image: IMAGES.aralikBardaklar,
    gradient: ["#7A0F1C", "#C0392B"],
    title_en: "December Saturdays hit different",
    subtitle_en: "New · Limited",
    text_en: "Our red Christmas cup and the Raspberry Macaron Iced Latte are waiting for you.",
  },
  {
    id: "car-macaron",
    title: "Raspberry Macaron Iced Latte",
    subtitle: "Haftanın içeceği",
    text: "Frambuaz, espresso ve soğuk süt; üzerinde krem şanti ve iki makaron. Bu hafta her siparişe +1 damga.",
    image: IMAGES.raspberryLatte,
    gradient: ["#8E1B3A", "#D35470"],
    title_en: "Raspberry Macaron Iced Latte",
    subtitle_en: "Drink of the week",
  },
  {
    id: "car-kardan",
    title: "Kardan adamlı sıcak çikolata",
    subtitle: "Kış menüsü",
    text: "Latte art kardan adam, yanında akışkan çikolata soslu kek. Soğuk günlerin en tatlı molası.",
    image: IMAGES.kardanAdamMocha,
    gradient: ["#3B2314", "#6F4E37"],
    title_en: "Snowman hot chocolate",
    subtitle_en: "Winter menu",
  },
  {
    id: "car-ucIyi",
    title: "Sadece bir? …belki iki. Üç iyi.",
    subtitle: "Iced Matcha · Iced Latte · Iced Americano",
    text: "Üç buzlu klasik, tek kartta. Arkadaşlarınla gel, damgalar herkesin kartına ayrı ayrı.",
    image: IMAGES.ucIyi,
    gradient: ["#0C4E1F", "#1A8A33"],
    title_en: "Just one? …maybe two. Three is good.",
  },
  {
    id: "car-ogrenci",
    title: "Öğrencilere her gün %15",
    subtitle: "Öğrenci kartı",
    text: "Öğrenci belgeni uygulamadan doğrula, tüm sıcak kahvelerde indirimin hemen tanımlansın.",
    image: IMAGES.yesilYilbasiBardak,
    gradient: ["#0C4E1F", "#2E9E45"],
    title_en: "15% off for students, every day",
    subtitle_en: "Student card",
  },
  {
    id: "car-bubble",
    title: "",
    subtitle: "",
    text: "",
    image: IMAGES.bubbleLatte,
    gradient: ["#0C4E1F", "#1A8A33"],
  },
];

const posters = [
  {
    id: "pos-yeniyil",
    image: IMAGES.yesilYilbasiBardak,
    title: "Yeni yıl Monarch'ta başlıyor",
    body:
      "Şubemiz yılbaşı ışıklarıyla süslendi! 31 Aralık akşamı 01.00'e kadar açığız; gece yarısı herkese sıcak çikolata ikramımız var. Brewed with passion, served with love — yeni yıla bir bardak kahveyle gir.",
    title_en: "Ring in the new year at Monarch",
  },
  {
    id: "pos-dondurma",
    image: IMAGES.dondurmaTabela,
    title: "Tabelanın altında bir külah mutluluk",
    body:
      "Frambuazlı ve fıstıklı dondurmalarımız artık vitrinde. Kahvenin yanına bir top ekle, QR'ını okut — dondurma da kartına damga olarak eklenir.",
  },
  {
    id: "pos-dragon",
    image: IMAGES.dragonFruit,
    title: "Dragon Fruit",
    body:
      "Ejder meyvesi, orman meyveleri ve bol buz. Yanına bir dilim Lemon Tart ile yazı geri çağır.",
  },
  {
    id: "pos-latte",
    image: IMAGES.latteMakaron,
    title: "Bir fincan latte, bir tabak makaron",
    body: "Sabah güneşinde latte ve renk renk makaronlar. Brewed with passion, served with love.",
  },
  { id: "pos-tiramisu", image: IMAGES.tiramisuLatte, title: "", body: "" },
];

const product = (pid, name, category, image, desc, price, extra = {}) => ({
  id: pid,
  name,
  category,
  image,
  desc,
  price: `₺${price}`,
  ...extra,
});

const products = [
  product("pr-latte", "Monarch Latte", "Sıcak Kahveler", IMAGES.latteMakaron,
    "İmza latte'miz: çift shot espresso, ipeksi süt köpüğü ve hafif karamel notası.", 125,
    { name_en: "Monarch Latte", category_en: "Hot Coffee", desc_en: "Our signature latte with a double shot and silky milk foam." }),
  product("pr-flatwhite", "Flat White", "Sıcak Kahveler", IMAGES.latteTatli,
    "Daha az süt, daha yoğun espresso. Kahvenin tadını sevenler için.", 120, { category_en: "Hot Coffee" }),
  product("pr-cappuccino", "Cappuccino", "Sıcak Kahveler", IMAGES.yesilYilbasiBardak,
    "Eşit oranda espresso, sıcak süt ve kalın köpük. Üzerine isteğe bağlı tarçın.", 115, { category_en: "Hot Coffee" }),
  product("pr-sicakcikolata", "Kardan Adam Sıcak Çikolata", "Sıcak Kahveler", IMAGES.kardanAdamMocha,
    "Yoğun sıcak çikolata, üzerinde latte art kardan adam. Kış aylarının favorisi.", 140, { is_new: true, category_en: "Hot Coffee" }),
  product("pr-filtre", "Monarch Filtre Kahve", "Sıcak Kahveler", IMAGES.aralikBardaklar,
    "Günün filtre kahvesi, Monarch House Blend çekirdekleriyle her sabah taze demlenir.", 95, { category_en: "Hot Coffee" }),
  product("pr-icedlatte", "Iced Latte", "Soğuk İçecekler", IMAGES.ucIyi,
    "Buz üzerinde çift shot espresso ve soğuk süt, üzerinde tarçın.", 130, { category_en: "Cold Drinks" }),
  product("pr-matcha", "Iced Matcha Latte", "Soğuk İçecekler", IMAGES.ucIyi,
    "Seremoni kalitesinde matcha, soğuk süt ve buz. Kahvesiz enerji.", 145, { category_en: "Cold Drinks" }),
  product("pr-bubble", "Bubble Latte", "Soğuk İçecekler", IMAGES.bubbleLatte,
    "Soğuk latte ve tapyoka incileri; kalın pipetle. Monarch'ın en çok fotoğraflanan bardağı.", 150, { is_new: true, category_en: "Cold Drinks" }),
  product("pr-raspberry", "Raspberry Macaron Iced Latte", "Soğuk İçecekler", IMAGES.raspberryLatte,
    "Frambuaz, espresso ve soğuk süt; üzerinde krem şanti ve iki makaron.", 155, { is_new: true, category_en: "Cold Drinks" }),
  product("pr-tiramisulatte", "Tiramisu Iced Latte", "Soğuk İçecekler", IMAGES.tiramisuLatte,
    "Mascarpone kreması, espresso ve kakao. Bardakta bir dilim tiramisu.", 155, { category_en: "Cold Drinks" }),
  product("pr-berry", "Berry Hibiscus Frozen", "Soğuk İçecekler", IMAGES.berryCheesecake,
    "Orman meyveleri, hibiskus ve buz. Kahvesiz, ferah ve rengârenk.", 145, { category_en: "Cold Drinks" }),
  product("pr-dragon", "Dragon Fruit", "Soğuk İçecekler", IMAGES.dragonFruit,
    "Ejder meyvesi, orman meyveleri ve buz. Kahvesiz, ferah ve rengârenk.", 145, { category_en: "Cold Drinks" }),
  product("pr-cheesecake", "Frambuazlı Cheesecake", "Tatlılar", IMAGES.berryCheesecake,
    "Kremamsı cheesecake, üzerinde ev yapımı frambuaz sosu.", 165, { category_en: "Desserts" }),
  product("pr-tiramisu", "Tiramisu", "Tatlılar", IMAGES.tiramisuLatte,
    "Espressoya batırılmış kedi dili, mascarpone ve bol kakao.", 150, { category_en: "Desserts" }),
  product("pr-lemontart", "Lemon Tart", "Tatlılar", IMAGES.dragonFruit,
    "Tereyağlı tart hamuru, ipeksi limon kreması ve taze limon. Dragon Fruit ile birebir.", 160, { category_en: "Desserts" }),
  product("pr-fistikkek", "Çilekli Fıstık Kek", "Tatlılar", IMAGES.latteTatli,
    "Fıstıklı kek, vanilyalı krema ve taze çilek. Latte ile servis önerilir.", 170, { category_en: "Desserts" }),
  product("pr-makaron", "Makaron Tabağı", "Tatlılar", IMAGES.latteMakaron,
    "Altı renk makaron: fıstık, çikolata, frambuaz, limon, vanilya, karamel.", 140, { category_en: "Desserts" }),
  product("pr-dondurma", "Külah Dondurma (2 top)", "Tatlılar", IMAGES.dondurmaTabela,
    "Frambuazlı ve fıstıklı dondurma, çıtır külahta.", 110, { is_new: true, category_en: "Desserts" }),
  product("pr-yirgacheffe", "Ethiopia Yirgacheffe (250g)", "Çekirdek Kahve", IMAGES.aralikBardaklar,
    "Tek köken, açık kavrum. Yasemin, bergamot ve şeftali notaları. Çekirdek ya da öğütülmüş.", 420, { category_en: "Coffee Beans" }),
  product("pr-filterblend", "Monarch House Blend (250g)", "Çekirdek Kahve", IMAGES.latteTatli,
    "Filtre kahve ve espresso için dengeli harman. Kırmızı meyve ve sütlü çikolata.", 360, { category_en: "Coffee Beans" }),
];

const announcements = [
  {
    id: "ann-aralik",
    title: "Aralık cumartesileri başka",
    text: "Aralık boyunca her cumartesi sıcak içecekler kırmızı Noel bardağında — ve kartına +1 damga.",
    icon: "megaphone",
    title_en: "December Saturdays hit different",
  },
  {
    id: "ann-dondurma",
    title: "Dondurma vitrinimiz açıldı",
    text: "Frambuazlı ve fıstıklı dondurmalarımız külahta ya da kapta. Kahvenin yanına bir top tatlı serinlik.",
    icon: "star",
  },
  {
    id: "ann-saat",
    title: "Yılbaşı çalışma saatleri",
    text: "31 Aralık'ta 08.00–01.00, 1 Ocak'ta 11.00–23.00 arası açığız.",
    icon: "megaphone",
    title_en: "Holiday opening hours",
  },
  {
    id: "ann-cekirdek",
    title: "Taze Yirgacheffe çekirdekleri geldi",
    text: "Bu haftanın kavrumu raflarda. 250 g paketlerde bardak kartına +1 bardak.",
    icon: "cafe",
  },
  {
    id: "ann-bardak",
    title: "Kendi bardağını getir",
    text: "Kendi termosunla gelene her içecekte ₺10 indirim. Doğayı birlikte koruyalım.",
    icon: "sparkles",
  },
  {
    id: "ann-dogumgunu",
    title: "Doğum günün bizden",
    text: "Doğum gününde uygulamadaki hediye kahven seni bekliyor — profilinde doğum tarihin kayıtlı olsun.",
    icon: "gift",
  },
  {
    id: "ann-seviye",
    title: "Yeni seviye: Gold Cup",
    text: "Yılda 60 bardağı geçenlere Gold Cup rozeti ve her ay sürpriz ikram.",
    icon: "ribbon",
  },
];

const howItWorks = {
  eyebrow: "Kolay ve keyifli",
  title: "Monarch Kart Nasıl Çalışır?",
  subtitle: "Her kahven bir bardak, her bardak bir ödüle bir adım. Sadece 3 adımda başla.",
  steps: [
    "Kasadaki QR'ı okut\nSiparişten önce uygulamadaki QR kodunu göster, bardakların otomatik eklensin.",
    "Her kahvede bir bardak kazan\nAldığın her içecek kartına bir bardak ekler; seviyen yükseldikçe ayrıcalıkların artar.",
    "{damga} bardak, {bedava} kahve bedava!\n{damga} bardak biriktirdiğinde dilediğin kahvelerden {bedava} tanesi bizden.",
  ],
  step_images: ["", "", ""],
};

const HC_UPDATED_BY = STAFF[4].id; // Sosyal medya sorumlusu
const home_content = [
  { id: "hc-carousel", section: "carousel", items: carousel, updated_by: HC_UPDATED_BY, updated_at: hoursAgo(20), created_at: daysAgo(210) },
  { id: "hc-posters", section: "posters", items: posters, updated_by: HC_UPDATED_BY, updated_at: daysAgo(2, 11), created_at: daysAgo(210) },
  { id: "hc-products", section: "products", items: products, updated_by: ADMIN.id, updated_at: daysAgo(4, 10), created_at: daysAgo(210) },
  { id: "hc-announcements", section: "announcements", items: announcements, updated_by: ADMIN.id, updated_at: daysAgo(1, 9), created_at: daysAgo(210) },
  { id: "hc-how", section: "how_it_works", items: [howItWorks], updated_by: ADMIN.id, updated_at: daysAgo(46, 15), created_at: daysAgo(210) },
];

// =============================================================================
// blog_posts
// =============================================================================

const W = 900;
const DIM = {
  [IMAGES.bubbleLatte]: 1139,
  [IMAGES.berryCheesecake]: 1128,
  [IMAGES.raspberryLatte]: 1192,
  [IMAGES.latteMakaron]: 1240,
  [IMAGES.aralikBardaklar]: 1202,
  [IMAGES.kardanAdamMocha]: 1235,
  [IMAGES.yesilYilbasiBardak]: 1235,
  [IMAGES.latteTatli]: 1235,
  [IMAGES.ucIyi]: 1198,
  [IMAGES.dondurmaTabela]: 1222,
  [IMAGES.dragonFruit]: 1222,
  [IMAGES.tiramisuLatte]: 1144,
};
const img = (url) => `![](${url} "${W}x${DIM[url]}")`;

const plainText = (md) =>
  String(md || "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`-]/g, " ");
const readingMinutes = (p) =>
  Math.max(1, Math.ceil(plainText(`${p.title} ${p.excerpt} ${p.body}`).split(/\s+/).filter(Boolean).length / 200));

const POSTS_SRC = [
  {
    slug: "kirmizi-aralik-bardaklarimizin-hikayesi",
    title: "Kırmızı Aralık: Yılbaşı bardaklarımızın arkasındaki hikâye",
    excerpt: "Kırmızı bardaklar raflara dizildiğinde şubede bir şey değişti. Bu yılın yılbaşı koleksiyonunu nasıl tasarladığımızı anlatıyoruz.",
    cover: IMAGES.raspberryLatte,
    category: "Monarch'tan Haberler",
    tags: ["yılbaşı", "aralık", "kampanya"],
    question: "Bu yılbaşı en çok hangi içeceği merak ediyorsun?",
    published: 2,
    body: `Her yıl aralık geldiğinde aynı soruyu soruyoruz: Bu kış bardağa ne koyacağız? Bu yıl cevap bardağın üstündeydi: **Brewed with passion, served with love**.

## Kırmızı bardak fikri

Tasarım ekibimiz eylül ayında masaya onlarca taslak getirdi. Sonunda hepimizin aklında kalan tek şey, Noel Baba şapkası takmış kırmızı bardak oldu. "Normal bir cumartesi" ile "aralıkta bir cumartesi" arasındaki fark tam olarak buydu.

${img(IMAGES.aralikBardaklar)}

## İki yeni lezzet

Bardağın içi de en az dışı kadar özel olmalıydı. Uzun denemelerin sonunda iki tarifte karar kıldık:

- **Raspberry Macaron Iced Latte:** Frambuaz, espresso, soğuk süt ve makaron.
- **Dragon Fruit:** Ejder meyvesi, orman meyveleri ve buz.

> Bir bardak kahve bazen sadece kahve değildir; birine "seni düşündüm" demenin en kısa yoludur.

## Sınırlı sayıda

Kırmızı Aralık bardakları yılbaşına kadar ya da stoklar bitene kadar şubelerimizde. Bardağını aldıktan sonra uygulamadan QR'ını okutmayı unutma — her içecek kartına bir bardak ekler.`,
  },
  {
    slug: "her-sey-bir-cekirdekle-baslar",
    title: "Her şey bir çekirdekle başlar: Tarladan bardağa yolculuk",
    excerpt: "Elindeki bardağın içinde binlerce kilometrelik bir hikâye var. Çekirdeklerimizin şubeye gelene kadar geçtiği yolu adım adım anlattık.",
    cover: IMAGES.ucIyi,
    category: "Çekirdek Hikâyeleri",
    tags: ["çekirdek", "kavurma", "köken"],
    question: "Kahvenin hangi kökeninden olduğunu bilmek senin için önemli mi?",
    published: 9,
    body: `Bir kahve çekirdeği bardağına ulaşana kadar ortalama dokuz ay yol alır. Bu yolculuğun her durağı tadı biraz daha şekillendirir.

## 1. Tarla

Çekirdeklerimizin büyük kısmı ekvator kuşağındaki yüksek rakımlı çiftliklerden gelir. Rakım arttıkça kiraz yavaş olgunlaşır, şeker birikimi artar ve fincanda daha canlı bir asidite hissedilir.

## 2. İşleme

Hasat edilen kahve kirazı ya yıkanır ya da güneşte kurutulur. Yıkanmış kahveler daha temiz ve parlak, doğal işlenmiş kahveler daha meyvemsi ve gövdeli olur.

${img(IMAGES.latteMakaron)}

## 3. Kavurma

Yeşil çekirdek şubemize ulaştığında henüz kahve kokmaz. Asıl dönüşüm kavurma makinesinde başlar: şekerler karamelize olur, aromalar açığa çıkar.

> Çekirdeği iyi seçmek işin yarısı; diğer yarısı onu doğru kavurmak.

## 4. Bardak

Kavrulan çekirdekleri en geç üç hafta içinde tüketiyoruz. Bu yüzden Monarch Latte'nin tadı bugün de geçen ayki kadar taze.`,
  },
  {
    slug: "indonesia-sumatra-toprak-kakao-ve-yagmur",
    title: "Ethiopia Yirgacheffe: Toprak, kakao ve biraz da yağmur",
    excerpt: "Raflarımızın en koyu paketi Yirgacheffe. Neden bu kadar yoğun bir gövdesi var ve evde nasıl demlenmeli?",
    cover: IMAGES.latteMakaron,
    category: "Çekirdek Hikâyeleri",
    tags: ["sumatra", "tek köken", "çekirdek"],
    question: "Yirgacheffe'yı hangi yöntemle demliyorsun?",
    published: 16,
    body: `Yirgacheffe adası nemli, yağmurlu ve volkanik. Kahvesi de tam olarak böyle: toprak gibi derin, kakao gibi yoğun.

## Islak kabuk soyma

Yirgacheffe'ya özgü "giling basah" yönteminde çekirdek, kabuğu henüz nemliyken soyulur. Bu yöntem kahveye düşük asidite ve tok bir gövde kazandırır.

## Tadım notları

- Bitter kakao
- Sedir ağacı ve baharat
- Hafif esmer şeker bitişi

## Evde nasıl demlenmeli?

French press ya da Cold Brew için birebir. 1:15 oranla, 94 °C suyla ve 4 dakika demleme süresiyle başla. Soğuk demlemede ise 18 saat bekle — şubede Cold Brew'umuzu tam olarak böyle hazırlıyoruz.`,
  },
  {
    slug: "kavruldukca-ruhunu-kesfeder",
    title: "Kavruldukça ruhunu keşfeder: Kavurma derecesi tadı nasıl değiştirir?",
    excerpt: "Açık, orta, koyu… Aynı çekirdek, üç farklı kişilik. Espresso Italiano harmanımızı neden orta-koyu kavurduğumuzu anlattık.",
    cover: IMAGES.latteTatli,
    category: "Kahve Kültürü",
    tags: ["kavurma", "espresso", "barista"],
    question: "Sen açık mı koyu mu kavrum seversin?",
    published: 23,
    body: `Kavurma, çekirdeğin karakterini ortaya çıkaran andır. Birkaç saniye fark, fincanda bambaşka bir tat demektir.

## Açık kavrum

Meyvemsi, çiçeksi ve asiditesi belirgin. Filtre kahve severlerin favorisi.

## Orta kavrum

Denge noktası. Tatlılık ve asidite el ele. **Monarch House Blend** bu aralıkta.

## Koyu kavrum

Gövde artar, acılık belirginleşir; kakao, karamel ve kavrulmuş fındık öne çıkar.

> Espresso Italiano'yu orta-koyu kavuruyoruz: sütle buluştuğunda kaybolmayacak kadar güçlü, tek başına içildiğinde yormayacak kadar dengeli.

Bir sonraki ziyaretinde baristamıza "bugün hangi kavrum var?" diye sor — tadım fincanı her zaman hazır.`,
  },
  {
    slug: "evde-filtre-kahve-demlemenin-5-kurali",
    title: "Evde Monarch Filtre Kahve demlemenin 5 altın kuralı",
    excerpt: "Şubedeki filtre kahvenin aynısını evde yakalamak mümkün. Baristalarımızdan beş basit ama kritik ipucu.",
    cover: IMAGES.yesilYilbasiBardak,
    category: "Demleme Rehberi",
    tags: ["filtre kahve", "demleme", "ev"],
    question: "Evde en çok hangi demleme yöntemini kullanıyorsun?",
    published: 31,
    body: `Filtre kahve sabır ister ama karmaşık değildir. Bu beş kurala uyarsan fark hemen hissedilir.

## 1. Taze öğüt

Kahve öğütüldükten sonraki 15 dakikada aromasının büyük kısmını kaybeder. Mümkünse demlemeden hemen önce öğüt.

## 2. Doğru oran

Her 1 gram kahveye 16 gram su. 20 g kahve için 320 ml su idealdir.

## 3. Su sıcaklığı

Kaynar su değil; 92–96 °C arası. Kaynattıktan sonra 30 saniye bekle.

## 4. Ön demleme

Önce kahvenin iki katı kadar su dök ve 30 saniye beklet. Kahve "çiçek açacak", gaz çıkacak.

## 5. Yavaş dök

Kalan suyu dairesel hareketlerle, toplam 3 dakikada dök.

Monarch House Blend 250 g paketleri şubelerimizde ve uygulamada. Paket alımları da kartına bardak olarak eklenir.`,
  },
  {
    slug: "her-yudumda-bir-yol-hikayesi",
    title: "Her Yudumda Bir Yol Hikâyesi",
    excerpt: "Sabah işe giderken, hafta sonu sahile inerken ya da uzun bir yolculukta… Kahvenin en güzel hâli belki de yolda olanı.",
    cover: IMAGES.dondurmaTabela,
    category: "Monarch'tan Haberler",
    tags: ["yol", "take away", "bardak"],
    question: "Kahvenle yaptığın en unutulmaz yolculuk hangisiydi?",
    published: 38,
    body: `"Brewed with passion, served with love" sloganımızı ilk yazdığımızda aklımızda tam olarak bu vardı: Nerede olursan ol, kahven yanında.

## Yeni kapaklarımız

Müşterilerimizden en çok aldığımız geri bildirimlerden biri araçta dökülen kahvelerdi. Artık tüm take-away bardaklarımızda sızdırmaz, kilitli kapak kullanıyoruz.

${img(IMAGES.dondurmaTabela)}

## Yolda bardak biriktir

Uygulamadaki QR kodun her şubede geçerli. Hangi şehirde olursan ol, kartına bardak eklemeye devam edersin.

> Bazı hikâyeler bir yudumla başlar, bir sonraki şubede devam eder.

Senin yol hikâyeni merak ediyoruz — yorumlarda paylaş, en güzel hikâyeyi sosyal medya hesabımızda paylaşalım.`,
  },
  {
    slug: "kahvene-en-iyi-eslik-eden-tatlilar",
    title: "Frambuazlı Cheesecake mı, Tiramisu mı? Kahvene en iyi eşlik eden tatlılar",
    excerpt: "Doğru tatlı, kahvenin tadını iki katına çıkarır. Vitrinimizdeki tatlıları menüdeki kahvelerle eşleştirdik.",
    cover: IMAGES.tiramisuLatte,
    category: "Tatlı & Eşleşme",
    tags: ["tatlı", "eşleşme", "san sebastian", "tiramisu"],
    question: "Senin favori ikilin hangisi?",
    published: 45,
    body: `Tatlı ve kahve eşleştirmesi, şarap eşleştirmesinden daha az ciddi ama en az onun kadar keyifli.

## Frambuazlı Cheesecake + Monarch Filtre Kahve

Kremsi ve hafif tuzlu cheesecake, filtre kahvenin meyvemsi asiditesiyle dengelenir. Ağızda ağırlık bırakmaz.

## Tiramisu + Espresso Italiano

Yoğun çikolataya yoğun espresso. Acılık ile tatlılık birbirini yumuşatır.

${img(IMAGES.kardanAdamMocha)}

## Makaron Tabağı + Flat White

Fındık pralin ile sütlü kahvenin uyumu klasik ama hiç eskimiyor.

## Lemon Tart + Iced Latte

Yürürken yemek isteyenler için. İkisi de tek elde taşınır!

> Kural basit: Tatlı ne kadar yoğunsa, kahve o kadar sade olsun.`,
  },
  {
    slug: "berry-hibiscus-frozen-kahve-icmeyenler-icin",
    title: "Berry Hibiscus Frozen: Kahve içmeyenler için bile bir sebep",
    excerpt: "Her masada kahve içmeyen bir arkadaş vardır. Onun için menümüze rengârenk bir içecek ekledik.",
    cover: IMAGES.berryCheesecake,
    category: "Menüden",
    tags: ["frozen", "kahvesiz", "yeni ürün"],
    question: "Menüye bir kahvesiz içecek daha ekleyecek olsak ne olsun?",
    published: 58,
    body: `Berry Hibiscus Frozen yaz için tasarlandı ama kışın da en çok satan soğuk içeceğimiz olmaya devam ediyor.

## İçinde ne var?

- Orman meyvesi püresi (çilek, böğürtlen, ahududu)
- Soğuk demlenmiş hibiskus çayı
- Buz ve bir tutam lime

## Neden hibiskus?

Hibiskus hem doğal kırmızı rengini hem de hafif ekşi tadını içeceğe katıyor. Şeker ihtiyacını azaltıyor, ferahlığı artırıyor.

> İpucu: Makaron Tabağı ile dene. Çikolata ve meyve, beklenmedik bir uyum.`,
  },
  {
    slug: "dragon-fruit-ve-lemon-tart",
    title: "Yazın en ferah ikilisi: Dragon Fruit ve Lemon Tart",
    excerpt: "Yaz menüsüne eklediğimiz ikili beklediğimizden çok daha fazla sevildi. İşte Dragon Fruit ve Lemon Tart'ın hikâyesi.",
    cover: IMAGES.dragonFruit,
    category: "Monarch'tan Haberler",
    tags: ["yaz menüsü", "tatlı", "kampanya"],
    question: "Lemon Tart kalıcı menüde kalsın mı?",
    published: 41 + 0.5,
    body: `Her şey bir soruyla başladı: Sıcak bir yaz öğleden sonrasına en çok ne yakışır?

## Dragon Fruit

Ejder meyvesi, orman meyveleri ve bol buz. Kahvesiz, ferah ve rengârenk. Yazın ilk ayında 1.200'den fazla sattı.

## Lemon Tart

Tereyağlı tart hamuru, ipeksi limon kreması ve taze limon dilimi. Dragon Fruit'in meyvemsi tadını ekşi bir dokunuşla tamamlıyor.

> Kampanya bitti ama Lemon Tart kalıyor — sizden gelen yoğun istek üzerine kalıcı menümüzde.`,
  },
  {
    slug: "monarch-kahve-sehri",
    title: "Monarch Coffee City: Bir şehir, bin bardak",
    excerpt: "Retro afişimizin arkasındaki fikir: Şehrin her köşesinde bir Monarch bardağı.",
    cover: IMAGES.bubbleLatte,
    category: "Monarch'tan Haberler",
    tags: ["coffee city", "kampanya"],
    question: "Bir sonraki şubemizi hangi semtte görmek istersin?",
    draft: true,
    body: `Coffee City kampanyamızın afişi 80'lerin şehir posterlerinden ilham aldı.

## Fikir

Şehrin farklı noktalarında Monarch bardağıyla çekilmiş fotoğrafları topluyoruz.

## Nasıl katılırım?

- Bardağınla bir fotoğraf çek
- Sosyal medyada bizi etiketle
- Her hafta seçilen 5 fotoğrafın sahibine bir hafta boyunca ücretsiz kahve

(Taslak — kampanya tarihleri netleşince güncellenecek.)`,
  },
  {
    slug: "yeni-yil-yeni-demler-2027",
    title: "Yeni yıl, yeni demler: 2027'de menümüze gelecekler",
    excerpt: "Ocak ayında menüye üç yeni içecek ve bir yeni çekirdek ekliyoruz. İlk ipuçları burada.",
    cover: IMAGES.aralikBardaklar,
    category: "Monarch'tan Haberler",
    tags: ["yeni yıl", "menü", "duyuru"],
    question: "Hangi içeceğin menüye gelmesini istersin?",
    scheduled: 5,
    body: `2026'yı sizinle birlikte binlerce bardakla kapattık. 2027 için hazırlıklar çoktan başladı.

## Yeni çekirdek

Etiyopya'dan, çiçeksi ve çay benzeri bir tek köken. Filtre kahve severler için.

## Üç yeni içecek

- Fındıklı Mocha
- Tarçınlı Oat Latte
- Narlı Frozen

> Tarihleri ve fiyatları ocak başında uygulamadan duyuracağız. Bildirimlerini açık tut!`,
  },
];

const blog_posts = POSTS_SRC.map((p, i) => {
  const pid = id();
  const publishedAt = p.draft ? null : p.scheduled ? daysAhead(p.scheduled, 10) : daysAgo(p.published, 10);
  const createdAt = p.scheduled ? daysAgo(1, 16) : p.draft ? daysAgo(3, 14) : daysAgo((p.published || 0) + 2, 15);
  const row = {
    id: pid,
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    cover_image: p.cover,
    cover_w: W,
    cover_h: DIM[p.cover],
    body: p.body,
    category: p.category,
    tags: p.tags,
    question: p.question,
    reading_minutes: 1,
    featured: i < 8,
    is_published: !p.draft,
    published_at: publishedAt,
    unpublish_at: null,
    sort_order: 0,
    author_name: i % 3 === 1 ? "Selin Acar · Barista" : "Monarch Coffee",
    created_by: i % 3 === 1 ? STAFF[2].id : STAFF[4].id,
    created_at: createdAt,
    updated_at: p.draft ? hoursAgo(5) : publishedAt && Date.parse(publishedAt) < Date.now() ? publishedAt : createdAt,
  };
  row.reading_minutes = readingMinutes(row);
  return row;
});

// =============================================================================
// blog_comments
// =============================================================================

const GENERIC_COMMENTS = [
  "Çok keyifli bir yazı olmuş, elinize sağlık!",
  "Bunu okuduktan sonra hemen bir kahve söyleyesim geldi ☕",
  "Şubedeki baristalar da hep çok bilgili, yazıların devamını bekliyorum.",
  "Monarch Latte benim için hâlâ bir numara.",
  "Bu kadar emek verildiğini bilmiyordum, artık kahvemi daha bir keyifle içeceğim.",
  "Güzel anlatım, kısa ve öz. Teşekkürler!",
  "Bir dahaki yazıda Cold Brew tarifini de paylaşır mısınız?",
  "Uygulamada blog bölümünü yeni keşfettim, çok güzel fikir.",
  "Bu yazıyı arkadaşıma da gönderdim 😊",
  "Şubeye her gidişimde yeni bir şey öğreniyorum, şimdi de buradan.",
  "Fotoğraflar harika, kim çekiyor merak ettim.",
  "Keşke her hafta bir yazı gelse!",
];

const POST_COMMENTS = {
  "love-me-yilbasi-bardaklarimizin-hikayesi": [
    "Raspberry Macaron Iced Latte'yi dün denedim, bayıldım! Bardağı da sakladım 😍",
    "Kırmızı bardaklar o kadar güzel ki fotoğrafını çekmeden içemedim.",
    "Dragon Fruit biraz daha az tatlı olabilir mi? Yine de çok güzel.",
    "Yılbaşına kadar her gün bir tane içeceğim galiba.",
  ],
  "her-sey-bir-cekirdekle-baslar": [
    "Dokuz ay yolculuk yaptığını bilmiyordum, inanılmaz.",
    "Yıkanmış ve doğal işlenmiş farkını şubede tadım olarak yapsanız çok güzel olur.",
  ],
  "indonesia-sumatra-toprak-kakao-ve-yagmur": [
    "French press ile denedim, tarif tam oturdu. Teşekkürler!",
    "Yirgacheffe paketini öğütülmüş alabiliyor muyuz?",
  ],
  "kavruldukca-ruhunu-kesfeder": [
    "Ben koyu kavrum tarafındayım, Espresso Italiano tam bana göre.",
    "Açık kavrum bir filtre kahve de olsa menüde harika olurdu.",
  ],
  "evde-filtre-kahve-demlemenin-5-kurali": [
    "Ön demleme adımını hep atlıyormuşum, fark gerçekten büyük!",
    "1:16 oranını denedim, şubedekine çok yakın oldu.",
    "Hangi öğütücüyü önerirsiniz?",
  ],
  "her-yudumda-bir-yol-hikayesi": [
    "Yeni kapaklar gerçekten dökülmüyor, araba koltuğu teşekkür ediyor 😅",
    "Çevlik sahiline inmeden önce her hafta sonu durağım sizsiniz.",
  ],
  "kahvene-en-iyi-eslik-eden-tatlilar": [
    "Frambuazlı Cheesecake + filtre kahve ikilisi gerçekten efsane.",
    "Tiramisu'ı espresso ile denemedim, bir dahakine kesin!",
    "Makaron Tabağı'yi biraz daha sık bulundurabilir misiniz, hep bitmiş oluyor.",
  ],
  "berry-hibiscus-frozen-kahve-icmeyenler-icin": [
    "Kahve içmeyen kız arkadaşım artık her gün gelmek istiyor 😄",
    "Kışın da menüde olması harika.",
  ],
  "dragon-fruit-ve-lemon-tart": [
    "Lemon Tart kalıcı olsun lütfen!!",
    "Dragon Fruit + Lemon Tart ikilisi yazın en iyisi 🍋",
  ],
};

const REPLIES = [
  "Kesinlikle katılıyorum!",
  "Aynen, ben de aynısını düşündüm.",
  "Bence de çok iyi fikir 👍",
  "Geçen hafta ben de denedim, harikaydı.",
  "Haha aynı durumdayım 😄",
  "Bunu ben de merak ediyordum.",
];

const blog_comments = [];
blog_posts
  .filter((p) => p.is_published && Date.parse(p.published_at) < Date.now())
  .forEach((p, pi) => {
    const specific = POST_COMMENTS[p.slug] || [];
    const ageDays = (Date.now() - Date.parse(p.published_at)) / T.DAY;
    const nTop = Math.max(specific.length, r.int(3, 8) - (pi > 5 ? 2 : 0));
    const pool = [...specific, ...r.shuffle(GENERIC_COMMENTS)].slice(0, nTop);
    pool.forEach((body, ci) => {
      const user = CUSTOMERS[r.int(0, CUSTOMERS.length - 1)];
      const created = new Date(Date.parse(p.published_at) + r() * Math.min(ageDays, 10) * T.DAY);
      const cid = id();
      blog_comments.push({
        id: cid,
        post_id: p.id,
        user_id: user.id,
        parent_id: null,
        body,
        created_at: created.toISOString(),
        edited_at: ci === 2 ? new Date(created.getTime() + 12 * T.MIN).toISOString() : null,
      });
      if (r() < 0.38) {
        const nRep = r.int(1, 2);
        for (let k = 0; k < nRep; k++) {
          const replier = CUSTOMERS[r.int(0, CUSTOMERS.length - 1)];
          const rc = new Date(Math.min(Date.now() - 5 * T.MIN, created.getTime() + (k + 1) * r.int(20, 600) * T.MIN));
          blog_comments.push({
            id: id(),
            post_id: p.id,
            user_id: replier.id,
            parent_id: cid,
            body: r.pick(REPLIES),
            created_at: rc.toISOString(),
            edited_at: null,
          });
        }
      }
    });
  });

// =============================================================================
// legal_documents
// =============================================================================

const legal_documents = LEGAL_DOCUMENTS.map((d, i) => ({
  id: `legal-${d.type}`,
  type: d.type,
  title: d.title,
  content: d.content,
  version: d.version,
  created_at: daysAgo(300),
  updated_at: daysAgo(i === 0 ? 18 : 33, 16),
}));

// =============================================================================
// feedback + feedback_messages
// =============================================================================
// Her konuşma: kullanıcı (CUSTOMERS indeksi), tür, başlangıç (gün önce + saat),
// mesajlar [gönderen, metin, başlangıçtan dakika], çözüldü mü, son kullanıcı
// mesajları okunmamış mı.

const THREADS = [
  {
    cust: 0, type: "complaint", start: () => minutesAgo(48), unread: true,
    msgs: [
      ["u", "Merhaba, bugün öğlen aldığım Monarch Latte ılıktı. Kasada söyledim ama yoğunluktan herhalde duyulmadı. Normalde hep çok güzel olduğu için yazmak istedim.", 0],
      ["u", "Bu arada bardağım da karta eklenmedi galiba, QR okutmuştum.", 6],
    ],
  },
  {
    cust: 41, type: "music", start: () => hoursAgo(3.2), unread: true,
    msgs: [
      ["u", "Akşam 8'den sonra müziğin sesi çok yükseliyor, ders çalışan bir sürü öğrenci var. Biraz kısılabilir mi?", 0],
    ],
  },
  {
    cust: 57, type: "complaint", start: () => hoursAgo(7.5), unread: true,
    msgs: [
      ["u", "Sabah 08.30 civarı sıra çok uzundu, 20 dakika bekledim. İşe geç kaldım.", 0],
      ["a", "Merhaba, yaşadığın gecikme için gerçekten çok üzgünüz. Sabah 8–9 arası için ikinci bir barista planlıyoruz. Bir sonraki kahven bizden, hesabına tanımladık.", 42],
      ["u", "Teşekkür ederim, ilginiz çok güzel 🙏", 95],
      ["u", "Uygulamadan önceden sipariş verme özelliği gelirse sabahları çok işe yarar bence.", 97],
    ],
  },
  {
    cust: 88, type: "student_verification", start: () => hoursAgo(26), unread: true,
    msgs: [
      ["u", "Red sebebi: Belge okunaklı değil.\n\nMerhaba, öğrenci belgemi tekrar yükledim ama yine reddedilmiş. e-Devlet'ten aldığım barkodlu belgeyi PDF'ten ekran görüntüsü olarak yükledim. Nasıl yüklemeliyim?", 0],
      ["a", "Merhaba! Ekran görüntüsünde barkod bulanık çıkmış. Belgeyi telefonda tam ekran açıp kenarları görünecek şekilde fotoğraflarsan hemen onaylıyoruz.", 55],
      ["u", "Tamam, şimdi tekrar yükledim. Kontrol edebilir misiniz?", 1420],
    ],
  },
  {
    cust: 1, type: "suggestion", start: () => daysAgo(2, 10), resolved: true,
    msgs: [
      ["u", "Yulaf sütü seçeneği gelebilir mi? Laktoz intoleransım var ve latte içemiyorum.", 0],
      ["a", "Merhaba Mert! Çok güzel haber: Önümüzdeki hafta itibarıyla tüm şubelerde yulaf ve badem sütü seçeneğimiz olacak. Ekstra ücreti de yok 🌱", 64],
      ["u", "Harika! İlk Monarch Latte'yi yulaf sütüyle ben içeceğim o zaman 😄", 80],
      ["a", "Bekliyoruz! ☕", 86],
    ],
  },
  {
    cust: 2, type: "satisfaction", start: () => daysAgo(1, 18), resolved: true,
    msgs: [
      ["u", "Kırmızı Aralık bardakları çok tatlı olmuş! Instagram'da paylaştım, bir sürü kişi nereden aldığımı sordu 😍", 0],
      ["a", "Zeynep çok teşekkürler! Paylaşımını gördük, hikâyemizde de paylaştık 💚 Raspberry Macaron Iced Latte'yi de denedin mi?", 35],
      ["u", "Denedim, favorim oldu bile!", 52],
    ],
  },
  {
    cust: 12, type: "coffee_drinks", start: () => daysAgo(3, 15), resolved: true,
    msgs: [
      ["u", "Berry Hibiscus Frozen kış menüsünde kalacak mı? Kahve içmiyorum ve tek favorim o.", 0],
      ["a", "Merhaba! Evet, Berry Hibiscus Frozen tüm kış menüde kalıyor. Makaron Tabağı ile denemeni öneririz 😊", 28],
      ["u", "Süper, teşekkürler!", 40],
    ],
  },
  {
    cust: 23, type: "app", start: () => daysAgo(4, 12), resolved: true,
    msgs: [
      ["u", "Dün akşam QR okuttum ama bardak eklenmedi, kartta hâlâ 6 görünüyor.", 0],
      ["a", "Merhaba, kontrol ettik: kasadaki cihazın internet bağlantısı kısa süre kopmuş. Eksik bardağını kartına ekledik, şu an 7 görünüyor olmalı.", 47],
      ["u", "Evet şimdi göründü, çok teşekkürler 👍", 61],
    ],
  },
  {
    cust: 34, type: "staff", start: () => daysAgo(5, 17), resolved: true,
    msgs: [
      ["u", "Barista Selin Hanım'a ayrıca teşekkür etmek istiyorum. Siparişimi karıştırdığımda sabırla yardım etti ve kahve hakkında çok güzel öneriler verdi.", 0],
      ["a", "Bu güzel mesaj için çok teşekkür ederiz! Selin'e ilettik, çok mutlu oldu 💚", 22],
    ],
  },
  {
    cust: 45, type: "cleanliness", start: () => daysAgo(6, 13), resolved: true,
    msgs: [
      ["u", "Lavabodaki sabun bitmişti, öğleden sonra 2 civarı.", 0],
      ["a", "Bildirdiğin için teşekkürler. Vardiya kontrol listesine saatlik lavabo kontrolü ekledik.", 31],
    ],
  },
  {
    cust: 61, type: "comfort", start: () => daysAgo(7, 11),
    msgs: [
      ["u", "Bilgisayarla çalışmak için geliyorum ama priz olan masa sayısı çok az. Pencere kenarına priz eklenebilir mi?", 0],
      ["a", "Haklısın, en çok gelen taleplerden biri. Ocak ayında pencere kenarındaki tezgâha 6 priz ve USB-C şarj noktası ekleniyor.", 120],
      ["u", "Harika haber, sabırsızlıkla bekliyorum.", 145],
    ],
  },
  {
    cust: 70, type: "payment", start: () => daysAgo(8, 9), resolved: true,
    msgs: [
      ["u", "Temassız ödeme bu sabah iki kere çalışmadı, nakit vermek zorunda kaldım.", 0],
      ["a", "Merhaba, POS cihazında sabah güncelleme yapılmış ve kısa süreli kesinti yaşanmış. Şu an sorun yok. Yaşattığımız aksaklık için özür dileriz.", 58],
    ],
  },
  {
    cust: 79, type: "food_desserts", start: () => daysAgo(9, 20),
    msgs: [
      ["u", "Akşam 8'de geldim Frambuazlı Cheesecake bitmişti, geçen hafta da aynıydı 😕", 0],
      ["a", "Üzgünüz! Frambuazlı Cheesecake'ı günde iki kez hazırlıyoruz ama akşamları yetişmiyor. Bu haftadan itibaren akşam üretimini artırıyoruz. Uygulamadan da rezerve edebilirsin.", 40],
      ["u", "Rezerve etme seçeneğini bilmiyordum, teşekkürler!", 75],
    ],
  },
  {
    cust: 95, type: "store_products", start: () => daysAgo(10, 14), resolved: true,
    msgs: [
      ["u", "Ethiopia Yirgacheffe paketini French press için öğütülmüş alabilir miyim?", 0],
      ["a", "Elbette! Kasada söylemen yeterli, istediğin öğütme kalınlığında hazırlıyoruz. French press için kalın öğütüm öneririz.", 18],
    ],
  },
  {
    cust: 102, type: "garden", start: () => daysAgo(12, 19),
    msgs: [
      ["u", "Bahçede oturmayı çok seviyoruz ama akşamları çok soğuk. Isıtıcı konabilir mi?", 0],
      ["a", "Merhaba! Bahçeye iki adet ısıtıcı siparişi verdik, bu hafta içinde kuruluyor. Battaniyeler de geliyor 🧣", 66],
    ],
  },
  {
    cust: 18, type: "admin_message", start: () => daysAgo(13, 10), admin: true, resolved: true,
    msgs: [
      ["a", "Merhaba! Doğum günün kutlu olsun 🎂 Bugün dilediğin bir içecek bizden — kasada uygulamandaki hediye kahveni göstermen yeterli.", 0],
      ["u", "Çok teşekkür ederim, ne güzel bir sürpriz! Akşam uğrayacağım 😊", 34],
    ],
  },
  {
    cust: 66, type: "admin_message", start: () => daysAgo(15, 16), admin: true, resolved: true,
    msgs: [
      ["a", "Merhaba, dün akşam pencere kenarındaki masada siyah bir şemsiye ve kablosuz kulaklık kutusu unutulmuş. Kayıtlara göre o saatte siz oradaydınız — sizin olabilir mi?", 0],
      ["u", "Evet kulaklık benim! Çok teşekkürler, yarın sabah alırım.", 25],
      ["a", "Kasada sizi bekliyor 👍", 31],
    ],
  },
  {
    cust: 110, type: "other", start: () => daysAgo(17, 11), resolved: true,
    msgs: [
      ["u", "Şirketimizle 12 kişilik bir sabah toplantısı yapmak istiyoruz. Rezervasyon ve toplu sipariş mümkün mü?", 0],
      ["a", "Merhaba! Hafta içi 08.00–11.00 arası üst kattaki alanı ayırabiliyoruz. Tarih ve kişi sayısını yazarsan toplu sipariş menüsünü iletelim.", 90],
      ["u", "Önümüzdeki salı 09.00 için 12 kişi. Menüyü bekliyorum.", 130],
      ["a", "Rezervasyonun oluşturuldu ✅ Menüyü e-posta adresine gönderdik.", 180],
    ],
  },
  {
    cust: 120, type: "suggestion", start: () => daysAgo(19, 21),
    msgs: [
      ["u", "Uygulamadan sipariş verip gelince hazır almak mümkün olsa çok iyi olurdu.", 0],
      ["a", "Önerin için teşekkürler! Mobil sipariş özelliği yol haritamızda; şu an test ediyoruz. Hazır olduğunda ilk sizlere duyuracağız.", 600],
    ],
  },
  {
    cust: 131, type: "app", start: () => daysAgo(22, 13), resolved: true,
    msgs: [
      ["u", "Kampanya bildirimlerini kapatmak istiyorum ama ayarlarda bulamadım.", 0],
      ["a", "Merhaba! Profil → Bildirim Tercihleri'nden 'Kampanyalar' anahtarını kapatabilirsin. Bardak ve hediye bildirimleri açık kalır.", 26],
      ["u", "Buldum, teşekkürler.", 40],
    ],
  },
  {
    cust: 140, type: "coffee_drinks", start: () => daysAgo(25, 9), resolved: true,
    msgs: [
      ["u", "Bugünkü Espresso Italiano her zamankinden çok daha acıydı.", 0],
      ["a", "Geri bildirimin için teşekkürler. Sabah değirmen ayarı fazla ince kalmış; düzelttik. Bir sonraki espresson bizden ☕", 50],
    ],
  },
  {
    cust: 7, type: "suggestion", start: () => daysAgo(28, 15), resolved: true,
    msgs: [
      ["u", "Sadakat kartında 10 bardak biraz fazla, 8 olsa daha motive edici olur bence 😊", 0],
      ["a", "Önerini değerlendirmeye aldık! Bu arada Gold Cup seviyesine geçenlere ek ikramlar başlıyor, takipte kal.", 140],
    ],
  },
];

const feedback = [];
const feedback_messages = [];
THREADS.forEach((t) => {
  const user = CUSTOMERS[t.cust];
  const fid = id();
  const start = t.start();
  const msgs = t.msgs.map(([s, text, off]) => ({
    sender: s === "u" ? "user" : "admin",
    message: text,
    created_at: at(start, off),
  }));
  const lastAt = msgs[msgs.length - 1].created_at;
  // Okunmamış: konuşmanın sonundaki kullanıcı mesajları (yönetici henüz açmadı).
  let tailUser = 0;
  if (t.unread) for (let i = msgs.length - 1; i >= 0 && msgs[i].sender === "user"; i--) tailUser++;
  feedback.push({
    id: fid,
    user_id: user.id,
    type: t.type,
    message: msgs[0].message,
    is_resolved: !!t.resolved,
    is_closed: false,
    admin_response: null,
    responded_at: null,
    created_at: start,
    updated_at: lastAt,
    last_message_at: lastAt,
  });
  msgs.forEach((m, i) => {
    const isUnread = m.sender === "user" && i >= msgs.length - tailUser;
    const next = msgs[i + 1];
    feedback_messages.push({
      id: id(),
      feedback_id: fid,
      sender: m.sender,
      sender_id: m.sender === "user" ? user.id : (i % 2 ? STAFF[1].id : ADMIN.id),
      message: m.message,
      // Kullanıcı mesajı: yönetici sonraki cevaptan önce okudu. Yönetici mesajı:
      // kullanıcı bir sonraki mesajını yazmadan önce okudu.
      read_at: isUnread ? null : next ? at(next.created_at, -1) : m.sender === "user" ? at(m.created_at, 5) : at(m.created_at, 20),
      created_at: m.created_at,
    });
  });
});
// Gelecekte kalan "okundu" zamanı olmasın.
feedback_messages.forEach((m) => {
  if (m.read_at && Date.parse(m.read_at) > Date.now()) m.read_at = m.sender === "admin" ? null : nowIso();
});

// =============================================================================
// app_events — yalnız sohbet başlığındaki "Son görülme" için
// =============================================================================
const app_events = [];
THREADS.forEach((t, i) => {
  const c = CUSTOMERS[t.cust];
  const fid = feedback[i].id;
  // Son görülme: konuşmadaki son kullanıcı mesajından biraz sonra.
  const lastUser = feedback_messages
    .filter((m) => m.feedback_id === fid && m.sender === "user")
    .reduce((mx, m) => Math.max(mx, Date.parse(m.created_at)), 0);
  const seen = Math.min(lastUser + r.int(3, 40) * T.MIN, Date.now() - r.int(3, 12) * T.MIN);
  app_events.push({
    id: `evc-fb-${i + 1}`,
    user_id: c.id,
    session_id: `s-fb-${i + 1}`,
    name: "app_open",
    props: {},
    platform: c.platform,
    app_version: c.app_version,
    created_at: new Date(seen).toISOString(),
  });
});

// =============================================================================
// RPC'ler
// =============================================================================

function threadsOf(db) {
  const profiles = db.profiles || [];
  return (db.feedback || [])
    .map((f) => {
      const p = profiles.find((x) => x.id === f.user_id) || CUSTOMERS.find((x) => x.id === f.user_id) || {};
      const msgs = (db.feedback_messages || [])
        .filter((m) => m.feedback_id === f.id)
        .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
      const last = msgs[msgs.length - 1];
      return {
        id: f.id,
        user_id: f.user_id,
        type: f.type,
        message: f.message,
        is_resolved: !!f.is_resolved,
        is_closed: !!f.is_closed,
        created_at: f.created_at,
        last_message_at: f.last_message_at || f.created_at,
        first_name: p.first_name || null,
        last_name: p.last_name || null,
        email: p.email || null,
        msg_count: msgs.length,
        unread_count: msgs.filter((m) => m.sender === "user" && !m.read_at).length,
        last_sender: last?.sender || null,
        last_message: last?.message || null,
      };
    })
    .sort((a, b) => Date.parse(b.last_message_at) - Date.parse(a.last_message_at));
}

function addAdminMessage(db, ctx, feedbackId, text) {
  const ts = nowIso();
  const row = {
    id: uuidFrom(rng(Date.now() ^ Math.floor(Math.random() * 1e9))),
    feedback_id: feedbackId,
    sender: "admin",
    sender_id: ctx.user.id,
    message: text,
    read_at: null,
    created_at: ts,
  };
  db.feedback_messages = db.feedback_messages || [];
  db.feedback_messages.push(row);
  return { row, ts };
}

const rpc = {
  feedback_threads: (_args, ctx) => threadsOf(ctx.db),

  feedback_mark_read: ({ p_feedback_id }, ctx) => {
    const ts = nowIso();
    (ctx.db.feedback_messages || []).forEach((m) => {
      if (m.feedback_id === p_feedback_id && m.sender === "user" && !m.read_at) m.read_at = ts;
    });
    return null;
  },

  feedback_admin_message: ({ p_feedback_id, p_message, p_close }, ctx) => {
    const text = String(p_message || "").trim();
    if (!text) return { success: false, message: "Mesaj boş olamaz" };
    const f = (ctx.db.feedback || []).find((x) => x.id === p_feedback_id);
    if (!f) return { success: false, message: "Konuşma bulunamadı" };
    const { row, ts } = addAdminMessage(ctx.db, ctx, f.id, text);
    // Admin cevap yazınca kullanıcının bekleyen mesajları da okunmuş sayılır.
    ctx.db.feedback_messages.forEach((m) => {
      if (m.feedback_id === f.id && m.sender === "user" && !m.read_at) m.read_at = ts;
    });
    Object.assign(f, { last_message_at: ts, updated_at: ts, is_closed: !!p_close });
    return { success: true, message_id: row.id, push_sent: true, notification_created: true };
  },

  feedback_admin_start: ({ p_user_id, p_message }, ctx) => {
    const text = String(p_message || "").trim();
    if (!text) return { success: false, message: "Mesaj boş olamaz" };
    const db = ctx.db;
    const exists = (db.profiles || []).some((p) => p.id === p_user_id) || CUSTOMERS.some((c) => c.id === p_user_id);
    if (!exists) return { success: false, message: "Kullanıcı bulunamadı" };
    db.feedback = db.feedback || [];
    let f = db.feedback.find((x) => x.user_id === p_user_id && x.type === "admin_message" && !x.is_closed);
    const ts = nowIso();
    if (!f) {
      f = {
        id: uuidFrom(rng(Date.now() ^ 0x5bd1e995)),
        user_id: p_user_id,
        type: "admin_message",
        message: text,
        is_resolved: false,
        is_closed: false,
        admin_response: null,
        responded_at: null,
        created_at: ts,
        updated_at: ts,
        last_message_at: ts,
      };
      db.feedback.unshift(f);
    }
    addAdminMessage(db, ctx, f.id, text);
    Object.assign(f, { last_message_at: ts, updated_at: ts });
    return { success: true, feedback_id: f.id, push_sent: true };
  },
};

// =============================================================================
// Edge function: media-upload (yalnız "release" — yükleme lib/media.js'te yerel)
// =============================================================================
const functions = {
  "media-upload": (body) => {
    if (body?.action === "release") return { ok: true, released: false, reason: "demo" };
    return { ok: true, url: IMAGES.yesilYilbasiBardak };
  },
};

// =============================================================================
// Tablo kancaları — tetikleyici / cascade davranışları
// =============================================================================
const tableHooks = {
  blog_posts: (op, rows, db) => {
    if (op === "delete") {
      const gone = new Set(rows.map((p) => p.id));
      db.blog_comments = (db.blog_comments || []).filter((c) => !gone.has(c.post_id));
      return;
    }
    if (op === "insert" || op === "update" || op === "upsert") {
      const ts = nowIso();
      rows.forEach((p) => {
        p.updated_at = ts;
        if (p.is_published && !p.published_at) p.published_at = ts;
      });
    }
  },
  blog_comments: (op, rows, db) => {
    if (op !== "delete") return;
    const gone = new Set(rows.map((c) => c.id));
    db.blog_comments = (db.blog_comments || []).filter((c) => !gone.has(c.parent_id));
  },
  feedback: (op, rows, db) => {
    if (op !== "delete") return;
    const gone = new Set(rows.map((f) => f.id));
    db.feedback_messages = (db.feedback_messages || []).filter((m) => !gone.has(m.feedback_id));
  },
  home_content: (op, rows) => {
    if (op === "upsert" || op === "update") {
      const ts = nowIso();
      rows.forEach((r2) => (r2.updated_at = ts));
    }
  },
};

export default {
  tables: {
    home_content,
    blog_posts,
    blog_comments,
    legal_documents,
    feedback,
    feedback_messages,
    app_events,
  },
  rpc,
  functions,
  tableHooks,
};

// Diğer modüllerin (ör. analiz) aynı yazıları kullanabilmesi için.
export const BLOG_POSTS = blog_posts;
