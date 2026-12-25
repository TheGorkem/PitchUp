// Bekleyen bildirimleri Expo Push API'ye gönderir. Saf mantık; db ve fetch dışarıdan verilir.
export const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
export const CHUNK = 100;

export type Pending = { id: number; user_id: string; kind: string; payload: Record<string, unknown>; tokens: string[] };
export interface PushDb {
  pending(): Promise<Pending[]>;
  markSent(ids: number[]): Promise<void>;
  deleteTokens(tokens: string[]): Promise<void>;
}

const when = (iso: unknown) =>
  typeof iso === 'string'
    ? new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', weekday: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
    : '';

const hour = (iso: unknown) =>
  typeof iso === 'string'
    ? new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
    : '';

const TEXTS: Record<string, (p: Record<string, unknown>) => [string, string]> = {
  match_created: (p) => ['Yeni maç', `${p.venue ?? 'Saha'}, ${when(p.starts_at)}. Geliyor musun?`],
  reminder: (p) => ['Yarın maç var', `${p.venue ?? 'Saha'}, ${when(p.starts_at)}. Gelemeyeceksen şimdi bildir.`],
  reminder_soon: (p) => ['Maça 2 saat kaldı', `${p.venue ?? 'Saha'}, saat ${hour(p.starts_at)}. Kramponları unutma!`],
  promoted: () => ['Kadroya girdin', 'Yedekten kadroya geçtin, maçta görüşürüz!'],
  teams_final: () => ['Takımlar belli oldu', 'Hangi takımda ve hangi mevkide olduğuna bak.'],
  teams_need_update: () => ['Takımları güncelle', 'Bir oyuncu çekildi; takımlarda boş yer var.'],
  captain: (p) => ['Kaptan seçildin', `${p.team === 'B' ? 'Turuncular' : 'Yeşiller'} takımının kaptanısın. Takımını sahada diz.`],
  rating_open: () => ['Skor kesinleşti', '24 saat içinde oyunculara 1–10 puan ver ve maçın oyuncusunu seç.'],
  score_pending: (p) => ['Skoru onayla', `Yeşiller ${p.score_a ?? '?'}–${p.score_b ?? '?'} Turuncular. Skor ve senin istatistiğin doğru mu?`],
  score_disputed: () => ['Skora itiraz', 'Bir oyuncu girdiğin skora itiraz etti; kontrol edip düzenle.'],
  results_ready: () => ['Puanlar açıklandı', "Maçın puanlarına ve MVP'ye bak."],
  court_accused: () => ['Hakkında dava açıldı', 'Savunman için 30 saniyen olacak. Hazır olunca mahkemeye gir.'],
  report: () => ['Yeni şikayet', 'Grubundaki bir oyuncu şikayet edildi. Göz atmak isteyebilirsin.'],
  dispute_raised: () => ['Gol kaydına itiraz', 'Bir gol kaydına itiraz edildi; kontrol et.'],
};

export function messageFor(kind: string, payload: Record<string, unknown>) {
  const [title, body] = (TEXTS[kind] ?? (() => ['Halısaha', 'Maçında yeni bir gelişme var.']))(payload);
  return { title, body, data: { match_id: payload.match_id, kind } };
}

type Ticket = { status: 'ok' | 'error'; details?: { error?: string } };

export async function dispatchPending(db: PushDb, fetchFn: typeof fetch = fetch) {
  const rows = await db.pending();
  const msgs = rows.flatMap((r) => r.tokens.map((to) => ({ id: r.id, msg: { to, sound: 'default', ...messageFor(r.kind, r.payload) } })));
  const failed = new Set<number>();
  const dead: string[] = [];
  for (let i = 0; i < msgs.length; i += CHUNK) {
    const chunk = msgs.slice(i, i + CHUNK);
    try {
      const res = await fetchFn(EXPO_PUSH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(chunk.map((c) => c.msg)),
      });
      if (!res.ok) throw new Error(`expo ${res.status}`);
      const tickets = ((await res.json()) as { data: Ticket[] }).data;
      tickets.forEach((t, j) => {
        if (t.status === 'error' && t.details?.error === 'DeviceNotRegistered') dead.push(chunk[j].msg.to);
      });
    } catch (e) {
      console.error('dispatch-push', e);
      chunk.forEach((c) => failed.add(c.id));
    }
  }
  if (dead.length) await db.deleteTokens(dead);
  const sent = rows.map((r) => r.id).filter((id) => !failed.has(id));
  if (sent.length) await db.markSent(sent);
  return { sent: sent.length, removedTokens: dead.length };
}
