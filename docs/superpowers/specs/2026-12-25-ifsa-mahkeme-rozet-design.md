# İfşa, mahkeme ve rezillik rozetleri

Amaç: maç sonrası masada konu açtıran, WhatsApp'a atılabilen eğlence katmanı.

## Yaklaşım
Direk, koşu, topa değme gibi şeyler uygulamada ölçülmüyor. Seçenekler: (a) organizatör elle girer, (b) grup oyuyla verilir.
Seçilen (b): var olan anonim "geyik oyları" genişler (`fun_votes`), yeni ekran ve yeni veri girişi yükü yok.

## Kurallar
- **Rozetler:** oyuncu puan ekranında rozet başına bir kişiye oy verir. Rozet, en çok oyu alana, en az 2 oyla gider (tek kişinin şakası rozet olmasın). Eşitlikte hepsi alır. Maç kesinleşince (skor onayı + 24 saat) açıklanır.
- **Günün Rezili / Günün Kurtarıcısı:** aynı oylama, aynı 2 oy eşiği. Kurtarıcıya "Direk" de aday.
- **Koleksiyon:** oyuncu kartının altında, gruptaki kesinleşmiş maçlardan sayılır.
- **İfşa görseli:** 9:16. Kişi sayısı, hayalet sayısı (Hayalet + Oksijen İsrafı), rezil, kurtarıcı, rozetler, mahkûmlar.
- **Çöküş / yükseliş:** son maç puanı, önceki en fazla 5 maçın ortalamasından 1,5+ düşükse kart çatlar ve genel puan bir sonraki maça kadar düşük görünür (fark × 5, en çok 15). 1,5+ yüksekse yukarı ok; puan yükselmez (2026-12-23 kararı). Özellikler, takım dengeleme ve simülasyon etkilenmez.
- **Bahane:** maç başına oyuncu başına bir cümle; hazır liste ya da kendi cümlesi (140 karakter).
- **Mahkeme:** maçtan sonra 7 gün içinde, oynayan hesap başka bir hesaba dava açar (maç başına en çok 2). Misafire açılmaz, savunma yapamaz. Sanık savunmayı başlatınca 30 saniyesi olur (sunucu ağ gecikmesi için 5 sn tolerans tanır), tek cümle, tek hak. Jüri: taraflar dışındaki grup üyeleri; 24 saat; Suçlu / Beraat / Acıdım, geçtim. Sonuç kapanana kadar gizli. Eşitlikte ve oy yoksa beraat.
- Davayı açan (sürerken) ya da maç/grup yöneticisi silebilir.
- Hesap silinince bahaneler, savunmalar ve açtığı davalar silinir.

## Kapsam dışı
Sesli savunma: mikrofon izni, ses dosyası saklama ve yeni yerel modül gerektirir.
