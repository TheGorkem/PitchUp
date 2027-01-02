import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { submitArcadeScore } from '@/api/arcade';
import { addScore, claimGuest, markSynced, pendingOf, type GameId, type Scores } from '@/domain/arcade';

const KEY = 'halisaha:arcade:v1';
let scores: Scores = {};
const listeners = new Set<() => void>();
let writes: Promise<unknown> = Promise.resolve();

const notify = () => listeners.forEach((l) => l());

const loaded = AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (raw) scores = JSON.parse(raw) as Scores;
    notify();
  })
  // Okunamayan kayıt oyunu engellemesin.
  .catch(() => undefined);

/** Yükleme bitmeden yapılan değişiklik eski kaydı ezmesin diye önce yüklenmesi beklenir. */
async function update(fn: (s: Scores) => Scores) {
  await loaded;
  const next = fn(scores);
  if (next === scores) return;
  scores = next;
  notify();
  const json = JSON.stringify(next);
  writes = writes.then(() => AsyncStorage.setItem(KEY, json)).catch(() => undefined);
  await writes;
}

export const saveScore = (owner: string, game: GameId, score: number) => update((s) => addScore(s, owner, game, score));

let running: Promise<boolean> | null = null;

/** Bekleyen skorları hesaba gönderir. Gönderilemeyen telefonda kalır, sonraki denemede gider. En az biri gittiyse true. */
export function syncScores(uid: string): Promise<boolean> {
  running ??= run(uid).finally(() => {
    running = null;
  });
  return running;
}

async function run(uid: string): Promise<boolean> {
  await update((s) => claimGuest(s, uid));
  let sent = false;
  const tried = new Set<string>();
  // Gönderim sürerken yapılan yeni skor da bu turda gitsin diye her adımda güncel listeye bakılır.
  for (;;) {
    const p = pendingOf(scores, uid).find((x) => !tried.has(`${x.game}:${x.at}`));
    if (!p) return sent;
    tried.add(`${p.game}:${p.at}`);
    try {
      await submitArcadeScore(p.game, p.score, p.at);
    } catch {
      continue;
    }
    await update((s) => markSynced(s, uid, p.game, p.week, p.score));
    sent = true;
  }
}

export function useScores(): Scores {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => scores,
    () => scores,
  );
}
