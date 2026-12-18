// İÇERİK & GERİ BİLDİRİM alanı — Anasayfa İçeriği (home_content), Lokko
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
    title: "Yılın en tatlı zamanı",
    subtitle: "Yeni · Yılbaşı tabağı",
    text: "Kalp waffle, marshmallow, çilek, muz ve sıcak çikolata sosu tek tabakta. Yeni yıla tatlı bir başlangıç yap!",
    image: IMAGES.yilbasiTabagi,
    gradient: ["#B8400C", "#F07A2C"],
    title_en: "The sweetest time of the year",
    subtitle_en: "New · Holiday platter",
    text_en: "Heart waffles, marshmallows, strawberries, banana and warm chocolate sauce on one plate.",
  },
  {
    id: "car-coffeecity",
    title: "Lokko Box",
    subtitle: "Paylaşınca daha tatlı",
    text: "Kalabalık gel, kutuyu ortaya al. Churros, mini kruvasan, waffle ve dört çeşit çikolata 2–3 kişilik Lokko Box'ta.",
    image: IMAGES.kalpWaffle,
    gradient: ["#5E2408", "#C2510F"],
    title_en: "Lokko Box",
    subtitle_en: "Sweeter when shared",
  },
  {
    id: "car-brownie",
    title: "Kruvasan + kahve haftası",
    subtitle: "%20 indirim",
    text: "Çikolatalı Kruvasan ya da Dubai Kruvasan yanında Latte ikilisi hafta sonuna kadar indirimli.",
    image: IMAGES.kruvasanKahve,
    gradient: ["#3B1A0A", "#7A3A16"],
    title_en: "Croissant + coffee week",
    subtitle_en: "20% off",
  },
  {
    id: "car-frozen",
    title: "Bu lezzeti bırakmak zor",
    subtitle: "Fıstıklı waffle",
    text: "Önce bir lokma, sonra bir daha, bir daha… Antep fıstıklı çikolata, çilek ve muzla.",
    image: IMAGES.fistikliWaffle,
    gradient: ["#C2510F", "#F48A45"],
  },
  {
    id: "car-ogrenci",
    title: "Öğrencilere her gün %15",
    subtitle: "Öğrenci kartı",
    text: "Öğrenci belgeni uygulamadan doğrula, tüm waffle, krep ve kruvasanlarda indirimin hemen tanımlansın.",
    image: IMAGES.mutlulukWaffle,
    gradient: ["#B8400C", "#F07A2C"],
    title_en: "15% off for students, every day",
    subtitle_en: "Student card",
  },
  {
    id: "car-barista",
    title: "",
    subtitle: "",
    text: "",
    image: IMAGES.bulusmaWaffle,
    gradient: ["#B8400C", "#F07A2C"],
  },
];

const posters = [
  {
    id: "pos-yeniyil",
    image: IMAGES.yilbasiTabagi,
    title: "Yeni yıl Lokko'da başlıyor",
    body:
      "Şubelerimiz yılbaşı ışıklarıyla süslendi! 31 Aralık akşamı 01.00'e kadar açığız; gece yarısı her masaya mini churros ikramımız var. Yeni yıla sıcak çikolatayla gir.",
    title_en: "Ring in the new year at Lokko",
  },
  {
    id: "pos-yol",
    image: IMAGES.bulusmaWaffle,
    title: "Buluşma noktası: Lokko",
    body:
      "Bir araya gelmek için en tatlı bahane. Uygulamadan QR'ını okut, Lokko Kart'ına damgan eklensin.",
  },
  {
    id: "pos-cekirdek",
    image: IMAGES.rollKruvasan,
    title: "Dengeyi bozan lezzet: Roll Kruvasan",
    body:
      "Nutella, antep fıstığı, muz ve çilekle katman katman. Lezzetin dengesi burada değişir.",
  },
  {
    id: "pos-kavurma",
    image: IMAGES.spoonfulMasa,
    title: "Kaşık kaşık mutluluk: Spoonful",
    body: "Lotus Büyüsü, Tatlı Fısıltı, Büyülü Orman ve Fıstıklı Cazibe — Lokko kreması ile ev yapımı.",
  },
  { id: "pos-gunbatimi", image: IMAGES.mutlulukWaffle, title: "", body: "" },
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
  product("pr-latte", "Lokko Scarlet", "Lokko Özel", IMAGES.fistikliWaffle,
    "Red velvet kek, krema, muz, çilek, krep parçaları, beyaz ve sütlü çikolata, orman meyveleri.", 370,
    { name_en: "Lokko Scarlet", category_en: "Lokko Specials", desc_en: "Red velvet cake, cream, banana, strawberry, crepe bits, white & milk chocolate, forest fruits." }),
  product("pr-flatwhite", "Endorfin", "Lokko Özel", IMAGES.mutlulukWaffle,
    "Pankek hamuru, ananas, muz, çilek, sütlü ve beyaz çikolata, antep fıstığı, krema ve bir top dondurma.", 370, { category_en: "Lokko Specials" }),
  product("pr-cappuccino", "Dopamin", "Lokko Özel", IMAGES.kalpWaffle,
    "Lokko özel çikolata kreması ile 12 mini pankek, muz, çilek, ruby ve beyaz çikolata.", 350, { category_en: "Lokko Specials" }),
  product("pr-espresso", "Lokko Garden", "Lokko Özel", IMAGES.fistikliWaffle,
    "Antep fıstıklı çikolata tabanında muz, çilek, ananas, fıstık ve beyaz çikolata.", 400, { category_en: "Lokko Specials" }),
  product("pr-filtre", "Lokko Ateşi", "Lokko Özel", IMAGES.yilbasiTabagi,
    "8 marshmallow, waffle hamuru, bir fincan çikolata, muz ve çilek.", 350, { category_en: "Lokko Specials" }),
  product("pr-mocha", "Lyra", "Signature Line", IMAGES.spoonfulMasa,
    "Özel antep fıstık kreması, antep fıstıklı kek, tane boz fıstık ve süt kreması.", 400, { is_new: true, category_en: "Signature Line" }),
  product("pr-icedlatte", "Orion", "Signature Line", IMAGES.spoonfulMasa,
    "Özel oreo kreması, browni kek, espresso ve oreo parçaları, süt kreması.", 350, { category_en: "Signature Line" }),
  product("pr-coldbrew", "Dubai Kruvasan", "Kruvasan", IMAGES.kruvasanKahve,
    "Dubai dolgusu, sütlü çikolata, antep fıstığı, muz ve çilek.", 430, { category_en: "Croissants" }),
  product("pr-berry", "Roll Kruvasan", "Kruvasan", IMAGES.rollKruvasan,
    "Nutella, antep fıstığı, muz ve çilek ile sarılmış çıtır kruvasan.", 380, { category_en: "Croissants" }),
  product("pr-lotus", "Çikolatalı Kruvasan", "Kruvasan", IMAGES.kruvasanKahve,
    "Nutella, muz, çilek, antep fıstığı, pudra şekeri ve çikolata sosu.", 380, { category_en: "Croissants" }),
  product("pr-oreo", "Aşk Üçgeni", "Krep", IMAGES.mutlulukWaffle,
    "Krep hamurunda çilek, muz, krema, Oreo, cici bebe; beyaz, sütlü ve bitter çikolata, fıstık.", 370, { is_new: true, category_en: "Crepes" }),
  product("pr-sansebastian", "San Sebastian", "San Sebastian", IMAGES.kalpWaffle,
    "Ev yapımı; muz, çilek, kavrulmuş fıstık ve dilediğin çikolata sosuyla.", 400, { category_en: "Cheesecake" }),
  product("pr-brownie", "Lokko Box", "Lokko Kutuları", IMAGES.kalpWaffle,
    "Çilek, ananas, muz, mini kruvasan, churros, waffle hamuru, sütlü ve beyaz çikolata. 2–3 kişilik.", 750, { category_en: "Sharing Boxes" }),
  product("pr-bardakwaffle", "Lotus Büyüsü", "Spoonful", IMAGES.spoonfulMasa,
    "Karamelize Lotus bisküvi, Lokko muhallebisi, Lotus çikolata ve bisküvi.", 300, { category_en: "Spoonful" }),
  product("pr-bowlwaffle", "Fıstıklı Cazibe", "Spoonful", IMAGES.spoonfulMasa,
    "Fıstıklı kek, tane fıstık, Lokko muhallebisi, Dubai dolgusu ve kavrulmuş fıstık.", 350, { category_en: "Spoonful" }),
  product("pr-ferrero", "Sıcak Çikolata", "Sıcak İçecekler", IMAGES.kruvasanKahve,
    "Gerçek çikolatadan, kadife kıvamında. Kış akşamlarının vazgeçilmezi.", 200, { category_en: "Hot Drinks" }),
  product("pr-sumatra", "White Mocha", "Kahveler", IMAGES.kruvasanKahve,
    "Espresso, beyaz çikolata ve ipeksi süt köpüğü.", 210, { category_en: "Coffee" }),
  product("pr-italiano", "Ice Karamel Latte", "Soğuk Kahveler", IMAGES.bulusmaWaffle,
    "Buzlu espresso, süt ve karamel. Orta ₺210 · Büyük ₺240.", 210, { category_en: "Iced Coffee" }),
  product("pr-filterblend", "Churros", "Lokko Özel", IMAGES.kalpWaffle,
    "8 adet çıtır churros, yanında bir fincan sıcak çikolata.", 250, { category_en: "Lokko Specials" }),
];

const announcements = [
  {
    id: "ann-vatan",
    title: "İzmir Bornova şubemiz açık",
    text: "Kazım Dirik Mah. Suvari Cad. 34/A'dayız. Lokko Kart'ın tüm şubelerde geçerli; damgaların hangi şubede olursa olsun birikir.",
    icon: "megaphone",
    title_en: "Our İzmir Bornova branch is open",
  },
  {
    id: "ann-meu",
    title: "Öğrencilere her gün %15",
    text: "Öğrenci doğrulamasını uygulamadan yap, tüm waffle, krep ve kruvasanlarda %15 indirim kazan.",
    icon: "star",
  },
  {
    id: "ann-saat",
    title: "Yılbaşı çalışma saatleri",
    text: "31 Aralık'ta 11.00–02.00, 1 Ocak'ta 13.00–01.00 arası açığız.",
    icon: "megaphone",
    title_en: "Holiday opening hours",
  },
  {
    id: "ann-cekirdek",
    title: "Yeni: Signature Line",
    text: "Orion, Helios, Sirius, Vega, Lyra ve Atlas menüde. Bu hafta Signature siparişlerinde Lokko Kart'ına +1 damga.",
    icon: "sparkles",
  },
  {
    id: "ann-bardak",
    title: "Franchise başvuruları açık",
    text: "Şehrine Lokko getirmek ister misin? Franchise hattımız: +90 536 863 60 80.",
    icon: "sparkles",
  },
  {
    id: "ann-dogumgunu",
    title: "Doğum günün bizden",
    text: "Doğum gününde uygulamadaki hediye Churros'un seni bekliyor — profilinde doğum tarihin kayıtlı olsun.",
    icon: "gift",
  },
  {
    id: "ann-seviye",
    title: "Yeni seviye: Lokko Gold",
    text: "Yılda 60 damgayı geçenlere Lokko Gold rozeti ve her ay sürpriz ikram.",
    icon: "ribbon",
  },
];

const howItWorks = {
  eyebrow: "Kolay ve tatlı",
  title: "Lokko Kart Nasıl Çalışır?",
  subtitle: "Her siparişin bir damga, her damga ücretsiz tatlıya bir adım. Sadece 3 adımda başla.",
  steps: [
    "Kasadaki QR'ı okut\nSiparişten önce uygulamadaki QR kodunu göster, damgaların otomatik eklensin.",
    "Her siparişte bir damga kazan\nHer sipariş ya da ziyaretin Lokko Kart'ına bir damga ekler; seviyen yükseldikçe ayrıcalıkların artar.",
    "{damga} damga, {bedava} tatlı bedava!\n{damga} damga biriktirdiğinde {bedava} tatlı bizden.",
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
  [IMAGES.yilbasiTabagi]: 1121, [IMAGES.kruvasanKahve]: 1202, [IMAGES.bulusmaWaffle]: 1109,
  [IMAGES.spoonfulMasa]: 1197, [IMAGES.kalpWaffle]: 1193, [IMAGES.fistikliWaffle]: 1109,
  [IMAGES.mutlulukWaffle]: 1106, [IMAGES.rollKruvasan]: 1107,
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
    slug: "lokko-ozel-serisi-nasil-dogdu",
    title: "Endorfin, Dopamin, Serotonin: Lokko Özel serisi nasıl doğdu?",
    excerpt: "Menümüzün en çok sorulan tatlılarının adları neden hormon isimleri? Lokko Özel serisinin hikâyesini anlatıyoruz.",
    cover: IMAGES.fistikliWaffle,
    category: "Lokko'dan Haberler",
    tags: ["lokko özel", "endorfin", "waffle", "imza lezzet"],
    question: "Lokko Özel serisinden favorin hangisi?",
    published: 2,
    body: `Her mutfağın bir imza tabağı vardır. Bizimki, bir kapanış saatinde ustamızın "şunu bir deneyelim" demesiyle doğdu.

## Bir gece, bir deneme

Kapanışa yarım saat kala tezgâhta biraz ananas, muz, çilek ve antep fıstığı kalmıştı. Ustamız Selin hepsini pankek hamurunun üzerine dizdi, sütlü ve beyaz çikolatayla bitirdi, üstüne bir top dondurma koydu. Tabağı ekipçe ayakta yedik; biri "bu resmen endorfin" dedi. Ertesi gün menüdeydi.

${img(IMAGES.fistikliWaffle)}

## İsimler nereden geliyor?

Mutluluk hormonlarından. Her birinin karakteri adına uygun:

- **Endorfin:** Pankek, meyve, iki çikolata ve dondurma — tam bir keyif patlaması.
- **Dopamin:** 12 mini pankek ve Lokko özel çikolata kreması.
- **Serotonin:** Ananas, muz, çilek ve kavrulmuş fıstık; daha hafif bir mutluluk.
- **Adrenalin:** Beyaz çikolata ve tahinin cesur buluşması.

> Tatlı bazen sadece tatlı değildir; bir masayı aynı anda gülümseten en kısa yoldur.

## Lokko Kart ile

Lokko Özel siparişlerin de Lokko Kart'ına damga olarak eklenir. Kasada QR'ını okutmayı unutma — kart dolunca bir tatlı bizden.`,
  },
  {
    slug: "waffle-hamurunun-sirri",
    title: "Her şey hamurla başlar: Waffle'ımızın sırrı",
    excerpt: "Tabağındaki waffle'ın hamuru sabah erkenden hazırlandı. Hamurumuzun makineye girene kadar geçtiği yolu adım adım anlattık.",
    cover: IMAGES.kalpWaffle,
    category: "Mutfaktan",
    tags: ["waffle", "hamur", "mutfak"],
    question: "Sen kalp waffle mı seversin, klasik kare mi?",
    published: 9,
    body: `Bir waffle masana gelene kadar sabahtan beri bekleyen bir hamurdan doğar. Bu bekleyişin her saati tadı biraz daha şekillendirir.

## 1. Malzeme

Un, taze yumurta, tereyağı, süt ve bir tutam vanilya. Hepsi bu — sır ölçüde ve sabırda.

## 2. Dinlenme

Hamur sabah hazırlanır ve en az dört saat soğukta dinlenir. Dinlenen hamur makinede daha eşit kabarır, dışı çıtır içi yumuşacık olur.

${img(IMAGES.kalpWaffle)}

## 3. Doğru ısı

Waffle makinelerimiz servise başlamadan yarım saat önce ısınır. Hamur ilk değdiği anda mühürlenmeli; yoksa o karamelize kabuk oluşmaz.

> Malzemeyi iyi seçmek işin yarısı; diğer yarısı hamura zaman tanımak.

## 4. Sonra çikolata

Çikolata sosu waffle sıcakken dökülür ki her gözeneğe işlesin. Bu yüzden waffle'ımızı hiçbir zaman önceden pişirip bekletmiyoruz.`,
  },
  {
    slug: "dort-cikolata-dort-karakter",
    title: "Sütlü, bitter, beyaz, ruby: Dört çikolata, dört karakter",
    excerpt: "Lokko Kutuları'nda neden dört farklı çikolata var? Çikolatalarımızı nasıl seçtiğimizi ve hangisinin neye yakıştığını anlattık.",
    cover: IMAGES.yilbasiTabagi,
    category: "Mutfaktan",
    tags: ["çikolata", "ruby", "bitter", "lokko box"],
    question: "Waffle'ında hangi çikolatayı tercih edersin?",
    published: 16,
    body: `Çikolata seçmek tat meselesi kadar kıvam meselesidir. Dört çikolatamızın her biri tabakta ayrı bir iş görür.

## Dört çikolata, dört görev

- **Sütlü:** Yumuşak ve tanıdık; meyveyle her zaman uyumlu
- **Bitter:** Derinlik ve hafif acılık; tatlıyı dengeler
- **Beyaz:** Kremsi ve vanilyalı; fıstıkla çok yakışır
- **Ruby:** Doğal pembe renk ve meyvemsi ekşilik — çileğin en iyi arkadaşı

## Sıcaklık meselesi

Çikolata çok yüksek ısıda yağını salar, düşük ısıda akmaz. Sos makinelerimiz her çikolata için ayrı sıcaklığa ayarlı; böylece tabağa hep aynı ipeksi kıvamda dökülür.

## Evde nasıl?

Çikolatayı benmari usulü erit ve asla doğrudan ateşe koyma. Su değerse çikolata kesilir — Lokko Box'taki çikolata fincanlarını tam bu yüzden servisten hemen önce dolduruyoruz.`,
  },
  {
    slug: "kruvasan-katman-katman",
    title: "Katman katman: Kruvasanlarımız nasıl hazırlanıyor?",
    excerpt: "Roll Kruvasan'dan Dubai Kruvasan'a kadar her kruvasanın arkasında tereyağlı katmanların sabrı var.",
    cover: IMAGES.rollKruvasan,
    category: "Mutfaktan",
    tags: ["kruvasan", "dubai", "roll"],
    question: "Dubai Kruvasan mı, Roll Kruvasan mı?",
    published: 23,
    body: `İyi bir kruvasanın ruhu katmanlarındadır. Her katmanın arasında ince bir tereyağı tabakası olmalı.

## Tereyağı ve sabır

Hamur tereyağıyla defalarca katlanır ve her katlamadan sonra soğukta dinlenir. Böylece fırında yüzlerce ince yaprak oluşur.

## Dolgu en sonda

Nutella, Lokko kreması ya da Dubai dolgusu kruvasan fırından çıkıp biraz soğuduktan sonra eklenir. Sıcak hamura konan dolgu erir ve kruvasanı yumuşatır.

## Sunum

Muz, çilek, antep fıstığı ve çikolata sosu. Roll Kruvasan'da hepsi sarılır, Küp Kruvasan'da kat kat dizilir.

> Kruvasanı hızlı servis ediyoruz ama aceleye getirmiyoruz: her katman kendi sırasında hazırlanır.

Bir sonraki ziyaretinde vitrine yakın bir masaya otur — kruvasanların hazırlanışını izlemek de lezzetin bir parçası.`,
  },
  {
    slug: "evde-waffle-yapmanin-5-kurali",
    title: "Evde waffle yapmanın 5 altın kuralı",
    excerpt: "Bizim makinelerimizin aynısı evde olmaz ama ona çok yaklaşmak mümkün. Tatlı ustamızdan beş basit ama kritik ipucu.",
    cover: IMAGES.mutlulukWaffle,
    category: "Tarif Rehberi",
    tags: ["ev yapımı", "waffle", "tarif"],
    question: "Evde waffle yaparken en çok neyi zor buluyorsun?",
    published: 31,
    body: `Waffle sabır ister ama karmaşık değildir. Bu beş kurala uyarsan fark hemen hissedilir.

## 1. Hamuru dinlendir

En az bir saat buzdolabında bekleyen hamur hem daha lezzetli hem de daha eşit pişer.

## 2. Makineyi iyice ısıt

Makineyi en az 10 dakika ısıt. Soğuk makineye dökülen hamur yapışır ve çıtırlaşmaz.

## 3. Hamur az olsun

Makinenin ortasına bir kepçe yeterli. Fazla hamur kenarlardan taşar ve içi çiğ kalır.

## 4. Kapağı açma

Buhar çıkışı azalana kadar kapağı kaldırma. Erken açılan waffle ikiye ayrılır.

## 5. Sos en sonda

Çikolatayı waffle'ı tabağa aldıktan hemen sonra dök; meyve ve fıstık en son gelsin.

Evde uğraşmak istemediğin günler için makinelerimiz hep sıcak. Paket siparişler de Lokko Kart'ına damga olarak eklenir.`,
  },
  {
    slug: "harbiye-bulvarinda-bir-mola",
    title: "Harbiye Bulvarı'nda bir mola: Lokko'nun hikâyesi",
    excerpt: "Öğleden sonra kahvesinden gece yarısı waffle'ına, Antakya'nın tatlı buluşma noktası olmak istedik. Sümerler'deki ilk şubemizin hikâyesi.",
    cover: IMAGES.spoonfulMasa,
    category: "Lokko'dan Haberler",
    tags: ["antakya", "şube", "hikâye"],
    question: "Lokko'daki favori masan hangisi?",
    published: 38,
    body: `"Şehrin en tatlı köşesi." Bu cümleyi ilk yazdığımızda aklımızda tam olarak bu vardı: Kimse kapımızdan tatlı bir anı biriktirmeden çıkmasın.

## Neden Antakya?

Burası kalabalık sofraların, uzun sohbetlerin ve tatlıya düşkünlüğün şehri. Harbiye yolunda akşam yürüyüşünden dönerken ya da arkadaşlarla buluşurken uğranacak sıcak bir yer olsun istedik.

${img(IMAGES.spoonfulMasa)}

## Antakya'dan Arsuz'a, oradan İzmir'e

Antakya'dan sonra Arsuz sahilinde, ardından İzmir Bornova'da kapılarımızı açtık. Tarifler, çikolatalar ve Lokko kreması her şubede aynı; ekip de aynı özenle hazırlıyor.

> Bazı hikâyeler bir lokmayla başlar, aynı masada yıllarca devam eder.

Senin Lokko hikâyeni merak ediyoruz — yorumlarda paylaş, en güzelini Instagram'da #ŞehrinEnTatlıKöşesi etiketiyle paylaşalım.`,
  },
  {
    slug: "tatlina-en-iyi-eslik-eden-icecekler",
    title: "Sıcak çikolata mı, kahve mi? Tatlına en iyi eşlik eden içecekler",
    excerpt: "Doğru içecek, tatlının tadını iki katına çıkarır. Menüdeki tatlıları içeceklerimizle eşleştirdik.",
    cover: IMAGES.kruvasanKahve,
    category: "Lezzet Eşleşmeleri",
    tags: ["eşleşme", "kahve", "sıcak çikolata", "tatlı"],
    question: "Senin favori ikilin hangisi?",
    published: 45,
    body: `Tatlı ve içecek eşleştirmesi ciddi bir iş gibi görünür ama aslında en keyifli deneme alanıdır.

## Lokko Garden + Taze Portakal Suyu

Fıstıklı çikolatanın yoğunluğu, portakalın ekşiliğiyle birleşince ağızda ağırlık bırakmaz.

## Dubai Kruvasan + Americano

Yoğun dolguya sade bir kahve. Tatlıyı bastırmaz, dengeler.

## San Sebastian + Türk Kahvesi

Kremsi cheesecake'e koyu bir kahve. Klasik ama hiç eskimiyor.

${img(IMAGES.kruvasanKahve)}

## Churros + Sıcak Çikolata

Zaten birlikte servis ediyoruz ama söylemeden geçemedik: kış akşamlarının en iyi ikilisi.

> Kural basit: Tabak ne kadar yoğunsa, içecek o kadar ferah olsun.`,
  },
  {
    slug: "krep-mi-waffle-mi",
    title: "Krep mi, waffle mı? Kararsızlar için seçim rehberi",
    excerpt: "Her masada menüye uzun uzun bakan bir arkadaş vardır. Onun için krep ve waffle seçeneklerimizi yakından tanıttık.",
    cover: IMAGES.bulusmaWaffle,
    category: "Menüden",
    tags: ["krep", "waffle", "aşk üçgeni"],
    question: "Menüye bir krep daha ekleyecek olsak ne olsun?",
    published: 58,
    body: `İki hamur, iki farklı karakter. Biri ince ve sarılabilir, diğeri kalın ve çıtır.

## Krep

- İnce, esnek hamur
- Aşk Üçgeni, Sushi Krep, Zebra Krep
- Muz, çilek, krema ve üç çikolata

${img(IMAGES.mutlulukWaffle)}

## Waffle

Gözenekli yapısı sayesinde çikolatayı en iyi tutan hamur. Kalp waffle'larımız Lokko Box ve yılbaşı tabağının da yıldızı.

## Hangisini seçmeli?

Hafif ve paylaşmalık bir şey istiyorsan Sushi Krep, doyurucu ve bol malzemeli bir tabak istiyorsan waffle.

> İpucu: Spagetti Krep'i bir kâse sıcak çikolatayla dene. Kararsızlığın bitecek.`,
  },
  {
    slug: "signature-line-nasil-dogdu",
    title: "Yıldızlardan ilham: Signature Line nasıl doğdu?",
    excerpt: "Orion, Helios, Sirius, Vega, Lyra ve Atlas — altı yeni kupa tatlı, altı yıldız. Signature Line'ın hikâyesi.",
    cover: IMAGES.spoonfulMasa,
    category: "Lokko'dan Haberler",
    tags: ["signature line", "yeni", "menü"],
    question: "Signature Line'a yedinci bir yıldız eklesek hangi lezzet olsun?",
    published: 41 + 0.5,
    body: `Her şey bir mutfak denemesiyle başladı: Kaşıkla yenen, katmanlı ama hafif bir tatlı serisi yapabilir miyiz?

## Lyra

Özel antep fıstık kreması, fıstıklı kek ve tane boz fıstık. İlk haftasında serinin en çok satanı oldu.

## Orion ve Atlas

Oreo sevenlere Orion, Lotus ve tuzlu karamel sevenlere Atlas. Çocukların da favorisi.

> Deneme haftası bitti ama Signature Line kalıyor — sizden gelen yoğun istek üzerine kalıcı menümüzde.`,
  },
  {
    slug: "lokko-box-gecesi",
    title: "Lokko Box Gecesi: Kutuyu ortaya al",
    excerpt: "Yeni fotoğraf kampanyamızın arkasındaki fikir: En kalabalık, en neşeli Lokko Box masası.",
    cover: IMAGES.yilbasiTabagi,
    category: "Lokko'dan Haberler",
    tags: ["lokko box", "kampanya", "box gecesi"],
    question: "Box gecesine kimleri getirirdin?",
    draft: true,
    body: `Box Gecesi kampanyamız, kalabalık sofraların sesinden ilham aldı.

## Fikir

Lokko Box ve Lokko Super Box'ın etrafında toplanmış masaların fotoğraflarını topluyoruz.

## Nasıl katılırım?

- Masanla bir fotoğraf çek
- Instagram'da @lokkochocolateworldantakya hesabını ve #ŞehrinEnTatlıKöşesi etiketini kullan
- Her hafta seçilen 5 fotoğrafın sahibine bir Churros bizden

(Taslak — kampanya tarihleri netleşince güncellenecek.)`,
  },
  {
    slug: "yeni-yil-yeni-lezzetler-2027",
    title: "Yeni yıl, yeni lezzetler: 2027'de menümüze gelecekler",
    excerpt: "Ocak ayında menüye iki yeni waffle, bir yeni krep ve bir yeni içecek ekliyoruz. İlk ipuçları burada.",
    cover: IMAGES.mutlulukWaffle,
    category: "Lokko'dan Haberler",
    tags: ["yeni yıl", "menü", "duyuru"],
    question: "Hangi lezzetin menüye gelmesini istersin?",
    scheduled: 5,
    body: `2026'yı sizinle birlikte binlerce waffle'la kapattık. 2027 için mutfakta hazırlıklar çoktan başladı.

## Yeni waffle'lar

- Karamelli Elmalı Waffle
- Fındık Pralinli Waffle

## Yeni krep ve içecek

- Muzlu Karamel Krep
- Portakallı Sıcak Çikolata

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
    author_name: i % 3 === 1 ? "Selin Acar · Tatlı Ustası" : "Lokko Chocolate World",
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
  "Bunu okuduktan sonra hemen bir waffle söyleyesim geldi 🍫",
  "Şubedeki ekip de hep çok ilgili, yazıların devamını bekliyorum.",
  "Endorfin benim için hâlâ bir numara.",
  "Bu kadar emek verildiğini bilmiyordum, artık tatlımı daha bir keyifle yiyeceğim.",
  "Güzel anlatım, kısa ve öz. Teşekkürler!",
  "Bir dahaki yazıda San Sebastian tarifini de paylaşır mısınız?",
  "Uygulamada blog bölümünü yeni keşfettim, çok güzel fikir.",
  "Bu yazıyı arkadaşıma da gönderdim 😊",
  "Lokko'ya her gidişimde yeni bir şey öğreniyorum, şimdi de buradan.",
  "Fotoğraflar harika, kim çekiyor merak ettim.",
  "Keşke her hafta bir yazı gelse!",
];

const POST_COMMENTS = {
  "lokko-ozel-serisi-nasil-dogdu": [
    "Endorfin'i dün denedim, bayıldım! Ananas çok yakışmış 😍",
    "Masaya geldiği an o kadar güzel ki fotoğrafını çekmeden yiyemedim.",
    "Dondurmasız da sipariş edebiliyor muyuz? Yine de çok güzel.",
    "Hafta sonları artık sabit siparişim Dopamin galiba.",
  ],
  "waffle-hamurunun-sirri": [
    "Hamurun dinlendiğini bilmiyordum, inanılmaz.",
    "Waffle yapımını bir gün atölye olarak yapsanız çok güzel olur.",
  ],
  "dort-cikolata-dort-karakter": [
    "Ruby çikolatayı sizde tanıdım, çilekle gerçekten efsane.",
    "Lokko Box'ta bitter yerine iki kat sütlü alabiliyor muyuz?",
  ],
  "kruvasan-katman-katman": [
    "Ben Dubai Kruvasan tarafındayım, o dolgu tam bana göre.",
    "Tuzlu bir kruvasan seçeneği de olsa menüde harika olurdu.",
  ],
  "evde-waffle-yapmanin-5-kurali": [
    "Hamuru dinlendirme adımını hep atlıyormuşum, fark gerçekten büyük!",
    "Kapağı erken açma kısmı tam benim hatammış 😅",
    "Hangi waffle makinesini önerirsiniz?",
  ],
  "harbiye-bulvarinda-bir-mola": [
    "Harbiye'den dönerken uğramak artık gelenek oldu 😅",
    "Antakya'nın en tatlı köşesi gerçekten sizsiniz.",
  ],
  "tatlina-en-iyi-eslik-eden-icecekler": [
    "Churros + sıcak çikolata ikilisi gerçekten efsane.",
    "San Sebastian'ı Türk Kahvesi ile denemedim, bir dahakine kesin!",
    "Portakal suyunu biraz daha büyük bardakta yapabilir misiniz, hep yetmiyor.",
  ],
  "krep-mi-waffle-mi": [
    "Krep sevmeyen kız arkadaşım Sushi Krep'ten sonra fikrini değiştirdi 😄",
    "Aşk Üçgeni'nin çikolata dengesi tam kıvamında.",
  ],
  "signature-line-nasil-dogdu": [
    "Lyra kalıcı olmuş, çok sevindim!!",
    "Atlas'ın tuzlu karameli de en az Lyra kadar güzel.",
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
      ["u", "Merhaba, bugün öğleden sonra aldığım waffle'ın çikolatası soğuk geldi. Kasada söyledim ama yoğunluktan herhalde duyulmadı. Normalde hep çok güzel olduğu için yazmak istedim.", 0],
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
      ["u", "Cuma akşamı 20.30 civarı Lokko Box'ımız 40 dakikada geldi. Arkadaşlarımla çok bekledik.", 0],
      ["a", "Merhaba, yaşadığın gecikme için gerçekten çok üzgünüz. Cuma ve cumartesi akşamları için ikinci bir waffle istasyonu kuruyoruz. Bir sonraki tatlın bizden, hesabına tanımladık.", 42],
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
      ["u", "Glutensiz bir tatlı seçeneği gelebilir mi? Çölyak hastasıyım ve waffle yiyemiyorum.", 0],
      ["a", "Merhaba Mert! Çok güzel haber: Önümüzdeki hafta itibarıyla glutensiz waffle hamurumuz menüde olacak. Ayrı tezgâhta hazırlıyoruz, ekstra ücreti de yok 🌱", 64],
      ["u", "Harika! İlk glutensiz waffle'ı ben yiyeceğim o zaman 😄", 80],
      ["a", "Bekliyoruz! 🍫", 86],
    ],
  },
  {
    cust: 2, type: "satisfaction", start: () => daysAgo(1, 18), resolved: true,
    msgs: [
      ["u", "Lokko Super Box'ın fotoğrafını Instagram'da paylaştım, bir sürü kişi nerede olduğunu sordu 😍", 0],
      ["a", "Zeynep çok teşekkürler! Paylaşımını gördük, hikâyemizde de paylaştık 🧡 San Sebastian'ı da denedin mi?", 35],
      ["u", "Denedim, favorim oldu bile!", 52],
    ],
  },
  {
    cust: 12, type: "coffee_drinks", start: () => daysAgo(3, 15), resolved: true,
    msgs: [
      ["u", "Cool Lime kış menüsünde kalacak mı? Gazlı içecek içmiyorum ve tek favorim o.", 0],
      ["a", "Merhaba! Evet, Cool Lime tüm kış menüde kalıyor. Serotonin ile denemeni öneririz 😊", 28],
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
      ["u", "Tatlı ustası Selin Hanım'a ayrıca teşekkür etmek istiyorum. Alerjim yüzünden siparişimi değiştirmem gerektiğinde sabırla yardım etti ve menü hakkında çok güzel öneriler verdi.", 0],
      ["a", "Bu güzel mesaj için çok teşekkür ederiz! Selin'e ilettik, çok mutlu oldu 🧡", 22],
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
      ["u", "Akşam 9'da geldim San Sebastian bitmişti, geçen hafta da aynıydı 😕", 0],
      ["a", "Üzgünüz! San Sebastian'ı her sabah taze hazırlıyoruz ama akşamları yetişmiyor. Bu haftadan itibaren günlük üretimi artırıyoruz. Uygulamadan da ayırtabilirsin.", 40],
      ["u", "Ayırtma seçeneğini bilmiyordum, teşekkürler!", 75],
    ],
  },
  {
    cust: 95, type: "store_products", start: () => daysAgo(10, 14), resolved: true,
    msgs: [
      ["u", "Lokko Super Box'ı paket olarak alabilir miyim? Evde 6 kişilik bir davette ikram etmek istiyorum.", 0],
      ["a", "Elbette! Bir gün önceden uygulamadan ya da telefonla haber vermen yeterli; kutuyu taşımaya uygun özel paketinde, çikolatalar ayrı kaplarda hazırlıyoruz. 6 kişi için bir Super Box yeterli.", 18],
    ],
  },
  {
    cust: 102, type: "garden", start: () => daysAgo(12, 19),
    msgs: [
      ["u", "Bahçede oturmayı çok seviyoruz ama akşamları esen rüzgârla çok soğuk oluyor. Isıtıcı konabilir mi?", 0],
      ["a", "Merhaba! Bahçeye iki adet ısıtıcı siparişi verdik, bu hafta içinde kuruluyor. Battaniyeler de geliyor 🧣", 66],
    ],
  },
  {
    cust: 18, type: "admin_message", start: () => daysAgo(13, 10), admin: true, resolved: true,
    msgs: [
      ["a", "Merhaba! Doğum günün kutlu olsun 🎂 Bugün bir Churros bizden — kasada uygulamandaki hediyeni göstermen yeterli.", 0],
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
      ["u", "Şirketimizle 12 kişilik bir tatlı molası yapmak istiyoruz. Rezervasyon ve toplu sipariş mümkün mü?", 0],
      ["a", "Merhaba! Hafta içi 12.00–16.00 arası arka salonu ayırabiliyoruz. Tarih ve kişi sayısını yazarsan Lokko Box, kahve ve Spoonful'dan oluşan grup menümüzü iletelim.", 90],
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
      ["u", "Lokko Super Box gibi büyük siparişler Lokko Kart'ta 2 damga sayılsa daha motive edici olur bence 😊", 0],
      ["a", "Önerini değerlendirmeye aldık! Bu arada Lokko Gold seviyesine geçenlere ek ikramlar başlıyor, takipte kal.", 140],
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
    return { ok: true, url: IMAGES.kalpWaffle };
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
