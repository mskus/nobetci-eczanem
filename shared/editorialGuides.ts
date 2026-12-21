export interface EditorialArticle {
  id: string;
  category: string;
  readMinutes: number;
  updatedAt: string;
  title: string;
  summary: string;
  paragraphs: string[];
  keyTakeaways: string[];
}

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

export const HEALTH_EDITORIAL_GUIDES: EditorialArticle[] = [
  {
    id: "nobetci-eczane-sistemi-6197",
    category: "Mevzuat ve Nöbet Sistemi",
    readMinutes: 4,
    updatedAt: "2026-12-18 (Editoryal İnceleme)",
    title: "Türkiye'de Nöbetçi Eczane Sistemi Nasıl İşler? Saatler, Devir ve Yasal Haklarınız",
    summary:
      "6197 sayılı Eczacılar ve Eczaneler Hakkında Kanun kapsamında nöbet çizelgelerinin nasıl belirlendiği, 19:00–09:00 mesai döngüsü ve nöbetçi eczanede ek ücret alınıp alınamayacağı hakkında temel bilgiler.",
    paragraphs: [
      "Türkiye'deki her eczane, bağlı bulunduğu Bölge Eczacı Odası ve İl Sağlık Müdürlüğü tarafından hazırlanan resmi nöbet takvimine uymakla yükümlüdür. Hafta içi günlerde gündüz mesaisi genellikle 09:00 ile 19:00 saatleri arasında yürütülür; akşam 19:00'dan itibaren ertesi sabah 09:00'a kadar yalnızca o günün nöbet listesinde yer alan eczaneler kesintisiz hizmet verir.",
      "Pazar günleri ve resmi tatillerde (Ramazan Bayramı, Kurban Bayramı, 29 Ekim, 1 Ocak gibi günler) gündüz açık olan eczane sayısı sınırlandırılarak 24 saat esaslı nöbet sistemine geçilir. Özellikle bayram dönemlerinde ve akşam saat 19:00 ile sabah 09:00 arasındaki devir saatlerinde yola çıkmadan önce eczaneyi telefonla aramak, geçici adres değişikliği veya ilaç stok durumu hakkında teyit almanızı sağlar.",
      "Vatandaşların en sık sorduğu konulardan biri gece saatlerinde ek bir 'nöbet farkı' alınıp alınmadığıdır. Yürürlükteki mevzuata göre nöbetçi eczaneler reçeteli veya reçetesiz ilaçları gündüz tarifesiyle aynı kamu fiyatı üzerinden sunmak zorundadır; gece hizmeti nedeniyle ek bir hizmet bedeli talep edilemez.",
    ],
    keyTakeaways: [
      "Hafta içi nöbet süresi akşam 19:00'da başlar, ertesi gün sabah 09:00'da biter.",
      "Pazar ve resmi tatillerde nöbetçi eczaneler 24 saat boyunca kesintisiz açıktır.",
      "Nöbet saatlerinde ilaç fiyatları değişmez; ek gece ücreti uygulanmaz.",
      "Büyük ilçelerde nüfus yoğunluğuna göre aynı gece birden fazla bölgede nöbetçi eczane atanır.",
    ],
  },
  {
    id: "sgk-katilim-payi-ve-esdeger-ilac",
    category: "İlaç Fiyatları ve SGK",
    readMinutes: 5,
    updatedAt: "2026-12-18 (Editoryal İnceleme)",
    title: "SGK İlaç Katkı Payı, Muayene Ücreti ve Eşdeğer İlaç Farkı Nasıl Hesaplanır?",
    summary:
      "Emekli ve çalışan hastalar için %10 ile %20 ilaç katılım payı oranları, muayene ücreti tahsilatı, e-Reçete geçerlilik süresi ve muadil ilaç fiyat farklarının pratik açıklaması.",
    paragraphs: [
      "Sosyal Güvenlik Kurumu (SGK) kapsamındaki hastalar e-Reçete numarası ve T.C. kimlik numarası ile Türkiye'deki tüm anlaşmalı nöbetçi eczanelerden ilaçlarını alabilir. İlaç bedeli üzerinden hesaplanan standart katılım payı emekliler ve bakmakla yükümlü oldukları kişiler için %10 (maaştan kesinti), aktif çalışanlar için ise %20 (eczanede peşin tahsilat) oranında uygulanır.",
      "Birçok hasta eczanede ödediği tutarın yalnızca ilaçtan kaynaklandığını düşünse de, devlet, eğitim-araştırma ve özel hastane muayenelerine ait muayene katılım payları da ilk eczane işleminde sistem tarafından otomatik yansıtılır. Ayrıca reçetedeki orijinal markanın fiyatı SGK'nın baz aldığı en ucuz eşdeğer taban fiyatının üzerinde ise aradaki fiyat farkı hasta tarafından ödenir.",
      "Acil servis veya poliklinik tarafından düzenlenen e-Reçeteler, düzenlendiği tarihten itibaren 4 iş günü içinde herhangi bir eczaneden karşılanmalıdır. Bu süre geçildiğinde MEDULA provizyon sistemi reçeteyi otomatik olarak kapatır ve hekimin yeniden reçete düzenlemesi gerekir.",
    ],
    keyTakeaways: [
      "e-Reçeteler düzenlenme tarihinden itibaren 4 iş günü geçerlidir.",
      "Emekli ilaç katılım payı %10, aktif çalışan ilaç katılım payı %20'dir.",
      "Eşdeğer ilaç (aynı etken madde, farklı marka) tercihi fiyat farkını ortadan kaldırabilir.",
      "Kronik hastalıklara ait geçerli sağlık kurulu raporlu ilaçlar katkı payından muaf tutulabilir.",
    ],
  },
  {
    id: "renkli-recete-ve-antibiyotik-kurallari",
    category: "Güvenli İlaç Kullanımı",
    readMinutes: 4,
    updatedAt: "2026-12-18 (Editoryal İnceleme)",
    title: "Beyaz, Kırmızı, Yeşil, Mor ve Turuncu Reçete Nedir? Antibiyotik Neden Reçetesiz Verilmez?",
    summary:
      "Türkiye İlaç ve Tıbbi Cihaz Kurumu (TİTCK) Renkli Reçete Sistemi kuralları, reçetesiz satılamayan ilaç grupları ve akılcı antibiyotik kullanımının önemi.",
    paragraphs: [
      "Türkiye'de ilaç güvenliğini sağlamak ve kontrolsüz tüketimi önlemek amacıyla tüm eczaneler TİTCK İlaç Takip Sistemi (İTS) ve Renkli Reçete Sistemi (RRS) ile anlık bağlantılıdır. Basit ateş düşürücüler, bazı burun spreyleri ve topikal kremler eczacı danışmanlığında reçetesiz temin edilebilirken antibiyotikler, kortizonlu sistemik ilaçlar ve kronik tedavi ürünleri kesinlikle doktor reçetesi gerektirir.",
      "Özellikle gece nöbetçi eczanelerde en sık geri çevrilen taleplerin başında reçetesiz antibiyotik isteği gelir. İTS karekod sistemi reçete olmadan antibiyotik satışına teknik olarak da izin vermez; bu uygulama gereksiz antibiyotik direncini engellemek için yürürlükteki Sağlık Bakanlığı akılcı ilaç politikasının temel parçasıdır.",
      "Yeşil reçete sakinleştirici ve psikotrop ilaçlar için, kırmızı reçete güçlü narkotik ağrı kesiciler için, mor reçete kan ürünleri (immünoglobulin ve pıhtılaşma faktörleri) için, turuncu reçete ise hemofili faktör preparatları için kullanılır. Bu özel reçeteler hastane veya uzman hekim onayı olmaksızın karşılanamaz.",
    ],
    keyTakeaways: [
      "Antibiyotikler Türkiye'de 2013'ten beri tüm eczanelerde yalnızca doktor reçetesiyle satılır.",
      "Her ilaç kutusundaki karekod İTS üzerinden eczane çıkışında doğrulanır; sahte ilaç riski sıfıra indirilir.",
      "Soğuk algınlığı ile bakteriyel enfeksiyon arasındaki ayrım yalnızca hekim muayenesi ile yapılabilir.",
    ],
  },
  {
    id: "gece-acil-eczane-mi-112-mi",
    category: "Acil Tıp Bilgilendirmesi",
    readMinutes: 4,
    updatedAt: "2026-12-18 (Editoryal İnceleme)",
    title: "Gece Acil Sağlık Durumunda Nöbetçi Eczaneye mi Yoksa 112 Acil Servise mi Başvurulmalı?",
    summary:
      "Hafif semptomlar ile acil tıbbi müdahale gerektiren belirtiler arasındaki kritik farklar; 112 Acil, 114 Zehir Danışma ve ALO 184 hatlarının doğru kullanımı.",
    paragraphs: [
      "Gece saatlerinde ortaya çıkan hafif baş ağrısı, mevsimsel alerji, hafif yanık bakımı veya yarım kalan bir reçetenin tamamlanması gibi durumlarda en yakın nöbetçi eczaneden destek almak uygundur. Eczacınız elinizdeki mevcut semptomlara göre reçetesiz kullanılabilecek temel ürünleri veya doktora başvurmanız gerekip gerekmediğini değerlendirebilir.",
      "Buna karşılık göğüs ağrısı, nefes darlığı, ani konuşma veya görme bozukluğu, durmayan kanama, yüksek ateşle birlikte bilinç bulanıklığı, bebeklerde solunum güçlüğü veya şiddetli alerjik reaksiyon (dudak/boğaz şişmesi) gibi kırmızı bayrak belirtilerinde vakit kaybetmeden 112 Acil Çağrı Merkezi aranmalı ya da en yakın hastanenin Acil Servisine gidilmelidir.",
      "Yanlışlıkla fazla ilaç alınması, çocukların ev içi kimyasallara maruz kalması veya şüpheli gıda zehirlenmelerinde Ulusal Zehir Danışma Merkezi'nin 7/24 ücretsiz 114 numaralı hattı hekimlerden anında toksikoloji yönlendirmesi almanızı sağlar.",
    ],
    keyTakeaways: [
      "Göğüs ağrısı, nefes darlığı ve ani nörolojik bulgularda doğrudan 112 Acil aranmalıdır.",
      "Zehirlenme ve yanlış doz ilaç alımlarında 114 UZEM 7/24 ücretsiz danışmanlık sunar.",
      "Nöbetçi eczane iğne veya serum uygulaması yapmaz; enjeksiyon işlemleri acil servis veya sağlık kabinlerinde yapılır.",
    ],
  },
  {
    id: "evde-ilk-yardim-ve-ilac-saklama",
    category: "Koruyucu Sağlık",
    readMinutes: 4,
    updatedAt: "2026-12-18 (Editoryal İnceleme)",
    title: "Evde Bulunması Gereken İlk Yardım Çantası ve Soğuk Zincir İlaç Saklama Kuralları",
    summary:
      "Ev ve seyahat eczane çantasında yer alması gereken temel malzemeler, son kullanma tarihi kontrolü ve insülin/aşı gibi 2–8°C ilaçların doğru muhafazası.",
    paragraphs: [
      "Ev içinde yaşanan küçük kesikler, burkulmalar veya ani ateş yükselmelerinde ilk müdahaleyi yapabilmek için temel bir ilk yardım çantasını ulaşılabilir ama çocukların erişemeyeceği serin bir dolapta bulundurmak büyük kolaylık sağlar. Steril gazlı bez, hipoalerjenik flaster, povidon iyot veya alkol içermeyen yara antiseptiği, yanık jeli, elastik bandaj ve dijital ateş ölçer çantanın temel parçalarıdır.",
      "İlaçların etkinliğini koruyabilmesi için banyo gibi sıcak ve nemli ortamlarda değil, 25°C altındaki kuru alanlarda orijinal ambalajıyla saklanması gerekir. İnsülin kalemleri, bazı antibiyotik süspansiyonları ve biyolojik preparatlar ise buzdolabının dondurucu olmayan rafında (+2°C ile +8°C arası) korunmalıdır; donmuş bir soğuk zincir ilacı kesinlikle kullanılmamalıdır.",
      "Yılda en az iki kez evdeki ilaç dolabının gözden geçirilmesi ve son kullanma tarihi dolmuş şurup, damla veya tabletlerin çöpe atılmayıp belediyelerin atık ilaç toplama noktalarına ya da eczanelere teslim edilmesi hem ev güvenliği hem de çevre sağlığı açısından önemlidir.",
    ],
    keyTakeaways: [
      "Açılmış göz/kulak damlaları genellikle açıldıktan 15–30 gün sonra sterilliğini yitirir.",
      "Soğuk zincir ilaçlar dondurucuya değil, buzdolabı kapak içi yerine orta rafa konmalıdır.",
      "Tarihi geçmiş ilaçları çöpe veya lavaboya atmak yerine atık ilaç kutularına teslim edin.",
    ],
  },
  {
    id: "turkiye-turist-eczane-rehberi",
    category: "Ziyaretçi Rehberi",
    readMinutes: 3,
    updatedAt: "2026-12-18 (Editoryal İnceleme)",
    title: "Yabancı Ziyaretçiler ve Turistler İçin Türkiye'de Eczane (Eczane / Nöbetçi Eczane) Kullanımı",
    summary:
      "Türkiye'yi ziyaret eden turistlerin 'E' tabelalı eczanelerde ilaç muadili bulması, reçete kuralları ve pasaport ile işlem detayları.",
    paragraphs: [
      "Türkiye'deki tüm serbest eczaneler dış cephelerinde kırmızı veya gece aydınlatmalı 'E' harfi ve 'ECZANE' tabelası taşır. Mesai saatleri dışında nöbetçi olan eczanelerin vitrinlerinde ise günün nöbetçi eczanelerinin adres, telefon ve QR konum bilgilerini gösteren ışıklı nöbet levhaları yer alır.",
      "Yurt dışından gelen ziyaretçilerin sık kullandığı Paracetamol/Acetaminophen (Tylenol, Panadol) Türkiye'de Parol veya Minoset adıyla; Ibuprofen (Advil, Nurofen) ise Brufen, Arfen veya Dolgit gibi yerel eşdeğerlerle satılır. Ancak etken madde alerjileri ve kronik hastalıklar için kendi ilacınızın orijinal kutusunu veya etken madde adını (INN) eczacıya göstermek en güvenli yöntemdir.",
      "Turistler için Türkiye'de SGK indirimi uygulanmadığından ödemeler Sağlık Bakanlığı'nın belirlediği resmi perakende satış fiyatı üzerinden kredi kartı veya nakit Türk Lirası ile yapılır; kasa fişinizi seyahat sağlık sigortası geri ödemesi için saklamanız önerilir.",
    ],
    keyTakeaways: [
      "Reçete için ülkenizde kullandığınız ilacın etken madde (INN) adını not edin.",
      "Seyahat sağlık sigortanız varsa eczane faturasını ve doktor reçetesini mutlaka saklayın.",
      "Çok dilli ilaç muadili tablomuza Turist İlaç Muadilleri Rehberi sayfasından ulaşabilirsiniz.",
    ],
  },
];

export const PHARMACY_FAQ_ITEMS: FaqEntry[] = [
  {
    id: "hours",
    question: "Nöbetçi eczaneler saat kaça kadar açık kalır?",
    answer:
      "Hafta içi günlerde normal eczaneler 19:00'da kapanırken nöbetçi eczaneler saat 19:00'dan ertesi sabah 09:00'a kadar aralıksız açık kalır. Pazar ve resmi tatillerde ise sabah 09:00 devrinden ertesi sabah 09:00'a kadar 24 saat boyunca kesintisiz hizmet verilir.",
  },
  {
    id: "fee",
    question: "Nöbetçi eczaneden gece ilaç alınca ek nöbet farkı ödenir mi?",
    answer:
      "Hayır. Türkiye'de ilaçların perakende satış fiyatları Sağlık Bakanlığı (TİTCK) tarafından belirlenir ve gündüz ya da gece nöbet saatlerinde hiçbir ekstra servis ücreti veya gece zammı uygulanamaz.",
  },
  {
    id: "sgk",
    question: "Gece nöbetçi eczanede SGK ve e-Reçete geçerli midir?",
    answer:
      "Evet. Nöbetçi eczaneler SGK MEDULA ve İlaç Takip Sistemi'ne (İTS) 7/24 bağlıdır. Devlet, üniversite veya özel hastanelerin acil servislerinden yazılan e-Reçeteler T.C. kimlik numarası ile gece saatlerinde de aynı SGK katılım payıyla karşılanır.",
  },
  {
    id: "prescription-validity",
    question: "Acilde yazılan e-Reçete kaç gün içinde alınmalıdır?",
    answer:
      "e-Reçeteler düzenlendiği gün dahil olmak üzere 4 iş günü geçerlidir. 4 iş günü sonunda sistem üzerinden karşılanmayan reçeteler geçerliliğini yitirir.",
  },
  {
    id: "injection",
    question: "Nöbetçi eczanelerde iğne veya serum yapılır mı?",
    answer:
      "Eczacılık mevzuatına göre eczaneler ilaç danışmanlığı ve temini sunar; damar yolu, serum veya intramüsküler enjeksiyon uygulamaları hastane acil servisleri, Aile Sağlığı Merkezleri veya yetkili sağlık kabinlerinde yapılır.",
  },
  {
    id: "antibiotics",
    question: "Nöbetçi eczaneden reçetesiz antibiyotik alınabilir mi?",
    answer:
      "Hayır. Akılcı İlaç Kullanımı politikası ve İTS mevzuatı uyarınca tüm antibiyotikler Türkiye'de yalnızca doktor reçetesi ile satılabilir.",
  },
  {
    id: "data-verification",
    question: "Nöbetçi Eczanem sitesindeki listeler ne sıklıkla ve nasıl güncellenir?",
    answer:
      "Listeler Bölge Eczacı Odaları (BEO, İEO, İZEO vb.), İl Sağlık Müdürlükleri ve e-Devlet/TİTCK resmi nöbet çizelgelerinden çekilir; her gün sabah 09:00 nöbet devri ile birlikte otomatik senkronize edilir.",
  },
  {
    id: "gps-nearby",
    question: "İlçe sınırına yakın bir noktadayım, sadece kendi ilçemi mi görmeliyim?",
    answer:
      "Hayır. Ana sayfada konum izni verdiğinizde sistem ilçe veya il sınırına takılmadan GPS koordinatınıza göre kuş uçuşu en yakın 15 açık nöbetçi eczaneyi mesafe sırasıyla listeler.",
  },
];

export function buildRegionEditorialSummary(cityName: string, districtName?: string | null): {
  heading: string;
  paragraphs: string[];
} {
  const cleanCity = cityName || "Türkiye";
  const cleanDist = districtName && districtName !== "Tümü" ? districtName : null;
  const area = cleanDist ? `${cleanCity} ${cleanDist}` : cleanCity;

  return {
    heading: `${area} Nöbetçi Eczane Çalışma Esasları ve Ziyaret Önerileri`,
    paragraphs: [
      `${area} bölgesinde günün nöbetçi eczaneleri ${cleanCity} Eczacı Odası ve İl Sağlık Müdürlüğü tarafından belirlenen günlük çizelgeye göre akşam 19:00'dan ertesi sabah 09:00'a kadar hizmet verir. Pazar ve resmi tatil günlerinde nöbet değişimi sabah 09:00'da gerçekleşir.`,
      `${area} içindeki acil sağlık ihtiyaçlarınızda kartların üzerindeki telefon numarasından eczaneye tek dokunuşla ulaşıp nöbet teyidi alabilir, 'Yol Tarifi' bağlantısıyla Google Haritalar üzerinden adım adım rota oluşturabilirsiniz. Acil tıbbi müdahale gerektiren durumlarda 112 Acil Çağrı Merkezi veya en yakın hastane acil servisine başvurunuz.`,
    ],
  };
}
