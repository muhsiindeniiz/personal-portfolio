// İÇERİK & GERİ BİLDİRİM alanı — Anasayfa İçeriği (home_content), Mayor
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
    id: "car-loveme",
    title: "Taş fırında kış lezzetleri",
    subtitle: "Yeni · Kış menüsü",
    text: "Dört Peynirli ve Mayor Special Pizza taş fırından sıcak sıcak. Mozzarella uzadıkça uzuyor!",
    image: IMAGES.pizzaPeynir,
    gradient: ["#7A0F1C", "#C0392B"],
    title_en: "Winter flavours from the stone oven",
    subtitle_en: "New · Winter menu",
    text_en: "Four Cheese and Mayor Special Pizza, straight from our stone oven.",
  },
  {
    id: "car-coffeecity",
    title: "Mayor Tahta Sunum",
    subtitle: "Paylaşınca daha lezzetli",
    text: "Kalabalık gel, tahtayı ortaya al. Hafta sonu masalarının yıldızı Mayor Tahta Sunum seni bekliyor.",
    image: IMAGES.tahtaSunum,
    gradient: ["#074732", "#129454"],
    title_en: "Mayor Sharing Board",
    subtitle_en: "Better when shared",
  },
  {
    id: "car-brownie",
    title: "Tatlı + kahve haftası",
    subtitle: "%20 indirim",
    text: "Tiramisu ya da Sufle yanında Latte ikilisi hafta sonuna kadar indirimli.",
    image: IMAGES.tatliKahve,
    gradient: ["#3B2314", "#6F4E37"],
    title_en: "Dessert + coffee week",
    subtitle_en: "20% off",
  },
  {
    id: "car-frozen",
    title: "Meyve Kokteyli",
    subtitle: "Taze ve ferah",
    text: "Mevsim meyveleriyle hazırlanan kokteylimiz pizzanın yanına en ferah eşlikçi.",
    image: IMAGES.meyveKokteyl,
    gradient: ["#8E1B3A", "#D35470"],
  },
  {
    id: "car-ogrenci",
    title: "Öğrencilere her gün %15",
    subtitle: "Öğrenci kartı",
    text: "Öğrenci belgeni uygulamadan doğrula, tüm pizza ve makarnalarda indirimin hemen tanımlansın.",
    image: IMAGES.pizzaDilim,
    gradient: ["#074732", "#129454"],
    title_en: "15% off for students, every day",
    subtitle_en: "Student card",
  },
  {
    id: "car-barista",
    title: "",
    subtitle: "",
    text: "",
    image: IMAGES.pizzaServis,
    gradient: ["#074732", "#129454"],
  },
];

const posters = [
  {
    id: "pos-yeniyil",
    image: IMAGES.mekanFettuccine,
    title: "Yeni yıl Mayor'da başlıyor",
    body:
      "Mekânımız yılbaşı ışıklarıyla süslendi! 31 Aralık akşamı 01.00'e kadar açığız; gece yarısı her masaya Sufle ikramımız var. Yeni yıla taş fırından yeni çıkmış bir pizzayla gir.",
    title_en: "Ring in the new year at Mayor",
  },
  {
    id: "pos-yol",
    image: IMAGES.penne,
    title: "Acıyı sevenlere: Penne Arrabbiata",
    body:
      "Domates, sarımsak ve pul biberle her sabah taze hazırlanan sosumuz. Uygulamadan QR'ını okut, Mayor Kart'ına damgan eklensin.",
  },
  {
    id: "pos-cekirdek",
    image: IMAGES.wokAlev,
    title: "Alevin dansı: Tavuklu Wok",
    body:
      "Yüksek ateşte saniyeler içinde sotelenen sebzeler ve tavuk, wok tavamızdan masana dumanı tüterek gelir. Sebzeli Wok seçeneğiyle de menüde.",
  },
  {
    id: "pos-kavurma",
    image: IMAGES.fettuccine,
    title: "Kremanın en hafif hâli",
    body: "Fettuccine Alfredo'muz artık taze rendelenmiş parmesan ve ev yapımı kremalı sosla hazırlanıyor.",
  },
  { id: "pos-gunbatimi", image: IMAGES.mekanPizza, title: "", body: "" },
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
  product("pr-latte", "Mayor Special Pizza", "Pizzalar", IMAGES.pizzaServis,
    "İmza pizzamız: taş fırında pişen ince hamur, bol mozzarella, sucuk, mantar, köz biber ve ustamızın özel sosu.", 385,
    { name_en: "Mayor Special Pizza", category_en: "Pizzas", desc_en: "Our signature stone-oven pizza with mozzarella, sucuk, mushrooms and roasted peppers." }),
  product("pr-flatwhite", "Margherita Pizza", "Pizzalar", IMAGES.pizzaUstten,
    "Domates sos, taze mozzarella ve fesleğen. Sadeliğin en lezzetli hâli.", 290, { category_en: "Pizzas" }),
  product("pr-cappuccino", "Karışık Pizza", "Pizzalar", IMAGES.mekanPizza,
    "Sucuk, salam, mantar, mısır, zeytin ve biber. Her dilimde biraz her şey.", 340, { category_en: "Pizzas" }),
  product("pr-espresso", "Sucuklu Pizza", "Pizzalar", IMAGES.pizzaDilim,
    "Bol kasap sucuk ve mozzarella; taş fırında kenarları çıtır çıtır.", 320, { category_en: "Pizzas" }),
  product("pr-filtre", "Dört Peynirli Pizza", "Pizzalar", IMAGES.pizzaPeynir,
    "Mozzarella, cheddar, parmesan ve rokfor. Peynir sevenlerin favorisi.", 360, { category_en: "Pizzas" }),
  product("pr-mocha", "Tavuklu BBQ Pizza", "Pizzalar", IMAGES.pizzaUstten,
    "Izgara tavuk, barbekü sos, kırmızı soğan ve mozzarella. Kış menüsünün yenisi.", 350, { is_new: true, category_en: "Pizzas" }),
  product("pr-icedlatte", "Fettuccine Alfredo", "Makarnalar", IMAGES.fettuccine,
    "Kremalı Alfredo sos, tavuk, mantar ve taze parmesan.", 280, { category_en: "Pasta" }),
  product("pr-coldbrew", "Penne Arrabbiata", "Makarnalar", IMAGES.penne,
    "Domates, sarımsak ve pul biberli acı sos. Üzerine parmesan.", 250, { category_en: "Pasta" }),
  product("pr-berry", "Mayor Burger", "Burgerler", IMAGES.burger,
    "Günlük çekilmiş dana köfte, karamelize soğan, cheddar ve özel Mayor sosu; patates kızartmasıyla.", 310, { category_en: "Burgers" }),
  product("pr-lotus", "Cheeseburger", "Burgerler", IMAGES.burger,
    "Dana köfte, çift cheddar, turşu ve marul; patates kızartmasıyla.", 290, { category_en: "Burgers" }),
  product("pr-oreo", "Tavuklu Wok", "Wok", IMAGES.wokAlev,
    "Yüksek ateşte sotelenmiş tavuk, sebzeler ve noodle; soya ve susam ile.", 270, { is_new: true, category_en: "Wok" }),
  product("pr-sansebastian", "Sebzeli Wok", "Wok", IMAGES.wokAlev,
    "Mevsim sebzeleri ve noodle, tatlı-ekşi wok sosuyla.", 240, { category_en: "Wok" }),
  product("pr-brownie", "Mayor Tahta Sunum", "Paylaşımlık", IMAGES.tahtaSunum,
    "Pizza dilimleri, mini burgerler, patates, soğan halkası ve soslar. 3–4 kişilik paylaşımlık tahta.", 520, { category_en: "Sharing" }),
  product("pr-bardakwaffle", "Meyve Kokteyli", "İçecekler", IMAGES.meyveKokteyl,
    "Mevsim meyveleri, taze sıkım portakal ve buz. Alkolsüz ve ferah.", 150, { category_en: "Drinks" }),
  product("pr-bowlwaffle", "Ev Yapımı Limonata", "İçecekler", IMAGES.meyveKokteyl,
    "Taze sıkılmış limon ve nane; her gün ev yapımı.", 110, { category_en: "Drinks" }),
  product("pr-ferrero", "Latte", "Kahveler", IMAGES.latteTost,
    "Espresso ve ipeksi süt köpüğü. Yemek sonrası keyfin tamamlayıcısı.", 120, { category_en: "Coffee" }),
  product("pr-sumatra", "Kaşarlı Tost", "Atıştırmalıklar", IMAGES.latteTost,
    "Bol kaşarlı, çıtır tost. Latte ile kahvaltılık ikili.", 140, { category_en: "Snacks" }),
  product("pr-italiano", "Tiramisu", "Tatlılar", IMAGES.tatliKahve,
    "Mascarpone kreması, espressoya batırılmış kedi dili ve kakao. Ev yapımı.", 170, { category_en: "Desserts" }),
  product("pr-filterblend", "Sufle", "Tatlılar", IMAGES.tatliKahve,
    "İçi akışkan sıcak çikolatalı sufle, yanında dondurma ile.", 160, { category_en: "Desserts" }),
];

const announcements = [
  {
    id: "ann-vatan",
    title: "Paket servis bölgemiz genişledi",
    text: "Artık Samandağ merkezden Çevlik sahiline kadar paket servis yapıyoruz. Paket siparişlerde de Mayor Kart'ına damga eklenir.",
    icon: "megaphone",
    title_en: "Our delivery area has grown",
  },
  {
    id: "ann-meu",
    title: "Öğrencilere her gün %15",
    text: "Öğrenci doğrulamasını uygulamadan yap, tüm pizza ve makarnalarda %15 indirim kazan.",
    icon: "star",
  },
  {
    id: "ann-saat",
    title: "Yılbaşı çalışma saatleri",
    text: "31 Aralık'ta 11.00–01.00, 1 Ocak'ta 13.00–23.00 arası açığız.",
    icon: "megaphone",
    title_en: "Holiday opening hours",
  },
  {
    id: "ann-cekirdek",
    title: "Yeni: Tavuklu BBQ Pizza",
    text: "Taş fırından yeni lezzet menüde. Bu hafta Tavuklu BBQ Pizza siparişlerinde Mayor Kart'ına +1 damga.",
    icon: "sparkles",
  },
  {
    id: "ann-bardak",
    title: "Kendi kabını getir",
    text: "Paket siparişini kendi saklama kabınla almaya gelene ₺10 indirim. Doğayı birlikte koruyalım.",
    icon: "sparkles",
  },
  {
    id: "ann-dogumgunu",
    title: "Doğum günün bizden",
    text: "Doğum gününde uygulamadaki hediye Margherita Pizza'n seni bekliyor — profilinde doğum tarihin kayıtlı olsun.",
    icon: "gift",
  },
  {
    id: "ann-seviye",
    title: "Yeni seviye: Mayor Gold",
    text: "Yılda 60 damgayı geçenlere Mayor Gold rozeti ve her ay sürpriz ikram.",
    icon: "ribbon",
  },
];

const howItWorks = {
  eyebrow: "Kolay ve keyifli",
  title: "Mayor Kart Nasıl Çalışır?",
  subtitle: "Her siparişin bir damga, her damga ücretsiz pizzaya bir adım. Sadece 3 adımda başla.",
  steps: [
    "Kasadaki QR'ı okut\nSiparişten önce uygulamadaki QR kodunu göster, damgaların otomatik eklensin.",
    "Her siparişte bir damga kazan\nHer sipariş ya da ziyaretin Mayor Kart'ına bir damga ekler; seviyen yükseldikçe ayrıcalıkların artar.",
    "{damga} damga, {bedava} Margherita bedava!\n{damga} damga biriktirdiğinde {bedava} Margherita Pizza bizden.",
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
  [IMAGES.pizzaServis]: 1121, [IMAGES.tatliKahve]: 1522, [IMAGES.wokAlev]: 1149,
  [IMAGES.tahtaSunum]: 1187, [IMAGES.meyveKokteyl]: 1112, [IMAGES.burger]: 1123,
  [IMAGES.pizzaUstten]: 1204, [IMAGES.pizzaPeynir]: 1117, [IMAGES.mekanPizza]: 1528,
  [IMAGES.mekanFettuccine]: 1123, [IMAGES.fettuccine]: 1129, [IMAGES.pizzaDilim]: 1145,
  [IMAGES.latteTost]: 1128, [IMAGES.penne]: 1123,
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
    slug: "tas-firinin-sirri-mayor-special-pizza",
    title: "Taş fırının sırrı: Mayor Special Pizza nasıl doğdu?",
    excerpt: "Menümüzün imza lezzeti bir gece mutfakta, kalan malzemelerle yapılan bir denemeyle başladı. Mayor Special'ın hikâyesini anlatıyoruz.",
    cover: IMAGES.pizzaServis,
    category: "Mayor'dan Haberler",
    tags: ["mayor special", "taş fırın", "pizza", "imza lezzet"],
    question: "Mayor Special'ı hiç denedin mi? Bir malzeme ekleyecek olsan ne olurdu?",
    published: 2,
    body: `Her mutfağın bir imza tabağı vardır. Bizimki, bir kapanış saatinde ustamızın "şunu bir deneyelim" demesiyle doğdu.

## Bir gece, bir deneme

Kapanışa yarım saat kala tezgâhta biraz sucuk, köz biber ve mantar kalmıştı. Ustamız Selin hepsini ince açılmış hamurun üzerine dizdi, üzerine bol mozzarella ve kendi sosunu ekledi. Fırından çıkan pizzayı ekipçe ayakta yedik; ertesi gün menüdeydi.

${img(IMAGES.pizzaPeynir)}

## Neden taş fırın?

Taş fırın 400 °C'nin üzerine çıkar ve ısıyı tabandan eşit verir. Böylece:

- **Hamur:** Altı çıtır, içi yumuşacık kalır.
- **Peynir:** Mozzarella yanmadan erir, uzadıkça uzar.

> Pizza bazen sadece pizza değildir; bir masayı aynı anda gülümseten en kısa yoldur.

## Mayor Kart ile

Mayor Special siparişlerin de Mayor Kart'ına damga olarak eklenir. Kasada QR'ını okutmayı unutma — 5 damgada Margherita Pizza bizden.`,
  },
  {
    slug: "her-sey-hamurla-baslar",
    title: "Her şey hamurla başlar: 48 saatlik bir yolculuk",
    excerpt: "Tabağındaki pizzanın tabanı iki gün önce yoğruldu. Hamurumuzun fırına girene kadar geçtiği yolu adım adım anlattık.",
    cover: IMAGES.pizzaUstten,
    category: "Mutfaktan",
    tags: ["hamur", "mayalanma", "taş fırın"],
    question: "Sen ince hamur mu seversin, kalın kenarlı mı?",
    published: 9,
    body: `Bir pizza hamuru masana gelene kadar ortalama 48 saat bekler. Bu bekleyişin her saati tadı biraz daha şekillendirir.

## 1. Un ve su

Yüksek proteinli İtalyan tipi un, soğuk su, az maya ve deniz tuzu. Hepsi bu — sır ölçüde ve sabırda.

## 2. Soğuk mayalanma

Yoğrulan hamur 48 saat buzdolabında dinlenir. Yavaş mayalanma hamura hafif ekşimsi bir aroma ve hava kabarcıklarıyla dolu bir yapı kazandırır.

${img(IMAGES.pizzaDilim)}

## 3. Elde açma

Hamuru merdaneyle değil, elle açıyoruz. Böylece kenarlardaki hava kaçmaz ve fırında o kabarık, çıtır kenar oluşur.

> Malzemeyi iyi seçmek işin yarısı; diğer yarısı hamura zaman tanımak.

## 4. Taş fırın

Hamur fırına girdiği andan 90 saniye sonra masana hazır. Bu yüzden Margherita'mızın tadı bugün de geçen ayki kadar taze.`,
  },
  {
    slug: "mozzarella-neden-uzar",
    title: "Mozzarella neden uzar? Dört Peynirli Pizza'nın bilimi",
    excerpt: "Fotoğraflarda en çok paylaşılan an: peynirin uzadığı o dilim. Peynirlerimizi nasıl seçtiğimizi ve neden dört farklı peynir kullandığımızı anlattık.",
    cover: IMAGES.pizzaPeynir,
    category: "Mutfaktan",
    tags: ["mozzarella", "peynir", "dört peynirli"],
    question: "Pizzanda en sevdiğin peynir hangisi?",
    published: 16,
    body: `Uzayan peynir şans değil, kimya. Mozzarella'nın protein yapısı ısındığında esneyen ipliklere dönüşür.

## Dört peynir, dört görev

- **Mozzarella:** Uzama ve yumuşaklık
- **Cheddar:** Renk ve hafif keskinlik
- **Parmesan:** Tuzluluk ve derinlik
- **Rokfor:** Karakter — azı karar, çoğu zarar

## Sıcaklık meselesi

Peynir çok yüksek ısıda yağını salar, düşük ısıda erimez. Taş fırınımızın tabanı ile kubbesi arasındaki denge, peynirin tam kıvamında erimesini sağlar.

## Evde nasıl?

Mozzarella'yı fırına girmeden önce oda sıcaklığına getir ve suyunu iyice süz. Sulu peynir hamuru hamurlaştırır — Dört Peynirli'mizi tam olarak bu yüzden süzülmüş peynirle hazırlıyoruz.`,
  },
  {
    slug: "alevin-tadi-wok",
    title: "Alevin tadı: Wok'ta neden yüksek ateş kullanıyoruz?",
    excerpt: "Tavadan yükselen alev sadece gösteri değil. Tavuklu ve Sebzeli Wok'umuzun lezzetini o birkaç saniyelik ateşe borçluyuz.",
    cover: IMAGES.wokAlev,
    category: "Mutfaktan",
    tags: ["wok", "alev", "sebze"],
    question: "Tavuklu Wok mu, Sebzeli Wok mu?",
    published: 23,
    body: `Wok pişirmenin ruhu yüksek ateştir. Birkaç saniyelik fark, tabakta bambaşka bir tat demektir.

## Yüksek ısı

Tavamız ocakta kızgın hâle gelene kadar ısınır. Sebzeler içine girdiğinde haşlanmaz, mühürlenir; rengi ve çıtırlığı korunur.

## O dumanlı aroma

Sos tavanın kenarına değdiğinde kısa bir alev yükselir. Asya mutfağında buna "wok'un nefesi" denir: hafif isli, karamelize bir aroma.

## Sıralama önemli

Önce tavuk, sonra sert sebzeler, en son noodle ve sos. Hepsi iki dakikadan kısa sürer.

> Wok'u hızlı pişiriyoruz ama aceleye getirmiyoruz: her malzeme tavaya kendi sırasında girer.

Bir sonraki ziyaretinde mutfağa yakın bir masaya otur — alevi izlemek de lezzetin bir parçası.`,
  },
  {
    slug: "evde-pizza-yapmanin-5-kurali",
    title: "Evde pizza yapmanın 5 altın kuralı",
    excerpt: "Taş fırının aynısı evde olmaz ama ona çok yaklaşmak mümkün. Pizza ustamızdan beş basit ama kritik ipucu.",
    cover: IMAGES.pizzaDilim,
    category: "Tarif Rehberi",
    tags: ["ev yapımı", "hamur", "tarif"],
    question: "Evde pizza yaparken en çok neyi zor buluyorsun?",
    published: 31,
    body: `Pizza sabır ister ama karmaşık değildir. Bu beş kurala uyarsan fark hemen hissedilir.

## 1. Hamuru dinlendir

En az 24 saat buzdolabında bekleyen hamur hem daha lezzetli hem de daha kolay açılır.

## 2. Fırını iyice ısıt

Ev fırınını en yüksek derecede en az 30 dakika ısıt. Elinde döküm tava ya da pizza taşı varsa fırınla birlikte ısınsın.

## 3. Sos az olsun

İnce bir kat domates sos yeterli. Fazla sos hamurun ortasını hamur bırakır.

## 4. Malzemeyi abartma

Üç–dört malzeme idealdir. Ne kadar çok malzeme, o kadar çok su demek.

## 5. Fesleğen en sonda

Taze yeşillikleri fırından çıkınca ekle; böylece kararmaz, kokusunu korur.

Evde uğraşmak istemediğin günler için taş fırınımız hep sıcak. Paket siparişler de Mayor Kart'ına damga olarak eklenir.`,
  },
  {
    slug: "cevlik-yolunda-bir-mola",
    title: "Çevlik yolunda bir mola: Mayor'un hikâyesi",
    excerpt: "Sabah kahvesinden gece pizzasına, Samandağ'ın ortasında herkesin uğrak yeri olmak istedik. Nazım Hikmet Ran Caddesi'ndeki masamızın hikâyesi.",
    cover: IMAGES.mekanPizza,
    category: "Mayor'dan Haberler",
    tags: ["samandağ", "mekân", "hikâye"],
    question: "Mayor'daki favori masan hangisi?",
    published: 38,
    body: `"Pizza, makarna, wok ve kahve — hepsi bir arada." Bu cümleyi ilk yazdığımızda aklımızda tam olarak bu vardı: Kimse menüde kendine bir şey bulamadan kalkmasın.

## Neden Samandağ?

Burası denizin, bahçelerin ve kalabalık sofraların şehri. Çevlik sahiline inerken, akşam yürüyüşünden dönerken ya da arkadaşlarla buluşurken uğranacak sıcak bir yer olsun istedik.

${img(IMAGES.mekanFettuccine)}

## Tek mekân, tek mutfak

Tek bir mekânımız var ve bunu seviyoruz. Hamuru da sosu da tatlıyı da aynı mutfakta, aynı ekip hazırlıyor.

> Bazı hikâyeler bir dilimle başlar, aynı masada yıllarca devam eder.

Senin Mayor hikâyeni merak ediyoruz — yorumlarda paylaş, en güzelini sosyal medya hesabımızda paylaşalım.`,
  },
  {
    slug: "pizzana-en-iyi-eslik-eden-icecekler",
    title: "Limonata mı, kokteyl mi? Pizzana en iyi eşlik eden içecekler",
    excerpt: "Doğru içecek, pizzanın tadını iki katına çıkarır. Menüdeki pizzaları içecek ve tatlılarımızla eşleştirdik.",
    cover: IMAGES.meyveKokteyl,
    category: "Lezzet Eşleşmeleri",
    tags: ["eşleşme", "limonata", "kokteyl", "tatlı"],
    question: "Senin favori ikilin hangisi?",
    published: 45,
    body: `Yemek ve içecek eşleştirmesi ciddi bir iş gibi görünür ama aslında en keyifli deneme alanıdır.

## Margherita + Ev Yapımı Limonata

Domates ve fesleğenin tazeliği, limonatanın ekşiliğiyle birleşince ağızda ağırlık bırakmaz.

## Sucuklu Pizza + Meyve Kokteyli

Baharatlı sucuğa meyvenin tatlılığı. Acılık ile tatlılık birbirini yumuşatır.

## Dört Peynirli + Americano

Yoğun peynire sade bir kahve. Yemek sonrası klasik ama hiç eskimiyor.

${img(IMAGES.tatliKahve)}

## Tiramisu + Türk Kahvesi

Kapanışı tatlıyla yapanlar için. Mascarpone'nun kremsiliği Türk Kahvesi'nin yoğunluğuyla dengelenir.

> Kural basit: Tabak ne kadar yoğunsa, içecek o kadar ferah olsun.`,
  },
  {
    slug: "fettuccine-alfredo-mu-penne-arrabbiata-mi",
    title: "Fettuccine Alfredo mu, Penne Arrabbiata mı? Makarna seçme rehberi",
    excerpt: "Her masada pizza yerine makarna isteyen bir arkadaş vardır. Onun için iki makarnamızı yakından tanıttık.",
    cover: IMAGES.fettuccine,
    category: "Menüden",
    tags: ["makarna", "fettuccine", "penne"],
    question: "Menüye bir makarna daha ekleyecek olsak ne olsun?",
    published: 58,
    body: `İki makarna, iki farklı karakter. Biri kremalı ve yumuşak, diğeri acı ve canlı.

## Fettuccine Alfredo

- Geniş şerit makarna
- Krema, tereyağı ve taze parmesan
- Izgara tavuk ve mantar

${img(IMAGES.penne)}

## Penne Arrabbiata

"Arrabbiata" İtalyanca'da "öfkeli" demek. Domates, bol sarımsak ve pul biberle hazırlanan sos, adını hak ediyor.

## Hangisini seçmeli?

Hafif bir akşam yemeği istiyorsan Penne, doyurucu ve kremalı bir tabak istiyorsan Fettuccine.

> İpucu: Penne Arrabbiata'yı Ev Yapımı Limonata ile dene. Acı ve ekşi, beklenmedik bir uyum.`,
  },
  {
    slug: "mayor-burger-nasil-dogdu",
    title: "Bir hafta sonu denemesi: Mayor Burger nasıl doğdu?",
    excerpt: "Ekim sonunda başlattığımız burger haftası beklediğimizden çok daha fazla sevildi. İşte Mayor Burger'ın hikâyesi.",
    cover: IMAGES.burger,
    category: "Mayor'dan Haberler",
    tags: ["burger", "kampanya", "menü"],
    question: "Mayor Burger'a bir sos daha eklesek hangisi olsun?",
    published: 41 + 0.5,
    body: `Her şey bir mutfak denemesiyle başladı: Pizza fırınımızın yanına bir ızgara sığdırabilir miyiz?

## Mayor Burger

Günlük çekilmiş dana köfte, karamelize soğan, cheddar ve özel Mayor sosu. Burger haftasında 1.200'den fazla sattı.

## Cheeseburger

Klasik sevenler için çift cheddar, turşu ve marul. Çocukların da favorisi.

> Kampanya bitti ama Mayor Burger kalıyor — sizden gelen yoğun istek üzerine kalıcı menümüzde.`,
  },
  {
    slug: "mayor-pizza-gecesi",
    title: "Mayor Pizza Gecesi: Tahtayı ortaya al",
    excerpt: "Yeni fotoğraf kampanyamızın arkasındaki fikir: En kalabalık, en neşeli Mayor Tahta Sunum masası.",
    cover: IMAGES.tahtaSunum,
    category: "Mayor'dan Haberler",
    tags: ["tahta sunum", "kampanya", "pizza gecesi"],
    question: "Pizza gecesine kimleri getirirdin?",
    draft: true,
    body: `Pizza Gecesi kampanyamız, kalabalık sofraların sesinden ilham aldı.

## Fikir

Mayor Tahta Sunum'un etrafında toplanmış masaların fotoğraflarını topluyoruz.

## Nasıl katılırım?

- Masanla bir fotoğraf çek
- Instagram'da @mayorcafeinpizza hesabını etiketle
- Her hafta seçilen 5 fotoğrafın sahibine bir Margherita Pizza bizden

(Taslak — kampanya tarihleri netleşince güncellenecek.)`,
  },
  {
    slug: "yeni-yil-yeni-lezzetler-2027",
    title: "Yeni yıl, yeni lezzetler: 2027'de menümüze gelecekler",
    excerpt: "Ocak ayında menüye iki yeni pizza, bir yeni makarna ve bir yeni içecek ekliyoruz. İlk ipuçları burada.",
    cover: IMAGES.mekanFettuccine,
    category: "Mayor'dan Haberler",
    tags: ["yeni yıl", "menü", "duyuru"],
    question: "Hangi lezzetin menüye gelmesini istersin?",
    scheduled: 5,
    body: `2026'yı sizinle birlikte binlerce pizzayla kapattık. 2027 için mutfakta hazırlıklar çoktan başladı.

## Yeni pizzalar

- Acılı Tavuklu Pizza
- Közlenmiş Sebzeli Pizza

## Yeni makarna ve içecek

- Fesleğenli Pesto Penne
- Ev yapımı Şeftalili Limonata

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
    author_name: i % 3 === 1 ? "Selin Acar · Pizza Ustası" : "Mayor Cafe in Pizza",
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
  "Bunu okuduktan sonra hemen bir pizza söyleyesim geldi 🍕",
  "Mutfaktaki ekip de hep çok ilgili, yazıların devamını bekliyorum.",
  "Mayor Special benim için hâlâ bir numara.",
  "Bu kadar emek verildiğini bilmiyordum, artık pizzamı daha bir keyifle yiyeceğim.",
  "Güzel anlatım, kısa ve öz. Teşekkürler!",
  "Bir dahaki yazıda Tiramisu tarifini de paylaşır mısınız?",
  "Uygulamada blog bölümünü yeni keşfettim, çok güzel fikir.",
  "Bu yazıyı arkadaşıma da gönderdim 😊",
  "Mayor'a her gidişimde yeni bir şey öğreniyorum, şimdi de buradan.",
  "Fotoğraflar harika, kim çekiyor merak ettim.",
  "Keşke her hafta bir yazı gelse!",
];

const POST_COMMENTS = {
  "tas-firinin-sirri-mayor-special-pizza": [
    "Mayor Special'ı dün denedim, bayıldım! Köz biber çok yakışmış 😍",
    "Fırından çıktığı an o kadar güzel ki fotoğrafını çekmeden yiyemedim.",
    "Sucuk biraz daha az olabilir mi? Yine de çok güzel.",
    "Hafta sonları artık sabit siparişim bu galiba.",
  ],
  "her-sey-hamurla-baslar": [
    "48 saat beklediğini bilmiyordum, inanılmaz.",
    "Hamur yapımını bir gün atölye olarak yapsanız çok güzel olur.",
  ],
  "mozzarella-neden-uzar": [
    "Peyniri süzme ipucunu denedim, gerçekten fark ediyor. Teşekkürler!",
    "Dört Peynirli'yi rokforsuz sipariş edebiliyor muyuz?",
  ],
  "alevin-tadi-wok": [
    "Ben Tavuklu Wok tarafındayım, o isli aroma tam bana göre.",
    "Acılı bir wok seçeneği de olsa menüde harika olurdu.",
  ],
  "evde-pizza-yapmanin-5-kurali": [
    "Hamuru dinlendirme adımını hep atlıyormuşum, fark gerçekten büyük!",
    "Döküm tava ile denedim, sizinkine çok yakın oldu.",
    "Hangi unu önerirsiniz?",
  ],
  "cevlik-yolunda-bir-mola": [
    "Sahilden dönerken uğramak artık gelenek oldu 😅",
    "Çevlik yolunda her hafta sonu durağım sizsiniz.",
  ],
  "pizzana-en-iyi-eslik-eden-icecekler": [
    "Margherita + limonata ikilisi gerçekten efsane.",
    "Tiramisu'yu Türk Kahvesi ile denemedim, bir dahakine kesin!",
    "Meyve Kokteyli'ni biraz daha büyük bardakta yapabilir misiniz, hep yetmiyor.",
  ],
  "fettuccine-alfredo-mu-penne-arrabbiata-mi": [
    "Pizza yemeyen kız arkadaşım artık her hafta gelmek istiyor 😄",
    "Penne Arrabbiata'nın acısı tam kıvamında.",
  ],
  "mayor-burger-nasil-dogdu": [
    "Mayor Burger kalıcı olmuş, çok sevindim!!",
    "Patatesler de en az burger kadar güzel, çok doyurucu.",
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
      ["u", "Merhaba, bugün öğlen aldığım Karışık Pizza ılık geldi. Kasada söyledim ama yoğunluktan herhalde duyulmadı. Normalde hep çok güzel olduğu için yazmak istedim.", 0],
      ["u", "Bu arada damgam da karta eklenmedi galiba, QR okutmuştum.", 6],
    ],
  },
  {
    cust: 41, type: "music", start: () => hoursAgo(3.2), unread: true,
    msgs: [
      ["u", "Akşam 8'den sonra müziğin sesi çok yükseliyor, masada sohbet etmek zorlaşıyor. Biraz kısılabilir mi?", 0],
    ],
  },
  {
    cust: 57, type: "complaint", start: () => hoursAgo(7.5), unread: true,
    msgs: [
      ["u", "Cuma akşamı 20.30 civarı pizzam 40 dakikada geldi. Arkadaşlarımla çok bekledik.", 0],
      ["a", "Merhaba, yaşadığın gecikme için gerçekten çok üzgünüz. Cuma ve cumartesi akşamları için fırına ikinci bir pizza ustası planlıyoruz. Bir sonraki Margherita'n bizden, hesabına tanımladık.", 42],
      ["u", "Teşekkür ederim, ilginiz çok güzel 🙏", 95],
      ["u", "Uygulamadan önceden sipariş verme özelliği gelirse akşamları çok işe yarar bence.", 97],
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
      ["u", "Glutensiz hamur seçeneği gelebilir mi? Çölyak hastasıyım ve pizza yiyemiyorum.", 0],
      ["a", "Merhaba Mert! Çok güzel haber: Önümüzdeki hafta itibarıyla glutensiz pizza hamurumuz menüde olacak. Ayrı tezgâhta hazırlıyoruz, ekstra ücreti de yok 🌱", 64],
      ["u", "Harika! İlk glutensiz Margherita'yı ben yiyeceğim o zaman 😄", 80],
      ["a", "Bekliyoruz! 🍕", 86],
    ],
  },
  {
    cust: 2, type: "satisfaction", start: () => daysAgo(1, 18), resolved: true,
    msgs: [
      ["u", "Mayor Tahta Sunum'un fotoğrafını Instagram'da paylaştım, bir sürü kişi nerede olduğunu sordu 😍", 0],
      ["a", "Zeynep çok teşekkürler! Paylaşımını gördük, hikâyemizde de paylaştık 💚 Tiramisu'yu da denedin mi?", 35],
      ["u", "Denedim, favorim oldu bile!", 52],
    ],
  },
  {
    cust: 12, type: "coffee_drinks", start: () => daysAgo(3, 15), resolved: true,
    msgs: [
      ["u", "Meyve Kokteyli kış menüsünde kalacak mı? Gazlı içecek içmiyorum ve tek favorim o.", 0],
      ["a", "Merhaba! Evet, Meyve Kokteyli tüm kış menüde kalıyor. Sufle ile denemeni öneririz 😊", 28],
      ["u", "Süper, teşekkürler!", 40],
    ],
  },
  {
    cust: 23, type: "app", start: () => daysAgo(4, 12), resolved: true,
    msgs: [
      ["u", "Dün akşam QR okuttum ama damga eklenmedi, kartta hâlâ 3 görünüyor.", 0],
      ["a", "Merhaba, kontrol ettik: kasadaki cihazın internet bağlantısı kısa süre kopmuş. Eksik damganı kartına ekledik, şu an 4 görünüyor olmalı.", 47],
      ["u", "Evet şimdi göründü, çok teşekkürler 👍", 61],
    ],
  },
  {
    cust: 34, type: "staff", start: () => daysAgo(5, 17), resolved: true,
    msgs: [
      ["u", "Pizza ustası Selin Hanım'a ayrıca teşekkür etmek istiyorum. Alerjim yüzünden siparişimi değiştirmem gerektiğinde sabırla yardım etti ve menü hakkında çok güzel öneriler verdi.", 0],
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
      ["u", "Öğlen bilgisayarla çalışmak için geliyorum ama priz olan masa sayısı çok az. Pencere kenarına priz eklenebilir mi?", 0],
      ["a", "Haklısın, en çok gelen taleplerden biri. Ocak ayında pencere kenarındaki tezgâha 6 priz ve USB-C şarj noktası ekleniyor.", 120],
      ["u", "Harika haber, sabırsızlıkla bekliyorum.", 145],
    ],
  },
  {
    cust: 70, type: "payment", start: () => daysAgo(8, 9), resolved: true,
    msgs: [
      ["u", "Temassız ödeme bu öğlen iki kere çalışmadı, nakit vermek zorunda kaldım.", 0],
      ["a", "Merhaba, POS cihazında güncelleme yapılmış ve kısa süreli kesinti yaşanmış. Şu an sorun yok. Yaşattığımız aksaklık için özür dileriz.", 58],
    ],
  },
  {
    cust: 79, type: "food_desserts", start: () => daysAgo(9, 20),
    msgs: [
      ["u", "Akşam 9'da geldim Tiramisu bitmişti, geçen hafta da aynıydı 😕", 0],
      ["a", "Üzgünüz! Tiramisu'yu her sabah taze hazırlıyoruz ama akşamları yetişmiyor. Bu haftadan itibaren günlük üretimi artırıyoruz. Uygulamadan da ayırtabilirsin.", 40],
      ["u", "Ayırtma seçeneğini bilmiyordum, teşekkürler!", 75],
    ],
  },
  {
    cust: 95, type: "store_products", start: () => daysAgo(10, 14), resolved: true,
    msgs: [
      ["u", "Mayor Tahta Sunum'u paket olarak alabilir miyim? Evde 6 kişilik bir davette ikram etmek istiyorum.", 0],
      ["a", "Elbette! Bir gün önceden uygulamadan ya da telefonla haber vermen yeterli; tahtayı taşımaya uygun özel paketinde hazırlıyoruz. 6 kişi için iki tahta öneririz.", 18],
    ],
  },
  {
    cust: 102, type: "garden", start: () => daysAgo(12, 19),
    msgs: [
      ["u", "Bahçede oturmayı çok seviyoruz ama akşamları sahilden esen rüzgârla çok soğuk oluyor. Isıtıcı konabilir mi?", 0],
      ["a", "Merhaba! Bahçeye iki adet ısıtıcı siparişi verdik, bu hafta içinde kuruluyor. Battaniyeler de geliyor 🧣", 66],
    ],
  },
  {
    cust: 18, type: "admin_message", start: () => daysAgo(13, 10), admin: true, resolved: true,
    msgs: [
      ["a", "Merhaba! Doğum günün kutlu olsun 🎂 Bugün bir Margherita Pizza bizden — kasada uygulamandaki hediyeni göstermen yeterli.", 0],
      ["u", "Çok teşekkür ederim, ne güzel bir sürpriz! Akşam uğrayacağım 😊", 34],
    ],
  },
  {
    cust: 66, type: "admin_message", start: () => daysAgo(15, 16), admin: true, resolved: true,
    msgs: [
      ["a", "Merhaba, dün akşam pencere kenarındaki masada siyah bir şemsiye ve kablosuz kulaklık kutusu unutulmuş. Kayıtlara göre o saatte siz oradaydınız — sizin olabilir mi?", 0],
      ["u", "Evet kulaklık benim! Çok teşekkürler, yarın öğlen alırım.", 25],
      ["a", "Kasada sizi bekliyor 👍", 31],
    ],
  },
  {
    cust: 110, type: "other", start: () => daysAgo(17, 11), resolved: true,
    msgs: [
      ["u", "Şirketimizle 12 kişilik bir öğle yemeği yapmak istiyoruz. Rezervasyon ve toplu sipariş mümkün mü?", 0],
      ["a", "Merhaba! Hafta içi 12.00–15.00 arası üst kattaki alanı ayırabiliyoruz. Tarih ve kişi sayısını yazarsan pizza, makarna ve Tahta Sunum'dan oluşan grup menümüzü iletelim.", 90],
      ["u", "Önümüzdeki salı 12.30 için 12 kişi. Menüyü bekliyorum.", 130],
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
      ["a", "Merhaba! Profil → Bildirim Tercihleri'nden 'Kampanyalar' anahtarını kapatabilirsin. Damga ve hediye bildirimleri açık kalır.", 26],
      ["u", "Buldum, teşekkürler.", 40],
    ],
  },
  {
    cust: 140, type: "coffee_drinks", start: () => daysAgo(25, 9), resolved: true,
    msgs: [
      ["u", "Yemekten sonra içtiğim Türk Kahvesi her zamankinden çok daha acıydı.", 0],
      ["a", "Geri bildirimin için teşekkürler. Kahve değirmeninin ayarı fazla ince kalmış; düzelttik. Bir sonraki kahven bizden ☕", 50],
    ],
  },
  {
    cust: 7, type: "suggestion", start: () => daysAgo(28, 15), resolved: true,
    msgs: [
      ["u", "Mayor Tahta Sunum gibi büyük siparişler Mayor Kart'ta 2 damga sayılsa daha motive edici olur bence 😊", 0],
      ["a", "Önerini değerlendirmeye aldık! Bu arada Mayor Gold seviyesine geçenlere ek ikramlar başlıyor, takipte kal.", 140],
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
    return { ok: true, url: IMAGES.latteTost };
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
