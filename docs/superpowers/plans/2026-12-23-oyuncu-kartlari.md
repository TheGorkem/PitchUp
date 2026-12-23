# Oyuncu kartları ve simülasyon — uygulama planı

> Executor: superpowers:executing-plans (inline). Her görev TDD.

**Goal:** Grup başına oyuncu kartı (6 özellik), itiraz/kilitlenme, performans kesintisi ve maç önizleme simülasyonu.
**Architecture:** DB kart ve itirazları tutar, kilitlenmeyi skor kesinleşince tetikleyici yapar. Kesinti ve simülasyon `app/src/domain` içinde saf fonksiyonlar; ekranlar bunları çağırır.
**Tech:** Supabase (SQL + pgTAP), Expo/React Native, jest.
**Spec:** docs/superpowers/specs/2026-12-23-oyuncu-kartlari-design.md

## Global Constraints
- Özellikler 1–99; anahtarlar: pace, stamina, shooting, finishing, passing, defending.
- Kart durumu: 'provisional' | 'locked'. Kilit eşiği 3 maç.
- Kesinti tavanı özellik başına 15; tam etki 15, kısmi 8; Savunma puan başına 5.
- Kartsız oyuncu: tüm özellikler 60.
- Metinler Türkçe, `tr.cards.*`. Hiçbir oyunun adı/logosu yok.
- Gece yeşili teması (`night`), `nightText`.

## Review Focus
1. Kart sahibi kendi kartına itiraz edemez; grup dışı kart okuyamaz/itiraz edemez.
2. Kilitli kart düzenlenemez (RPC hata verir), UI düzenle düğmesini gizler.
3. Normalde maç yokken (yeni oyuncu) kesinti 0; normal oranı 0 iken bölme yok.
4. Simülasyon tek takımı boş/oyuncusuz maçta çökmez; yüzdeler toplamı 100.
5. Aynı kişi aynı özelliğe iki açık itiraz açamaz.

### Task 1: DB — kartlar ve itirazlar
Files: `supabase/migrations/20261223000100_player_cards.sql`, `supabase/tests/0014_player_cards.test.sql`, `supabase/seed.sql`
Produces:
- table `player_cards(group_id, user_id, position, pace, stamina, shooting, finishing, passing, defending, status, window_matches int, created_at, updated_at)` PK (group_id,user_id)
- table `card_objections(id, group_id, user_id, attribute, raised_by, note, suggested, status 'open'|'resolved'|'applied', created_at, closed_at)`; unique open (group,user,attribute,raised_by)
- `save_my_card(p_group uuid, p_card jsonb) returns player_cards` — üye olmalı; locked → 'card_locked'; değişen özelliklerin açık itirazları 'resolved'; window_matches = 0.
- `object_card(p_group uuid, p_user uuid, p_attribute text, p_note text, p_suggested int) returns card_objections` — kendine 'own_card'; locked → 'card_locked'; 2+ değerli açık itiraz → ortalama uygula, hepsi 'applied', window 0.
- trigger: matches.score_state → 'confirmed' olunca o maçta takımda oynayan kayıtlı oyuncuların provisional kartlarında window_matches+1; ≥3 ve açık itiraz yoksa 'locked'.
- RLS: grup üyesi okur; doğrudan yazma yok.
Tests: yukarıdaki her kural için pgTAP.

### Task 2: Domain — kesinti
Files: `app/src/domain/cards.ts`, `app/__tests__/domain/cards.test.ts`
Produces: `ATTRS`, `type Attr`, `type CardValues`, `overall(v)`, `tier(o): 'bronze'|'silver'|'gold'`, `type MatchLine {date: Date; goals; assists; keyPasses; rating: number|null}`, `computeDrops(lines, now): {drops: Record<Attr, number>; reasons: Partial<Record<Attr,string>>}`, `effective(base, drops)`.
Tests: spec örneği (1,0→0,5 → 8/4/4), normalde <3 maç → 0, son 30 gün boş → sadece Hız/Kondisyon, tavan 15, Savunma puan düşüşü, effective ≥1.

### Task 3: Domain — simülasyon
Files: `app/src/domain/simulate.ts`, `app/__tests__/domain/simulate.test.ts`
Produces: `type SimPlayer {id; name; values: CardValues; isGk: boolean}`, `teamPower(players)`, `simulateMatch(a, b, minutes, rng): {score: [number, number]; events: SimEvent[]}`, `previewMatch(a, b, minutes, runs = 1000, seed?): {pA; pDraw; pB; likelyScore: [number, number]; topScorer: {id; name; goals: number} | null}`, `mulberry32(seed)`.
Tests: yüzdeler toplamı 100; çok güçlü takım >%80 kazanır; eşit takımlar %35–65; boş takım çökmez; aynı seed aynı sonuç; ortalama toplam gol 4–14.

### Task 4: API + kart bileşeni + ekranlar
Files: `app/src/api/cards.ts`, `app/src/components/PlayerCard.tsx`, `app/src/components/CardEditor.tsx`, `app/src/app/card/[groupId].tsx` (kendi kartı), `app/src/app/card/[groupId]/[userId].tsx` (başkasının kartı + itiraz), grup Üyeler sekmesi, profil.
Tests: PlayerCard (genel puan, Geçici etiketi, kesinti işareti), CardEditor (kaydet çağrısı, kilitliyse düzenleme yok), itiraz formu notsuz gönderilmez.

### Task 5: Maç önizlemesi
Files: `app/src/components/MatchPreview.tsx`, maç detayı, TeamBuilder'da kazanma çubuğu.
Tests: MatchPreview yüzdeleri ve "Tekrar oynat".

### Son: tüm testler (app + db), web önizlemede ekran kontrolü, push, Mac'te simülatör kontrolü.
