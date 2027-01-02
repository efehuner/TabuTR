/** TabuTR – "Kim Yapar?" (Most Likely To) yerleşik soru veri seti ve yardımcıları. */

import { uid } from '../utils.js';

export const KIMYAPAR_CATEGORIES = [
  {
    id: 'gunluk',
    name: 'Günlük & Saçma',
    icon: '😂',
    color: '#f59e0b',
    description: 'Gündelik hayatın en komik ve saçma alışkanlıkları.',
  },
  {
    id: 'kaos',
    name: 'Kaos & İtiraf',
    icon: '🔥',
    color: '#e11d48',
    description: 'Yakın arkadaş grubunda kahkaha koparacak cesur sorular.',
  },
  {
    id: 'parti',
    name: 'Parti & Tatil',
    icon: '🎉',
    color: '#8b5cf6',
    description: 'Buluşmalar, yolculuklar ve gece planları.',
  },
  {
    id: 'aile',
    name: 'Aile & Ev Hali',
    icon: '🏠',
    color: '#10b981',
    description: 'Aileyle ve ev arkadaşlarıyla rahatça oynanabilecek durumlar.',
  },
  {
    id: 'sosyal',
    name: 'Sosyal Medya & Modern Hayat',
    icon: '📱',
    color: '#0ea5e9',
    description: 'Stalk, DM, mesajlara geç dönme ve telefon alışkanlıkları.',
  },
];

export const KIMYAPAR_CATEGORY_MAP = Object.fromEntries(
  KIMYAPAR_CATEGORIES.map((c) => [c.id, c])
);

const RAW_QUESTIONS = {
  gunluk: [
    'Zombi kıyametinde ilk 5 dakikada kim elenir?',
    'Elinde telefonu varken bütün evde telefonunu kim arar?',
    'Gözlüğünü kafasının üstüne koyup "Gözlüğüm nerede?" diye kim bağırır?',
    'Alarmını 5 dakika arayla 12 kez kurup yine de uyuyakalan kim olur?',
    'Markete sadece ekmek almaya girip iki poşet abur cuburla kim çıkar?',
    'Sipariş verirken "fark etmez" deyip yemek gelince herkesin tabağından kim tırtıklar?',
    'İnternette sadece bir tarif bakmaya girip iki saat sonra uzay belgeseli izlerken kim yakalanır?',
    'Kendi anlattığı şakaya herkesten önce ve herkesten çok kim güler?',
    'Asansörde yanlışlıkla durdurma düğmesine basıp soğukkanlılığını kim kaybeder?',
    'Yolda giderken takılıp düşmeye ramak kala etrafa bakıp "bilerek yaptım" havası kim atar?',
    'Yeni aldığı beyaz ayakkabıyı ilk giydiği gün çamura kim basar?',
    'Saçını kestirip eve döndüğünde "eskisi daha iyiydi" diye aynanın karşısında kim dram yapar?',
    'Güneşli havada şemsiye taşıyıp sağanak yağmurda sırılsıklam kim kalır?',
    'Yemek siparişinin gelmesine 2 dakika kala uyuyakalıp kuryeyi kim kapıda bekletir?',
    'Bozulan bir cihazı "bir vurayım düzelir" mantığıyla kim tamamen bozar?',
    'Eczaneye girip sadece vitamin almaya niyetlenirken diş fırçası koleksiyonuyla kim çıkar?',
    'Duşta kendi kendine Oscar konuşması veya röportaj provası kim yapar?',
    'Kışın ortasında terlikle çöpe çıkıp kapının yüzüne kapanmasıyla kim baş başa kalır?',
    'Toplantı veya derste kamerası açık sanıp donmuş gibi dakikalarca kim oturur?',
    'Berberde/kuaförde istediğiyle hiç alakası olmayan bir saçla çıkıp yine de "çok güzel oldu" diye kim gülümser?',
    'Bir filmi açıp ilk 10 dakikasında uyuduktan sonra "çok güzel filmdi" diye kim yorum yapar?',
    'Çantasının dibinde 3 yıllık fiş, tek bir küpe ve tarihi geçmiş şeker kim taşır?',
    'Hızlı yürürken yanlış sokaktan dönüp "buradan da çıkıyordur" diye 20 dakika yürüyen kim olur?',
    'Gittiği her yerde en yakın prizin nerede olduğunu saniyesinde kim tespit eder?',
    'Buzdolabının kapağını açıp hiçbir şey almadan üç kez kapatıp tekrar kim açar?',
    'Bir şeye "asla yemem" dedikten 10 dakika sonra ikinci porsiyonu kim söyler?',
    'Şarjı %1 kalana kadar prizden uzak durup tam kritik anda telefonu kapanan kim olur?',
    'İsimleri saniyesinde unutup tüm sohbet boyunca karşısındakine "kanka/hocam" diye kim hitap eder?',
    'Bir eşyayı "buraya koyayım ki kaybetmeyeyim" deyip bir daha ömür boyu kim bulamaz?',
    'Kendi doğum gününde pastayı üflerken saçını yanlışlıkla alev almaya kim yaklaştırır?',
    'Restoranda garsona "afiyet olsun" deyince "sağ ol, sana da" diye kim yapıştırır?',
    'Kulaklığı takılıyken dışarıdan ne kadar bağırdığını fark etmeden kim şarkı söyler?',
    'Yeni başladığı diyeti aynı günün akşamında "yarın pazartesi, o zaman başlarım" diye kim bozar?',
    'Haritaya bakarak yürürken yanlış yöne gidip mavi okun dönmesini bekleyen kim olur?',
    'Bir böcek gördüğünde kahraman gibi ortaya atılıp ilk hareketinde bağırarak kim kaçar?',
    'Önemli bir sunumdan önce bütün gece hazırlanmak yerine masasını ve dolabını kim düzenler?',
    'İki sokak öteye gitmek için arabaya binip park yeri aramakla yarım saat kim harcar?',
    'Çayını/kahvesini soğuyana kadar unutup mikrodalgada üçüncü kez kim ısıtır?',
    'Sadece 10 dakikalık iş için bilgisayarda 47 tane sekme kim açar?',
    'Fırtınalı havada "şemsiye ters dönmez ya" diyip iki saniye sonra elinde telle kim kalır?',
    'Kıyafetini ters giydiğini ancak günün sonunda aynada kim fark eder?',
    'Sıraya girmeyi hiç sevmediği halde yanlış sıranın en sonunda yarım saat kim bekler?',
    'Sokakta yürürken kedi görünce bütün planlarını iptal edip 15 dakika onunla kim konuşur?',
    'Bir şeye çok sinirlenip uzun bir tirat attıktan sonra "ama neyse ya, boş ver" diye kim yumuşar?',
    'Kafede otururken yan masanın sohbetini dinlemeye dalıp kendi kahvesini kim devirir?',
    'Sinemada film başlamadan önce bütün mısır kovasını kim bitirir?',
    'Kendi el yazısını ertesi gün okuyamayıp şifre çözücü gibi kim inceler?',
    'Bir eşyayı tamir ettikten sonra elinde "bunlar fazlalık herhalde" diye 3 vida kim artırır?',
    'Evden çıkmadan önce ütü/ocak/kapı üçlüsünü kontrol etmek için üç kez geri dönen kim olur?',
    'Açık büfede tabağını mimari bir başyapıt gibi tepeleme kim doldurur?',
    'Yılbaşında yazdığı spor ve kitap okuma listesine ocak ayının 4\'ünde kim veda eder?',
    'Aynı ayakkabıdan iki farklı çift varmış gibi yanlışlıkla farklı tekleri kim giyer?',
    'Doktorun verdiği reçeteye bakıp "bunu internete bir sorayım" diye kim panik yapar?',
    'Metroda ineceği durağı müzik dinlerken kaçırıp şehrin öbür ucuna kim gider?',
    'Hediye paketini açarken yırtmamaya özen gösterip sonunda sinirlenerek kim parçalar?',
    'Pahalı bir krem alıp "bitmesin" diye kullanmaya kıyamadığı için tarihini kim geçirir?',
    'Kalabalık bir ortamda yanlış kişiye el sallayıp olayı saçını düzeltiyormuş gibi kim kurtarır?',
    'Taze boyanmış bank uyarısını okuduğu halde elini sürüp kontrol eden kim olur?',
    'Yemek yaparken tarife bakıp "göz kararı yeter" dedikten sonra itfaiyeyi aratacak kıvama kim getirir?',
    'Bilgisayarda şifresini "unutulmayacak bir şey" koyup 5 dakika sonra kendisi de kim unutur?',
  ],
  kaos: [
    'Grubun gizli bir sırrını "kimseye söylemeyeceğine söz ver" diye 4 kişiye kim yayar?',
    'Eski sevgilisine "nasılsın, rüyamda gördüm" bahanesiyle gece yarısı mesajı kim atar?',
    'Bir kavgayı ayırmak isterken yanlış cümle kurup ateşe kim benzin döker?',
    'Arkadaş grubundaki herkesi aynı anda bir WhatsApp grubunda pot kırarak kim ifşa eder?',
    '"Ben hiç kıskanmam" dedikten sonra 5 dakika içinde dedektiflik bürosu kim kurar?',
    'Hoşlandığı kişiyi görünce bütün normal insan özelliklerini kaybedip kim saçmalar?',
    'Dedikodu yapmayı sevmediğini söyleyip "ee sonra ne olmuş?" diye öne kim eğilir?',
    'Bir yalan uydurup yakalanmamak için üzerine üç katmanlı yeni hikaye kim inşa eder?',
    'Başkasının telefonundan yanlışlıkla galeriye kaydırıp hiç görmemesi gereken şeyi kim görür?',
    'Flörtüyle ilk buluşmada bütün çocukluk travmalarını ve aile ağacını kim anlatır?',
    '"Benden duymuş olma ama..." cümlesiyle bütün odanın nabzını kim yükseltir?',
    'Arkadaşının eski sevgilisiyle konuşma ihtimalini "sadece medeni bir şekilde" diye kim savunur?',
    'Bir konuda haksız olduğunu anladığı halde "benim demek istediğim o değildi" diye kim direnir?',
    'Gece 2\'de aldığı hayat kararından sabah 9\'da "kim yazmış bunları?" diye kim pişman olur?',
    'Masadaki sessizliği bozmak için en gereksiz ve en bomba itirafı kim ortaya atar?',
    'Sevmediği birinin arkasından konuştuktan hemen sonra onunla kanka gibi kim sohbet eder?',
    'Kendi hakkında söylenen küçücük bir eleştiriyi 4 yıl boyunca hafızasında kim saklar?',
    'Kavgada "haklısın" deyip içten içe bir sonraki hamlesini planlayan kim olur?',
    'Bir arkadaşına "bunu sakın yapma" diye akıl verip ertesi hafta aynısını kendisi kim yapar?',
    'Yanlışlıkla başkası hakkında yazdığı mesajı doğrudan o kişiye kim gönderir?',
    '"Ben kimseye trip atmam" deyip 3 gün boyunca tek kelimelik cevaplar kim verir?',
    'Çekilişle seçilen bir sırrı saklamak zorunda kalsa 10 dakika içinde yüz ifadesiyle kim ele verir?',
    'Bir ortamda "aramızda kalsın" denilen her şeyi bir belgesel anlatıcısı gibi kim aktarır?',
    'Flörtünün "iyiyim" mesajını 6 farklı uzmanla analiz edip kriz masası kim kurar?',
    'Aynı anda iki farklı arkadaş grubuna söz verip ikisine de "yoldayım" yalanını kim söyler?',
    'Tartışmada aklına en efsanevi cevabı 3 gün sonra duşta kim getirir?',
    'Kıskançlık yüzünden karşısındakinin profiline sahte hesaptan kim bakar?',
    'İstemeden de olsa herkesin planını bozan o meşhur "son dakika iptalini" kim yapar?',
    'Birine hediye almayı unutup evdeki şık bir eşyayı "sana özel aldım" diye kim paketler?',
    '"Asla affetmem" dediği kişiden ilk güzel mesaj gelince kim yelkenleri suya indirir?',
    'Bir sırrı ağzından kaçırdıktan sonra "ben onu senin bildiğini sanıyordum" diye kim kıvırır?',
    'Kendi yaptığı bir hatayı "aslında herkesin suçu" noktasına kadar kim ustalıkla çevirir?',
    'Gece boyunca "hayatım çok sakin" deyip ertesi sabah 10 maddelik kaos raporu kim çıkarır?',
    'Birinin eski sevgilisinin yeni sevgilisini bile araştırıp kim CV\'sini ezberler?',
    'Grup içinde en çok "bir şey anlatacağım ama kimseye kızmak yok" ön hazırlığını kim yapar?',
    'Yeni tanıştığı biriyle 2 saatte düşman olup 1 hafta sonra en yakın arkadaş kim olur?',
    'Hoşlandığı kişinin sevdiği grubu/takımı 10 yıldır tutuyormuş gibi kim davranır?',
    'Gerçeği söylese kurtulacağı yerde panikle imkansız bir bahane kim uydurur?',
    'Başkasının sevgilisine veya flörtüne verilen şakayı yanlışlıkla en yanlış anda kim patlatır?',
    'Bir film veya dizi karakterine takıntılı olup gerçek hayatta onu kim taklit eder?',
    'Arkadaşının telefonunda "kim yazmış?" diye ekrana en gizlice ama en belli ederek kim bakar?',
    'İddiaya girip kaybedince "o sayılmaz, benim kastettiğim başka şeydi" diye kim itiraz eder?',
    'Kendi açtığı tartışma büyüyünce sessizce arkaya çekilip çekirdek çitleyerek kim izler?',
    'Birine sinirlenip uzun bir sitem mesajı yazdıktan sonra tam gönderecekken "neyse" deyip sileceği yerde yanlışlıkla gönderen kim olur?',
    'Masadaki iki kişinin arasındaki gerilimi herkes fark etmemiş gibi yaparken yüksek sesle kim dile getirir?',
    'Yıllardır görmediği biriyle karşılaşınca adını hatırlamamak için 5 dakika boyunca kim dolambaçlı konuşur?',
    'Sevgilisiyle tartışınca arkadaş grubunu gece 3\'te acil durum toplantısına kim çağırır?',
    'Hiç kimsenin cesaret edemediği o garip soruyu garsona, şoföre veya hocaya kim sorar?',
    'Birinin "bu sırrı mezara götüreceksin" dediği bilgiyi kahve eşliğinde kim servis eder?',
    'Eski mesajları okuyup "ben bunları nasıl yazmışım?" diye utançtan yastığa kim gömülür?',
    'Arkadaşının yaptığı yemeği beğenmediği halde "tadı çok ilginç, farklı bir yorum olmuş" diye kim diplomatik yalan söyler?',
    'Bir ortamda yanlışlıkla kendi kendine konuşurken yakalanıp olayı telefonla konuşuyormuş gibi kim bağlar?',
    'İki kişi tartışırken "aslında ikiniz de haklısınız" deyip iki tarafı da kendine kim kızdırır?',
    'Yeni birine "ben çok gizemli biriyim" imajı çizmeye çalışıp 15 dakikada tüm hayatını kim döker?',
    'Grupta "kimse bir şey söylemeyecek" diye anlaşılıp ilk 30 saniyede konuşan kim olur?',
    'Başkasının başına gelen komik olaya gülmeye çalışmamak için kendini sıkarken kim patlar?',
    'En masum yalanı söylerken bile kulakları kızarıp bütün dünyaya kim kendini yakalatır?',
    'Sosyal medyada "mutlu ve umursamaz" story atıp arka planda 3 saat dertlenen kim olur?',
    'Bir ilişkide ilk "biz şimdi neyiz?" konuşmasını en erken ve en doğrudan kim açar?',
    'Bütün gece "ben asla o kadar ileri gitmem" deyip ertesi gün hikayenin başrolü kim çıkar?',
  ],
  parti: [
    'Tatile giderken bavuluna 4 günlük plan için 18 farklı kombin kim koyar?',
    'Uçağı veya otobüsü son 5 dakikada koşarak yakalayıp bütün yol boyunca nefes nefese kim oturur?',
    'Partiye "biraz uğrayıp kalkacağım" diye gelip mekanın ışıkları açılana kadar kim kalır?',
    'Tatilde "bol bol dinleneceğiz" deyip sabah 6\'da herkesi müze turuna kim kaldırır?',
    'Grup tatilinde bütün bütçe hesabını Excel tablosuyla kuruşu kuruşuna kim tutar?',
    'Yolculukta DJ koltuğunu ele geçirip 3 saat boyunca sadece kendi favori listesini kim çalar?',
    'Kamp yapalım fikrini ortaya atıp ilk sivrisinekte en yakın otele kim kaçmak ister?',
    'Partide herkes dans ederken bir köşede mekanın kedi veya köpeğiyle kim sohbet eder?',
    'Hesap gelir gelmez aniden telefonuyla çok önemli bir iş halletmeye veya tuvalete kim gider?',
    'Tatil planını 6 ay öncesinden yapıp yola çıkmadan bir gün önce "çok yorgunum" diye kim caymaya çalışır?',
    'Gittiği her şehirde "en iyi lokal yer" diye 2 kilometre yürütüp sonunda ortalama bir kafeye kim oturtur?',
    'Karaoke gecesinde "ben utanırım, söylemem" deyip mikrofonu bir daha kimseye kim bırakmaz?',
    'Gece yürüyüşünde "kısa yol biliyorum" deyip grubu çıkmaz sokağa kim sokar?',
    'Fotoğraf çekerken tek bir iyi kare için grubu 47 kez aynı pozda kim bekletir?',
    'Uzun otobüs/uçak yolculuğunda tekerlekler döner dönmez horlayarak kim uyuyakalır?',
    'Konserde bütün şarkıları bağıra bağıra söyleyip ertesi gün tamamen kısık sesle kim uyanır?',
    'Pikniğe gelirken çatal, bıçak, peçete gibi en kritik eşyayı evde kim unutur?',
    'Denize girerken "su buz gibiymiş" deyip yarım saat boyunca bileğine kadar ıslanarak kim bekler?',
    'Yurtdışı tatilinde ilk gün bütün hediyelik eşya parasını buzdolabı magnetlerine kim harcar?',
    'Partide tanımadığı biriyle 10 dakikada kaynaşıp "seni mutlaka diğer grupla tanıştırmalıyım" diye kim yapışır?',
    'Oteldeki açık büfeden tabağına "bir daha bulamam" mantığıyla 12 çeşit peynir kim alır?',
    'Araba yolculuğunda arka koltuktan navigasyona karşı çıkıp "ben buradan daha iyi bilirim" diye kim yönetir?',
    'Ev partisinin ertesi sabahında herkesten önce uyanıp salonu temizlemeye kim başlar?',
    'Tatil bavuluna güneş kremi koymayı unutup ikinci gün ıstakoz gibi kim kızarır?',
    'Mekan rezervasyonunu "hallettim" deyip kapıda listede adını bulamayınca kim şaşırır?',
    'Gece dışarı çıkınca ayakkabıları vurduğu için eve yalın ayak yürümeyi kim göze alır?',
    'Yolculukta molaya girilince otobüsten en son inip marketten eli kolu dolu en son kim döner?',
    'Parti oyunlarını gereğinden fazla ciddiye alıp kaybettiğinde rövanş için ortalığı kim ayağa kaldırır?',
    'Tatilde telefonunu "acil bir şey olursa" diye uçak moduna almayı reddeden kim olur?',
    'Çadır kurarken kullanım kılavuzunu atıp parçaları tersten takarak sanatsal bir yapı kim çıkarır?',
    'Yol boyunca "çok açım" diye 10 kez hatırlatıp mola yerinde sadece bir küçük su kim alır?',
    'Gece planında buluşma saatinden 1 saat önce "hazır mısınız?" diye yazıp kendisi en geç kim çıkar?',
    'Tatil dönüşü bavulunun yarısını açmadan odanın köşesinde 3 hafta kim bekletir?',
    'Plajda şezlong kavgasını önlemek için sabah 7\'de havlu bırakma operasyonu kim düzenler?',
    'Partinin müzik listesi beğenilmeyince gizlice Bluetooth\'a bağlanıp kendi şarkısını kim açar?',
    'Yolculukta şarj kablosu ve powerbank\'i yanında olmayıp herkesin şarjını kim sömürür?',
    'Doğum günü sürprizini organizasyon sırasında yanlışlıkla kutlanacak kişiye kim ağzından kaçırır?',
    'Grupça yemek yerken "ben ortaya salata alayım" deyip herkesin patates kızartmasını kim bitirir?',
    'Kayak veya doğa tatilinde aktiviteden çok sıcak çikolata ve fotoğraf kısmıyla kim ilgilenir?',
    'Tatil fotoğrafı çekilirken rüzgardan dolayı her karede saçları yüzünü kapatan kim olur?',
    'Sabah kahvaltısı planına öğleden sonra 2\'de uyanıp "şimdi brunch sayılır" diye kim katılır?',
    'Gece boyunca "ben erken kalkacağım" deyip sabah grubun en zor uyandırılanı kim olur?',
    'Sürpriz parti için saklanırken heyecanını tutamayıp "sürpriz!" diye erken kim bağırır?',
    'Tatil biterken eve dönmek istemeyip "buraya taşınsak ne olur?" diye ciddi ciddi ev fiyatlarına kim bakar?',
    'Partide herkesin telefonunu, ceketini ve çantasını emanet ettiği "güvenilir vestiyer" kim olur?',
    'Araba kiralama veya bilet alma işinde en son dakikaya bırakıp iki katı fiyat kim öder?',
    'Festivalde grubu kaybedip yarım saat sonra sahnenin en önünde yeni arkadaşlarıyla kim bulunur?',
    'Tatil köyünde animatörlerin çağırdığı her etkinliğe tereddütsüz kim atlar?',
    'Otelin minibarındaki suyu bile pahalı bulup "ben dışarıdan alırım" diye yarım saat market kim arar?',
    'Yemek sonrası "tatlı yemeyeceğim" deyip gelen tatlıdan ilk ve en büyük kaşığı kim alır?',
    'Gece dönüşü takside şoförle bütün hayat felsefesi ve ülke ekonomisi üzerine kim derin sohbete girer?',
    'Bir hafta sonu kaçamağına bile "belki lazım olur" diye şık abiye/takım elbise kim götürür?',
    'Tatil boyunca "gün batımını yakalayalım" deyip tam 5 dakika geç kalarak sadece karanlığa kim yetişir?',
    'Grup mesajında plan yapılırken hiç fikir vermeyip plan kesinleşince "orası çok uzak ya" diye kim itiraz eder?',
    'Kamp ateşinde marshmallow yakmaya çalışırken ilk saniyede kömüre kim çevirir?',
    'Partide ışıklar veya müzik değişince kendi kendine klip çekiyormuş gibi kim dans eder?',
    'Yurtdışı seyahatinde iki kelime yabancı dil bilmediği halde vücut diliyle bütün esnafla kim anlaşır?',
    'Havalimanında güvenlik kontrolünde kemeri, saati, bozuk parasıyla iki kez cihazı kim öttürür?',
    'Tatilde her akşam "bugün erken yatalım" anlaşmasını ilk bozan kim olur?',
    'Partiden eve döndükten sonra sabah kalktığında "bu fotoğrafı kim çekmiş?" diye galeride kim şok olur?',
  ],
  aile: [
    'Televizyon kumandasını eline alıp bütün kanalları tek tek gezdikten sonra "izleyecek hiçbir şey yok" diyen kim olur?',
    'Salondaki koltukta "sadece gözlerimi dinlendiriyorum" deyip kanal değiştirilince "onu izliyordum!" diye kim uyanır?',
    'Evdeki herkesi "yemek hazır" diye çağırıp masa kurulmasına 15 dakika varken sofraya kim oturtur?',
    'Misafir gelmeden önceki son 10 dakikada bütün dağınıklığı tek bir dolaba kim tıkar?',
    'Termostat veya klima ayarını evin geri kalanından gizlice yarım derece kim değiştirir?',
    'Evde bozulan bir şeyi tamir etmek için "usta çağırmaya gerek yok" diyerek salonu şantiyeye kim çevirir?',
    'Pazar kahvaltısına "hemen geliyorum" deyip çay üçüncü kez demlenirken pijamayla kim iner?',
    'Evde en son biten tuvalet kağıdı rulosunu değiştirmeden yenisini kenara kim bırakır?',
    'Mutfakta sadece bir bardak su içip tezgaha üç farklı iz ve bir kaşık kim bırakır?',
    'Alışveriş poşetlerini eve getirip içindeki her şeyi aynı anda yerleştirirken "bu kadar parayı neye verdik?" diye kim şaşırır?',
    'Aile grubuna her sabah çiçekli ve parıltılı "günaydın" görseli kim gönderir?',
    'Kendi odası savaş alanı gibiyken salonda tek bir yastık yamuk durunca kim rahatsız olur?',
    'Buzdolabındaki "son dilim kimin?" gizeminin bir numaralı şüphelisi kim olur?',
    'Bir eşyayı "işe yarar belki" diyerek 12 yıl boyunca evin en üst rafında kim saklar?',
    'Bulaşık makinesini mühendislik harikası gibi yeniden dizmek için başkasının yerleştirdiğini kim bozar?',
    'Misafirlikten kalkarken "artık kalkalım" dedikten sonra kapı önünde 45 dakika daha kim sohbet eder?',
    'Evde elektrikler kesilince panik yerine ilk önce mum ve çay ocağı arayan kim olur?',
    'Elektrik faturası gelince "evde hangi ışıkları açık bırakıyorsunuz?" diye kim teftişe çıkar?',
    'Pazar günü ev temizliği başlarken aniden "benim çok önemli bir işim çıktı" diye kim ortadan kaybolur?',
    'Televizyondaki yarışma programında koltuktan "bunu nasıl bilemedi ya!" diye en çok kim bağırır?',
    'Yemekte "ellerine sağlık, çok güzel olmuş" deyip tuzu gizlice boca eden kim olur?',
    'Aile fotoğrafı çekilirken bir türlü telefonun doğru zamanlayıcısını tutturamayıp hep bulanık kim çeker?',
    'Evdeki herkes uyurken gece yarısı buzdolabının kapağını en sessiz açmaya çalışıp en çok gürültüyü kim çıkarır?',
    'Çamaşırları astıktan sonra "acaba yağmur yağar mı?" diye 10 dakikada bir pencereden kim bakar?',
    'Bayram ziyaretinde bütün harçlık veya şekerleri en hızlı kim toplar?',
    'Evdeki evcil hayvana "koltuğa çıkması yasak" dedikten 2 gün sonra yanında battaniyeyle kim uyur?',
    'Misafire "ev dağınık, kusura bakmayın" deyip aslında ameliyathane gibi parlayan bir salon kim gösterir?',
    'Evdeki Wi-Fi şifresini kimse bilmediğinde modemin arkasına eğilip tek kurtarıcı kim olur?',
    'Sabah uyanınca "kahve/çay içmeden benimle konuşmayın" modunda kim dolaşır?',
    'Yemek artanını dondurma kabına koyup ertesi hafta evdekileri büyük bir hayal kırıklığına kim uğratır?',
    'Market fişini inceleyip "bak şurada indirim varmış" diye 20 dakikalık analiz kim yapar?',
    'Aile toplantısında en eski çocukluk anısını açıp herkesi kahkahaya ve hafif utanca kim boğar?',
    'Kargo geldiğinde kapıyı açmak için evin diğer ucundan olimpiyat koşucusu gibi kim koşar?',
    'Televizyondaki diziyi "hiç sevmiyorum, saçma" deyip bir sonraki bölümün fragmanını en merakla kim bekler?',
    'Evde biri hapşırdığında saniyesinde "soğuk mu aldın, üstüne bir şey al" diye kim alarma geçer?',
    'Koltukların üstündeki örtüyü günde 8 kez düzelten kim olur?',
    'Hediye alınan yeni eşyayı "eski bozulana kadar dursun" diye kutusundan kim çıkarmaz?',
    'Evde bir ses duyduğunda "rüzgardandır" deyip sonra eline terlik alarak kontrol etmeye kim gider?',
    'Yılbaşı gecesi tombala oynarken en çok itiraz eden ve "torbayı iyi karıştır" diye uyaran kim olur?',
    'Kışın ortasında "ev çok sıcak oldu" deyip bütün pencereleri sonuna kadar kim açar?',
    'Telefonunun sesini sonuna kadar açıp bildirim geldikçe bütün evi kim yerinden sıçratır?',
    'Taze pişmiş poğaça veya kekin kokusunu kilometrelerce öteden alıp mutfakta ilk beliren kim olur?',
    'Evdeki bitkilere her gün konuşarak su verip hepsini orman gibi büyüten kim olur?',
    'Misafir gelir gelmez "size taze çay demleyeyim, bir de meyve keseyim" diye kim durmadan koşturur?',
    'Kendi kumandasını, yastığını ve bardak yerini kimseye vermeyen evin gizli hakimi kim olur?',
    'Yemek pişerken "tuzuna bir bakayım" diye tencerenin yarısını kim bitirir?',
    'Evde kaybolan çorabın tekini ararken çamaşır makinesinin içine kadar giren kim olur?',
    'Pazar sabahı erken uyanıp bütün evi süpürerek herkesin uykusuna saygıyla (!) son veren kim olur?',
    'Aile buluşmasında "senin boyun mu uzamış?" veya "biraz zayıflamış mısın?" cümlesini en çok kim kurar?',
    'Alınan mobilyayı eve getirince "acaba şuraya mı koysak?" diye ayda bir tüm salonu kim yeniden tasarlar?',
    'Sadece 5 dakikalığına çıktığı balkonda yan apartmandan biriyle 40 dakika kim sohbet eder?',
    'Yatmadan önce "birazdan geliyorum" deyip bütün evin ışıklarını kapatarak en son kim yatar?',
    'Tatlıyı saklamak için en yaratıcı dolap köşelerini keşfedip yine de yakalanan kim olur?',
    'Birlikte izlenecek film seçilirken 1 saat fragman izleyip sonunda "eski bildiğimiz bir şey açalım" diyen kim olur?',
    'Evin alışveriş listesinde olmayan ne varsa "indirimdeydi" bahanesiyle sepete kim atar?',
    'Misafir çocuğuna bütün oda koleksiyonunu ve oyuncaklarını "kırmadan oyna" diye kim emanet eder?',
    'Sofra kalkarken "bulaşıkları ben yıkarım" deyip aslında makineye dizmek için bile sabırsızlanan kim olur?',
    'Ailece oynanan masa oyunlarında kuralları kendi lehine en çok kim esnetir?',
    'Hava durumu sunucusu gibi her sabah pencereye bakıp "bugün sıkı giyinin" uyarısını kim yapar?',
    'Bayram temizliğinde "dolapların üstünü de silelim" fikrini ortaya atıp herkesi kim korkutur?',
  ],
  sosyal: [
    'Yanlışlıkla eski sevgilinin veya hoşlandığı kişinin 3 yıl önceki fotoğrafını kim beğenir?',
    'Gelen mesaja zihninden detaylıca cevap verip 4 gün sonra gerçekten yazmadığını kim fark eder?',
    'Bir hikaye atmadan önce 20 farklı filtre, şarkı ve yazı tipi deneyip sonunda vazgeçen kim olur?',
    'Telefonundaki okunmamış e-posta ve mesaj sayısı 10.000\'i geçtiği halde hiç rahatsız olmayan kim olur?',
    'Sesli mesaj atarken "kısa bir şey söyleyeceğim" deyip 6 dakikalık podcast kaydı kim gönderir?',
    'Grubun WhatsApp mesajlarını sadece bildirim çubuğundan okuyup "görmemişim" diye kim kıvırır?',
    'Gece 3\'te stalk yaparken telefon elinden kayıp yanlışlıkla görüntülü arama başlatan kim olur?',
    'Herhangi bir uygulamayı kapatıp 3 saniye sonra alışkanlıkla aynı uygulamayı kim tekrar açar?',
    'Yeni çıkan her viral akımı "ben buna asla girmem" deyip 1 hafta sonra ilk kim dener?',
    'Story\'sini kimin izlediğini kontrol etmek için günde 15 kez listeyi yukarıdan aşağıya kim yeniler?',
    'Önemli bir mesaja cevap vermeden önce taslağını 3 farklı arkadaş grubuna ekran görüntüsüyle kim sorar?',
    'Beğendiği bir fotoğrafı yakından inceleyeyim derken yanlışlıkla iki kez dokunup kalp atan kim olur?',
    'Telefon galerisinde 12.000 tane ekran görüntüsü olup hiçbirini bir daha kim açıp bakmaz?',
    'Bir videoyu "bunu kesin izle" diye atıp karşısındaki izlerken yüz ifadesini yakından kim takip eder?',
    '"Dijital detoks yapacağım" deyip 3 saat sonra bilgisayardan sosyal medyaya kim girer?',
    'Online alışveriş sepetine 40 tane ürün ekleyip bir hafta hayalini kurduktan sonra hiçbirini kim almaz?',
    'Mavi tikleri kapatıp "ben gizliliğime önem veriyorum" havası kim atar?',
    'Bir yorumun altına girip hiç tanımadığı insanlarla sabaha kadar fikir tartışmasına kim girer?',
    'Kendi fotoğrafını çekerken en doğal "haberim yokmuş gibi" pozunu bulmak için 80 kare kim harcar?',
    'Sosyal medyada gördüğü tuhaf bir tarifi veya kendin yap videosunu kaydedip asla kim uygulamaz?',
    'Grup sohbetinde sadece çıkartma ve emoji kullanarak bütün iletişimi kim sürdürür?',
    'Telefonu sessize alıp 3 gün boyunca hiçbir aramayı açmadıktan sonra "aaa, şarjım bitmiş" kim der?',
    'Stalk için açtığı yedek hesaptan yanlışlıkla ana hesaptaymış gibi yorum veya beğeni kim atar?',
    'Bir şeye güldüğünde telefonuna dönüp sessizce sarsılırken ortamda en şüpheli kişi kim olur?',
    'Şarkı sözüyle veya anlamlı alıntıyla kimseye belli etmeden "laf sokmalı" story kim atar?',
    'Görüldü yedikten sonra "acaba telefonunu mu düşürdü?" diye senaryo yazmaya kim başlar?',
    'Her yeni sosyal medya platformunda ilk gün hesap açıp 2 hafta sonra şifresini kim unutur?',
    'Fotoğraf paylaşırken en iyi caption\'ı bulmak için bütün edebiyat arşivini kim tarar?',
    'Zoom veya görüntülü görüşmede üstü gömlekli, altı pijama eşofmanlı yakalanma ihtimali en yüksek kim olur?',
    'Kendi sesini ses kaydından duyunca "bu gerçekten benim sesim mi?" diye şoka kim girer?',
    'Birinin "hemen arıyorum" mesajından sonra telefonu elinde tutup çalmasını endişeyle kim bekler?',
    'Arkadaşının attığı linke "sonra bakarım" deyip tam 2 hafta sonra kim kahkahalarla cevap verir?',
    'Sosyal medyada tatil veya yemek fotoğrafını paylaşana kadar kimseyi tabağına dokundurmayan kim olur?',
    'Karanlıkta telefona bakarken ekran ışığını kısmayı unutup kör olma tehlikesi kim atlatır?',
    'Aynı anda 4 farklı mesajlaşma uygulamasında 4 ayrı konuyu kim hiç karıştırmadan yönetir?',
    'Bir şeyi Google\'lamak yerine "sence şu neydi?" diye bütün odaya sorup en sonunda yine Google\'layan kim olur?',
    'Profil fotoğrafını beğenmediği için ayda üç kez değiştirip yine ilk haline kim döner?',
    'Sohbet esnasında aniden "dur, bunu mutlaka kaydetmem lazım" deyip sesli veya yazılı not alan kim olur?',
    'Ekran süresi raporu gelince telefonun ekranını hızla kapatıp kimseyle paylaşmayan kim olur?',
    'Sosyal medyada gördüğü bir ürünün yorumlarını 2 saat okuyup 1 yıldız veren tek kişinin yorumu yüzünden kim vazgeçer?',
    'Arkadaş grubundaki biri komik bir şey yazdığında "HAHAHAHA" yerine sadece "güzelmiş" diye kim soğuk cevap verir?',
    'Bluetooth kulaklığı bağlı sanıp toplu taşımada veya kafede videoyu son ses kim açar?',
    'Instagram\'da "Yakın Arkadaşlar" listesine yanlışlıkla eklememesi gereken birini kim ekler?',
    'Mesaj yazarken "yazıyor..." bildiriminde 5 dakika kalıp sonunda sadece "tamam" kim gönderir?',
    'Kısa video izlemeye başlayıp "son bir tane daha" derken sabah güneşinin doğduğunu kim fark eder?',
    'Telefonuna gelen güncelleme bildirimini 8 ay boyunca "sonra hatırlat" diyerek kim erteler?',
    'Bir fotoğrafın arka planında çıkan rastgele birini bile kırpmak veya silmek için yarım saat kim uğraşır?',
    'Sadece 1 tane meme/reels göndermek isterken üst üste 19 tane gönderip karşı tarafın bildirimlerini kim çökertir?',
    'Birinin biyografisini, etiketlendiği fotoğrafları ve takip listesini FBI hızıyla kim inceler?',
    'Ekranı kırık olduğu halde "idare ediyor ya" deyip 1,5 yıl boyunca cam parçalarıyla kim yaşar?',
    'Yanlışlıkla kendi kendine WhatsApp mesajı veya not gönderip bunu "önemli arşiv" olarak kim kullanır?',
    'Bir uygulama "konum izni istiyor" deyince önce korkup sonra sipariş vermek için saniyesinde kim kabul eder?',
    'Çekiliş gönderilerinin altına "arkadaşını etiketle" diye bütün rehberi kim bıktırır?',
    'Biri arayınca telefonu çalarken sessizce izleyip kapandıktan 2 dakika sonra "ne oldu?" diye kim mesaj atar?',
    'Kendi eski paylaşımlarını görüp "kim izin verdi bana bunları paylaşmam için?" diye hızla kim arşivler?',
    'Yalnızca arkadaşlarıyla konuşurken bile yanlışlıkla "kurumsal mail" diliyle ("bilginize sunarım") kim yazar?',
    'Otomatik düzeltmenin (autocorrect) kurbanı olup bambaşka ve utandırıcı bir kelime kim gönderir?',
    'Sohbetin en heyecanlı yerinde şarjı bittiği için ertesi güne kadar gizemli bir şekilde kim kaybolur?',
    'Wi-Fi şifresini sorduğunda "benimki zaten bağlı, hatırlamıyorum" deyip sadece kendi keyfine kim bakar?',
    'Sosyal medyada gördüğü bir testi çözüp "sonuç beni çok iyi anlatıyor" diye herkese kim yollar?',
  ],
};

function buildBuiltInQuestions() {
  const result = [];
  for (const cat of KIMYAPAR_CATEGORIES) {
    const list = RAW_QUESTIONS[cat.id] || [];
    for (let i = 0; i < list.length; i++) {
      const num = String(i + 1).padStart(2, '0');
      result.push({
        id: `ky-${cat.id}-${num}`,
        text: list[i],
        category: cat.id,
        isCustom: false,
      });
    }
  }
  return result;
}

const BUILT_IN_QUESTIONS = buildBuiltInQuestions();

export function getBuiltInKimyaparQuestions() {
  return BUILT_IN_QUESTIONS.map((q) => ({ ...q }));
}

function isValidCategory(categoryId) {
  return categoryId === 'custom' || Object.prototype.hasOwnProperty.call(KIMYAPAR_CATEGORY_MAP, categoryId);
}

export function normalizeKimyaparQuestion(raw, fallbackCategory = 'custom') {
  const safeFallback = isValidCategory(fallbackCategory) ? fallbackCategory : 'custom';

  if (typeof raw === 'string') {
    const text = raw.replace(/\s+/g, ' ').trim();
    if (!text) return null;
    return {
      id: uid('ky'),
      text,
      category: safeFallback,
      isCustom: safeFallback === 'custom',
    };
  }

  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const text = String(raw.text ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return null;

  const category = isValidCategory(raw.category) ? raw.category : safeFallback;
  const rawId = typeof raw.id === 'string' ? raw.id.trim() : '';
  const id = rawId || uid(category === 'custom' ? 'ky-custom' : 'ky');
  const isCustom = typeof raw.isCustom === 'boolean' ? raw.isCustom : category === 'custom';

  return {
    id,
    text,
    category,
    isCustom,
  };
}

export function getQuestionsForCategories(allQuestions, selectedCategoryIds) {
  if (!Array.isArray(allQuestions)) return [];

  const valid = [];
  for (const item of allQuestions) {
    const normalized = normalizeKimyaparQuestion(item, 'custom');
    if (normalized) valid.push(normalized);
  }

  if (
    !Array.isArray(selectedCategoryIds) ||
    selectedCategoryIds.length === 0 ||
    selectedCategoryIds.includes('all')
  ) {
    return valid;
  }

  const allowed = new Set(selectedCategoryIds);
  return valid.filter((q) => allowed.has(q.category));
}
