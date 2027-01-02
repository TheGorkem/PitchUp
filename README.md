# Halısaha

Kapalı arkadaş gruplarının maç kurduğu, takım ayırdığı, gol/asist/kilit pas saydığı ve maç sonunda birbirine 1–10 puan verdiği iPhone + Android uygulaması.

- Tasarım: `docs/superpowers/specs/2026-12-12-ilk-surum-design.md`
- Plan: `docs/superpowers/plans/2026-12-12-ilk-surum.md`

## Kurulum

```bash
npm install                 # kökte: Supabase CLI
cd app && npm install       # Expo uygulaması
npx supabase start          # yerel Postgres + Auth + Realtime (Docker gerekir)
```

Edge Function testleri için [Deno](https://deno.com) gerekir.

## Testler

```bash
npm run test:app   # Jest (app/)
npm run test:db    # pgTAP (supabase/tests)
npm run test:fn    # deno test (supabase/functions)
npm test           # hepsi
```

## Mac'te simülatörde deneme

Gerekenler: Xcode (iOS simülatörüyle), Docker Desktop, Node 20+.

```bash
npm install && npx supabase start      # yerel veritabanı + test verisi (supabase/seed.sql)
cd app && npm install
cp .env.example .env                   # ANON_KEY'i `npx supabase status` çıktısından yaz
echo EXPO_PUBLIC_DEV_LOGIN=1 >> .env   # giriş ekranında test hesapları görünür
npx expo run:ios                       # derler ve sanal iPhone'da açar
```

Test hesapları `test1@halisaha.test` … `test14@halisaha.test`, şifre `test1234`
(1 = Organizatör). Grup "Perşembe Maçı"nda iki maç var: gelecek haftaki maçta takım kurmayı,
2 saat önce oynanmış maçta skor girme, onay ve puanlamayı deneyebilirsin. Başka oyuncu gibi
denemek için Profil → Çıkış yap, sonra başka test hesabı seç. Verileri sıfırlamak için
`npx supabase db reset`.

## Mac'te bulutla deneme (Docker'sız)

`app/.env` içinde `EXPO_PUBLIC_SUPABASE_URL` ve `EXPO_PUBLIC_SUPABASE_ANON_KEY` bulut projesinin değerleri olsun, `EXPO_PUBLIC_DEV_LOGIN` satırını sil,
sonra `app` klasöründe `npx expo run:ios`. Test hesapları bulutta yoktur; giriş ekranından e-postayla hesap aç
(Supabase'de Authentication → Sign In / Providers → Email → "Confirm email" kapalıysa onay e-postası beklenmez).

## iPhone'da Expo Go ile deneme

1. App Store'dan Expo Go'yu güncelle (uygulama SDK 58 kullanıyor; telefondaki Expo Go yalnızca bunu açar).
2. Aynı Expo hesabıyla iki yerde de giriş yap: bilgisayarda `app` klasöründe `npx expo login`, telefonda Expo Go'nun sağ üstündeki hesap simgesi.
3. `app/.env` bulut değerlerini içersin. `127.0.0.1` telefondan açılmaz.
4. `app` klasöründe `npx expo start --go --clear`, sonra karekodu iPhone'un Kamera uygulamasıyla okut. Aynı Wi-Fi'da bağlanmıyorsa `--tunnel` ekle.

Google girişi Expo Go'da çalışmaz ve düğmesi görünmez; e-postayla giriş yap.

## Yayına alma

Bu adımlar hesap gerektirir (Supabase, Expo/EAS, Apple Developer, Google Play Console).

1. **Supabase bulut projesi** (ücretsiz katman, bölge: Frankfurt):
   ```bash
   npx supabase link --project-ref <ref>
   npx supabase db push                       # migration'lar
   npx supabase functions deploy finalize-matches
   npx supabase functions deploy dispatch-push
   ```
   SQL Editor'da zamanlanmış işlerin Edge Function'ları çağırabilmesi için Vault'a iki gizli değer ekle:
   ```sql
   select vault.create_secret('https://<ref>.supabase.co', 'project_url');
   select vault.create_secret('<service_role anahtarı>', 'service_role_key');
   ```
   Authentication → Providers: **Apple** ve **Google** açılır (istemci kimlikleri `app/.env` ile aynı).
2. **Uygulama ortamı**: `app/.env` içine bulut `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY`, EAS'ta da aynı değişkenler ve `EAS_PROJECT_ID` (push token için).
3. **İç test sürümü**:
   ```bash
   cd app
   npx eas build --profile preview --platform all
   npx eas submit --profile preview --platform all   # TestFlight + Play iç test
   ```
4. **Mağaza**: metinler ve gizlilik politikası taslağı `docs/magaza/` içinde. Gizlilik politikası herkese açık bir adreste yayımlanmalı (App Store ve Play zorunlu tutar).

CI (`.github/workflows/test.yml`) her push'ta Jest, pgTAP ve Deno testlerini çalıştırır.
