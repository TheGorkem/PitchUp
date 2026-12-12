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
