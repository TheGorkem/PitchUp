# Çevrimdışı oyunlar ve arkadaş sıralaması

Amaç: maç yokken canı sıkılan biri de uygulamayı açsın. Oyunlar internetsiz ve hesapsız oynanır; bağlantı gelince skorlar arkadaşlarla sıralanır.

## Yaklaşım
(a) Hazır oyun motoru / WebView: yeni yerel modül ya da internet ister. (b) React Native görünümleri + Reanimated: paketlerin hepsi zaten var, Expo Go'da da çalışır. Seçilen (b).
Kurallar `domain/arcade.ts` içinde saf fonksiyonlardır; ekranlar yalnızca çizer.

## Oyunlar
- **Penaltı atma:** topu parmağınla kaleye fırlat. Kaleci sallanır, her golde hızlanır ve daha uzağa uzanır. Hızlı vuruş kaleciye az zaman bırakır.
- **Frikik:** araya baraj girer. Üstünden aşır ya da parmağını kavisli çekerek yanından dolandır.
- **Penaltı kurtarma:** eldiveni parmağınla topun gittiği yere götür. Şutlar hızlanır.
- **Top sektirme:** düşen topa dokun, yere düşürme. Hızlanır ve top küçülür.

İlk üçünde 3 hak. Gol ve kurtarış 10, frikik golü 15; üst köşe golü iki kat; serinin 3.'sünden itibaren +5. Top sektirmede her dokunuş 1 puan.

## Skor ve sıralama
- Skorlar önce telefona yazılır. Hesap ve oyun başına rekor, bir de gönderilmeyi bekleyen haftalık en iyi skor saklanır. Uygulama kapansa da kaybolmaz.
- Giriş yapmadan oynanan skorlar, o telefonda ilk giriş yapan hesaba geçer.
- Sunucu hesap + oyun + hafta (pazartesi, Türkiye saati) başına en iyi skoru tutar. Aynı skor iki kez gönderilse de sonuç değişmez.
- **Arkadaş** = en az bir ortak grupta olduğun herkes. Ayrı bir arkadaşlık sistemi yok. Sıralama "Arkadaşlarım" ya da tek bir grup için, "Bu hafta" ya da "Tüm zamanlar" gösterilir.
- Çevrimdışıyken son görülen sıralama, kendi yeni skorun eklenmiş halde görünür.

## Çevrimdışı açılış
Oturum anahtarı bir saatte doluyor. İnternetsizken yenilenemediği için uygulama yaklaşık yarım dakika bekleyip giriş ekranına düşüyordu. Artık telefonda kayıtlı oturum kullanılır; sunucu oturumu gerçekten reddederse yine çıkış yapılır.

## Bilinen sınır
Skoru telefon bildirir; hile denetimi yok. Arkadaş arası eğlence için yeterli.
