# Halısaha uygulaması: ilk sürüm tasarımı

Dec 12, 2026 · @Görkem

İlk sürüm, kapalı arkadaş gruplarının halısaha maçını tek yerden organize ettiği, maçta gol ve asistleri kaydettiği ve maçtan sonra birbirine 1–10 puan verdiği bir iPhone ve Android uygulamasıdır.

## Amaç ve neden

Halısaha maçları bugün WhatsApp grupları, telefonla saha tutma ve kimin geldiğini sayma üzerinden yürüyor. Kim gol attı, kim iyi oynadı gibi bilgiler maçla birlikte kayboluyor.

Uygulamanın farkı organizasyon değil, maçın kaydı ve oyuncu puanıdır. Bu yüzden ilk sürüm saha tarafına hiç girmiyor ve gücünü sayım ile puanlamaya veriyor. Önce Görkem'in kendi çevresinde gerçekten kullanılan bir sürüm çıkacak, sonra büyütülecek.

## Hedefler ve kapsam

**Hedefler**

- Bir grup kurulup davet linkiyle doldurulabilsin.
- Telefonla tutulmuş bir saha, maç olarak girilsin; herkes yerini ve saatini görüp katılımını bildirsin.
- Gelenler iki takıma ayrılsın (elle veya puana göre dengeli).
- Maç sırasında gol, asist ve isteğe bağlı kilit pas kaydedilsin.
- Maçtan sonra oyuncular birbirine 1–10 puan versin; her oyuncunun bir puanı ve istatistikleri olsun.

**Kapsam dışı (ilk sürümde yok)**

- Uygulama içinden saha rezervasyonu, saha sahibi paneli, ödeme.
- Herkese açık gruplar ve yabancılarla eksik oyuncu bulma.
- Elo benzeri ikinci "Güç Puanı".
- Her pasın sayılması.

**Başarısızlık sayılacaklar (çalışsa bile)**

- Maçı takip eden kişinin oyunu izleyemeyecek kadar telefona bakması.
- Puanların herkese 7–8 verilen, oyuncuları ayırt etmeyen bir sayıya dönüşmesi.
- Bir oyuncunun kimin ne puan verdiğini görebilmesi ve grupta küslük çıkması.
- Grubun maçı yine WhatsApp'ta organize edip uygulamayı sadece skor için açması.

## Kısıtlar

- iPhone ve Android'de aynı anda yayınlanacak, App Store ve Google Play'de olacak.
- Arayüz Türkçe.
- Saha bilgisi elle girilir; gerçek saha listesi veya API'si yok.
- Kapalı gruplarla başlar, ama grup verisi baştan "kapalı / açık" ayarı taşır ki açık gruplar sonradan eklenebilsin.
- Başlangıçta ücretsiz katmanlarla çalışmalı. Mağaza hesapları ayrıca ücretli: Apple yıllık 99 USD, Google tek seferlik 25 USD.
- Halısahada internet zayıf olabilir. Maç sırasında yapılan kayıtlar bağlantı kopsa da kaybolmamalı.

* Belirli bir tarih yok ama hız öncelikli: Görkem'in grubu zaten düzenli maç yapıyor. İlk test sürümü mümkün olan en kısa sürede bu grubun eline geçmeli; iş sırası buna göre kurulur (önce maç + sayım + puanlama, sonra süsler).

## Yaklaşımlar

Seçilen yol React Native (Expo) + Supabase. Görkem 12 Aralık'ta bunu seçti.

| Yaklaşım | Artısı | Eksisi | Durum |
| --- | --- | --- | --- |
| React Native (Expo) + Supabase | Tek kodla iki platform; giriş, veritabanı, canlı güncelleme ve sunucu fonksiyonları tek yerde; ilişkisel veri puan hesabına çok uygun | Supabase'e bağımlılık | **Seçildi** |
| Flutter + Firebase | Tek kodla iki platform, olgun altyapı | Firestore'da "puancı düzeltmeli ortalama" gibi toplu hesaplar zahmetli | Elendi |
| Ayrı Swift ve Kotlin uygulamaları | En yerel his | İki kat iş | Elendi |
| Web uygulaması (PWA) | Mağazasız, hızlı | iPhone'da bildirim zayıf, mağazada yok | Elendi |

Ürün tarafında da iki karar alındı: rezervasyon uygulama dışında yapılıp sadece girilecek (uygulama içi rezervasyon aylar sürer ve saha sahiplerini gerektirir), ve sayımda her pas yerine gol + asist tutulacak.

## Kullanıcı akışı ve ekranlar

&#91;embedded content: ilk sürüm akışı · 9 adım\]

Puanlama ve gol itirazı maç bittikten sonra aynı 24 saatte birlikte yürür; sonuçlar ikisi de kapanınca kesinleşir.

Ekranlar (tıklanabilir prototipteki sırayla):

1. Giriş: Apple veya Google ile giriş, profil.
2. Gruplarım: grup listesi, grup kur, davet linkiyle katıl.
3. Grup sayfası: yaklaşan maçlar, üyeler, grup sıralaması (oyuncu puanına göre).
4. Maç oluştur: saha adı, adres/harita linki, tarih, saat, takım başı oyuncu, ücret notu.
5. Maç detayı: yer, saat, haritada aç, Geliyorum/Gelmiyorum, kadro ve yedekler, takımlar.
6. Takım kur: oyuncuları iki takıma sürükle, rastgele kar veya "dengele"; sonra her takımın dizilişini saha çiziminde kur.
7. Canlı maç: skor, süre, +Gol, golü atan / asist / kilit pas seçimi, geri al.
8. Puanlama: maçtaki oyuncuların listesi, her birine 1–10.
9. Maç özeti: skor, goller, MVP, itiraz et; 24 saat sonra maç puanları.
10. Profil: oyuncu puanı, istatistikler, son maçlar.

## Kurallar

### Hesap ve grup

- Giriş Apple veya Google hesabıyla (ücretsiz; SMS sağlayıcısı mesaj başı ücretli ve Türkiye'de ayrıca kayıt istiyor). Profil: ad, fotoğraf, tercih edilen mevki (kaleci / defans / orta saha / forvet).
- Bir kişi birden fazla grupta olabilir. Grubu kuran yöneticidir, başka yönetici atayabilir.
- Gruba katılım davet linkiyle. Grupta `görünürlük` alanı var, ilk sürümde hep "kapalı".

### Maç

- Grup üyesi maç oluşturur: saha adı, adres veya harita linki, tarih, başlangıç ve bitiş saati, takım başı oyuncu sayısı (örn. 7), isteğe bağlı kişi başı ücret notu.
- Üyeler "Geliyorum / Gelmiyorum" der. Kadro dolunca sonra gelenler yedek listesine girer; biri çekilirse sıradaki yedek otomatik kadroya geçer ve bildirim alır.
- Bildirimler: yeni maç, maçtan 1 gün önce hatırlatma, kadroya geçiş, puanlama açıldı.
- Takımlar maçtan önce kurulur: elle ya da "dengele" ile (oyuncu puanlarına göre iki takımın toplamı en yakın olacak şekilde). Puanı olmayan yeni oyuncu ortalama sayılır.

* Maçı düzenleme ve takımları kurma yetkisi: maçı oluşturan kişi ve grup yöneticileri.
* Maçı skoru tutan kişi "Maçı bitir" ile bitirir. Bitirilmezse rezervasyon bitiş saatinden 30 dakika sonra otomatik biter.

- **Misafir:** uygulaması olmayan oyuncu. Maçı oluşturan kişi veya yönetici kadroya sadece isimle ekler. Misafir takıma girer, golü, asisti ve kilit pası skora yazılır, diğerleri ona puan verebilir. Kendisi puan veremez ve puanı oyuncu puanı olarak tutulmaz; maç özetinde görünür.
- **Seyirci:** grup üyesi maça "Seyirci" olarak katılabilir. Kadroda yer tutmaz, takıma girmez, canlı skoru ve maç özetini görür, puan vermez ve puanlanmaz.
- Misafir sonradan uygulamayı indirirse yönetici misafir kaydını onun hesabına bağlayabilir; geçmiş golleri hesabına geçer.

### Takım ayırma ve kadro düzeni

- Takımlar maçtan önce, gelenler (oyuncu + misafir) arasından kurulur. Üç yol: elle sürükle-bırak, rastgele kar, "dengele".
- Dengele: her takımda bir kaleci olacak şekilde (tercih edilen mevkiye göre) iki takımın toplam oyuncu puanı en yakın hale getirilir. Puanı olmayan oyuncu ve misafir grup ortalaması sayılır. Sonuç elle düzeltilebilir.
- Her takım için diziliş seçilir (takım başı oyuncu sayısına göre hazır düzenler; 7'li için kaleci + 2-3-1, 3-2-1, 2-2-2). Oyuncular saha çiziminde mevkilere sürüklenir; kaleci ayrı işaretlenir.
- Kadro düzeni maç detayında saha üzerinde herkese görünür; takımlar kesinleşince kadrodakilere bildirim gider.
- Takım ve diziliş kurma yetkisi: maçı oluşturan kişi ve grup yöneticileri. Maç başlayınca takımlar kilitlenir.

### Maç içi sayım

- Skoru maçı oluşturan kişi tutar; başka bir oyuncuya devredebilir. Aynı anda tek kişi kayıt girer.
- Gol kaydı: takım, golü atan, asist (isteğe bağlı), kilit pas (isteğe bağlı, asistten önceki pas). Kendi kalesine gol ayrı işaretlenir.
- Son kayıt geri alınabilir; tüm kayıtlar maç bitene kadar düzenlenebilir.
- Kadrodaki herkes skoru canlı görür.
- Maç bittiğinde 24 saatlik itiraz süresi başlar: oyuncular bir gol kaydına itiraz edebilir, skoru tutan kişi düzeltir ya da itirazı kapatır. 24 saat dolduğunda açık kalan itirazlar kayıt olduğu gibi kalarak kapanır.

### Puanlama

- Maç bitince 24 saat boyunca, maçta oynayan her oyuncu diğer oyuncuların hepsine (iki takım da) 1–10 tam sayı puan verir. Kendine puan veremez. Bir oyuncuyu atlayabilir.
- Puanlar anonimdir: kimse kimin ne verdiğini görmez, 24 saat dolana kadar sonuçlar da görünmez.
- Maç puanı = o maçta aldığı puanların puancı düzeltmeli ortalaması. Puancı düzeltmesi: her puancının verdiği puanlar hem ortalama hem yayılım olarak grubun ölçeğine getirilir (z-puanı). Herkese 4 veren de herkese 9 veren de aynı ölçeğe gelir; herkese 7–8 veren birinin küçük farkları da ayırt edici sayılır. Hiç fark gözetmeyen puancının (verdiği hepsi aynı) o maçtaki puanları hesaba katılmaz.
- Oyuncu puanı = maç puanlarının ortalaması, az maç oynayan için grup ortalamasına çekilerek (Bayes ortalaması). 3 maçtan az oynayanın puanı "yeni" etiketiyle gösterilir.
- Bir maçta en az 4 kişi puan vermediyse o maçın puanları oyuncu puanına katılmaz.
- Maçın MVP'si = en yüksek maç puanı.
- Profilde: oyuncu puanı, maç sayısı, gol, asist, kilit pas, MVP sayısı, son 5 maçın puanı.

## Teknik yapı ve veri modeli

Uygulama Expo (React Native, TypeScript) ile tek kod tabanı; sunucu tarafının tamamı Supabase.

- **Giriş:** Supabase Auth, Sign in with Apple ve Google.
- **Veri:** Supabase Postgres. Erişim kuralları satır düzeyi güvenlikle (RLS): bir kullanıcı sadece üyesi olduğu grupların verisini görür; puanları kimse tek tek okuyamaz, sadece hesaplanmış sonuçlar okunur.
- **Canlı skor:** Supabase Realtime ile `goal_events` tablosu dinlenir.
- **Puan hesabı:** 24 saat dolunca çalışan zamanlanmış bir sunucu işi (pg\_cron veya Edge Function) maç puanlarını ve oyuncu puanlarını hesaplayıp yazar.
- **Bildirim:** Expo Push, bir Edge Function üzerinden.
- **Çevrimdışı kayıt:** maç içi kayıtlar önce telefonda sıraya alınır, bağlantı gelince gönderilir.
- **Dağıtım:** EAS Build ve EAS Submit ile mağazalara; test sürümü TestFlight ve Google Play iç test kanalı üzerinden.

| Tablo | Ne tutar | Önemli alanlar |
| --- | --- | --- |
| profiles | Oyuncu | ad, fotoğraf, mevki, telefon |
| groups | Grup | ad, görünürlük (kapalı/açık), davet kodu |
| group\_members | Grup üyeliği | rol (yönetici/üye), katılma tarihi |
| matches | Maç | grup, saha adı, adres/harita linki, başlangıç, bitiş, takım başı oyuncu, ücret notu, her takımın dizilişi, durum (planlı / sürüyor / bitti / kesinleşti), skoru tutan |
| match\_players | Katılım ve takım | oyuncu (hesap) veya misafir adı, rol (oyuncu / misafir / seyirci), durum (geliyor / gelmiyor / yedek), takım (A/B), saha üzerindeki mevki |
| goal\_events | Gol kaydı | takım, golü atan, asist, kilit pas, kendi kalesine, zaman |
| event\_disputes | Gol itirazı | kayıt, itiraz eden, açıklama, durum |
| ratings | Tek bir puan | maç, puanlayan, puanlanan, 1–10 |
| match\_player\_scores | Maç sonucu (hesaplanmış) | maç puanı, MVP |
| player\_group\_stats | Oyuncu özeti (hesaplanmış) | oyuncu puanı, maç, gol, asist, kilit pas, MVP |

## Sonraki sürümler

1. **Açık gruplar:** grup "açık" yapılabilir, arama ile bulunur, isteyen katılma isteği gönderir, yönetici onaylar. Şikayet ve engelleme gelir.
2. **Güç Puanı (Elo):** maç sonuçlarından hesaplanan ikinci puan, takım dengelemeyi iyileştirir.
3. **Uygulama içi rezervasyon:** saha sahibi paneli, boş saatler, ödeme.

## Kararlar ve geliştiriciye bırakılanlar

**Görkem'in kararları:** iki platform; rezervasyon uygulama dışında; kapalı gruplarla başlayıp sonra açık gruplar; 1–10 puan; gol + asist + isteğe bağlı kilit pas; misafir oyuncu ve seyirci eklenebilir; tarih yok ama en hızlı şekilde kendi grubunda denemek; React Native (Expo) + Supabase.

**Claude'un önerdiği, Görkem'in kontrol etmesi gerekenler:**

- Giriş Apple/Google ile, SMS yok.
- Skoru tek kişi tutar, devredebilir; maç sonrası 24 saat itiraz.
- Kilit pas = asistten önceki pas.
- Herkes iki takımdaki herkese puan verir, anonim, 24 saat.
- Oyuncu puanı her grup için ayrı tutulur; aynı kişi iki grupta iki ayrı puana sahip olabilir.
- Puancı düzeltmeli ortalama + az maçta grup ortalamasına çekme; en az 4 puancı şartı.
- Yedek listesi ve otomatik kadroya geçiş.
- Kişi başı ücret sadece not, ödeme yok.

* Maçı düzenleme yetkisi maçı oluşturanda ve yöneticilerde; maç bitirilmezse bitiş saatinden 30 dakika sonra otomatik biter; 24 saatte kapanmayan itiraz kaydı değiştirmez.
* Puancı düzeltmesi ortalama ile birlikte yayılımı da düzeltir (z-puanı).

**Geliştiriciye bırakılanlar:** ekranların görsel tasarımı (tıklanabilir prototip temel alınır), düzeltme formülünün sabitleri, çevrimdışı sıra mekanizması, test stratejisi.

**Kaynaklar:** [tıklanabilir prototip](https://claude.ai/artifact/GypQidY8TufMwbtiiW5c1T), [gol, pas ve rating tasarımı v1](https://claude.ai/artifact/GAogeWhv9J8Dhqj72Dc4k8).
