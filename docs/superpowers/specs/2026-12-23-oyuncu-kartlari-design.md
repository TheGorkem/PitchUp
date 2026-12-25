# Oyuncu kartları ve maç simülasyonu — tasarım

Onaylandı: Görkem, 2026-12-23. Kaynak belge: https://claude.ai/artifact/1d4KsMRWHoVwMSt9toJyzx

## Amaç ve kurallar (Görkem)

Her oyuncunun grup başına bir kartı olur; maç öncesi iki takımın kartlarından simülasyon çıkar.
Kartlar uygulamanın kendi tasarımı; hiçbir oyunun adı, logosu, kart görseli kullanılmaz.

1. Herkes kendi özellik puanlarını kendisi girer.
2. İlk 3 maç içinde gruptan itiraz gelmezse puanlar kalıcı olur.
3. Performans düşünce özellikler kendiliğinden düşer.

## Kart

- 6 özellik, her biri 1–99: Hız (pace), Kondisyon (stamina), Şut (shooting), Bitiricilik (finishing), Pas (passing), Savunma (defending).
- Genel puan = 6 etkin özelliğin ortalaması, yuvarlanır.
- Mevki: gk/def/mid/fwd, oyuncu seçer.
- Kart (group_id, user_id) başınadır.
- Seviye: 1–64 bronz, 65–79 gümüş, 80–99 altın tonu.
- Geçici kartta "Geçici · n/3 maç" etiketi. Düşen özellikte "−4" işareti; dokununca neden.
- Görünür: profil, grup Üyeler sekmesi, takım kurma (küçük hâli).

## Kalıcılık ve itiraz

1. Oyuncu kartı doldurur (6 özellik + mevki). Kartsız da maça katılabilir.
2. Kart "provisional". Sayaç: skoru kesinleşen (score_state = confirmed) ve oyuncunun takımda oynadığı her maçta +1.
3. Geçici süre boyunca grup üyesi (kart sahibi hariç) bir özelliğe itiraz eder: not zorunlu (1–300), önerilen değer isteğe bağlı (1–99). Bir kişi aynı özelliğe aynı anda tek açık itiraz.
4. Açık itiraz varken kart kilitlenmez. Oyuncu kartını düzenlerse düzenlenen özelliklerdeki açık itirazlar kapanır ve sayaç sıfırlanır (her düzenleme sayacı sıfırlar).
5. Aynı özelliğe değer öneren 2+ açık itiraz olursa özellik önerilen değerlerin ortalamasına (yuvarlanır) kendiliğinden iner; o özelliğin açık itirazlarının hepsi kapanır ("applied"), sayaç sıfırlanır.
6. Sayaç 3'e ulaştığında açık itiraz yoksa kart "locked" olur; sahibi artık düzenleyemez.

## Performans kesintisi

Etkin puan = girilen puan − kesinti (en az 1). Uygulama içinde hesaplanır, her açılışta güncel.

- Geçmiş: oyuncunun bu gruptaki skoru kesinleşmiş maçları (tarih, gol, asist, kilit pas, maç puanı varsa).
- Son dönem: son 30 gün. Normal: ondan önceki 90 gün.
- Normalde 3'ten az maç varsa kesinti yok.
- Gol oranı (maç başı): düşüş = max(0, 1 − son/normal), normal > 0 ise. Bitiricilik ×15, Şut ×8, Kondisyon ×8.
- Asist + kilit pas oranı (maç başı): Pas ×15.
- Maç sayısı (30 gün başına): Hız ×8, Kondisyon ×8.
- Maç puanı ortalaması (1–10): her 1 puan düşüş Savunma −5, en fazla 15.
- Son 30 günde hiç maç yoksa sadece maç sayısı kuralı işler.
- Her özellikte toplam kesinti en fazla 15; yuvarlanır. Performans artınca puan girilen değerin üstüne çıkmaz.
- Örnek: normal maç başı 1,0 gol, son 30 gün 0,5 → %50 → Bitiricilik −8, Şut −4, Kondisyon −4.

## Simülasyon

- Takımlar kurulunca maç detayında "Maç önizlemesi"; takım kurma ekranında kazanma ihtimali canlı.
- Kartsız oyuncu (misafir dahil) tüm özellikleri 60.
- Takım gücü: Hücum = ort(0,5·Bitiricilik + 0,3·Şut + 0,2·Hız), Oyun kurma = ort(Pas), Savunma = 0,8·ort(Savunma) + 0,2·kalecinin genel puanı (kaleci yoksa ort(Savunma)).
- Dakika dakika (maç süresi, yoksa 60 dk). Her dakika her takım için pozisyon ihtimali Oyun kurma ile, gole dönme Hücum/rakip Savunma ile. Son 20 dakikada takım gücü kondisyonla azalır.
- Golcü Bitiricilik ağırlıklı, asist Pas ağırlıklı seçilir.
- 1.000 tekrar: A kazanır / berabere / B kazanır yüzdesi, en sık skor, en çok gol beklenen oyuncu. Bir örnek maçın 4–6 anı; "Tekrar oynat".
- Maç kesinleşince gerçek skor tahminin yanında. Simülasyon sunucuya yazmaz.

## Kararlar

- Simülasyon tekrar sayısıyla telefonda; kesinti ve simülasyon testli saf fonksiyonlar.
- Veritabanı: girilen puanlar, kart durumu, sayaç, itirazlar.
- Ayrı kaleci özellikleri bu sürümde yok.
- İtiraz düzeltilmezse: 2+ değer önerili itirazın ortalaması uygulanır (Görkem onayladı).
- Performans artınca puan yükselmez (Görkem onayladı).
