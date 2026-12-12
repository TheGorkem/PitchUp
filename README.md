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
