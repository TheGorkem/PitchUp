import { Alert } from 'react-native';
import { endMatch, PermanentError, sendDelete, sendGoal } from '@/api/live';
import { AppError } from '@/lib/errors';
import { tr } from '@/i18n/tr';
import { asyncStorageStore, createOutbox } from '@/live/outbox';

/** Uygulama genelinde tek gol kuyruğu: canlı ekran da, uygulama açılışı/öne gelişi de aynı kuyruğu boşaltır. */
export const liveOutbox = createOutbox(
  asyncStorageStore,
  async (g) => {
    try {
      await sendGoal(g);
    } catch (e) {
      if (e instanceof PermanentError) Alert.alert(e.message); // kalıcı hata: kuyruktan düşür
      else throw e;
    }
  },
  async (id) => {
    try {
      await sendDelete(id);
    } catch (e) {
      if (!(e instanceof PermanentError)) throw e;
    }
  },
);

/** Önce kuyruğu boşaltır; gönderilemeyen gol kalırsa maçı bitirmez (bitince geç gelen gol reddedilirdi). */
export async function endMatchSafely(
  matchId: string,
  outbox: { flush: () => Promise<{ failed: number }> } = liveOutbox,
  end: (id: string) => Promise<void> = endMatch,
) {
  const { failed } = await outbox.flush();
  if (failed > 0) throw new AppError('pending_goals', tr.live.pendingBeforeEnd(failed));
  await end(matchId);
}
