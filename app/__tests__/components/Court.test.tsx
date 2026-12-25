import { act, fireEvent, render, screen } from '@testing-library/react-native';
jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn(), from: jest.fn() } }));
import type { CourtCase } from '@/api/court';
import { AccuseForm, CaseCard, DefenseTimer } from '@/components/Court';
import { tr } from '@/i18n/tr';

const c: CourtCase = {
  id: 'c1', accuser: 'p1', accused: 'p2', charge: 'Bu golde kaleci uyudu', closes_at: new Date(Date.now() + 5 * 3600_000).toISOString(), open: true, role: 'jury',
  can_delete: false, defense: null, defense_state: 'waiting', defense_left: null, votes: 1, mine: null, tally: null, verdict: null,
};
const fns = () => ({ onStart: jest.fn(), onDefend: jest.fn(), onVote: jest.fn(), onDelete: jest.fn() });
const nameOf = (id: string) => ({ p1: 'Ali', p2: 'Veli' })[id] ?? '?';

test('dava: sanık ve suç seçilmeden açılmaz', async () => {
  const onSubmit = jest.fn();
  await render(<AccuseForm players={[{ id: 'p2', name: 'Veli' }]} onSubmit={onSubmit} />);
  await fireEvent.press(screen.getByText(tr.court.charges[0]));
  await fireEvent.press(screen.getByText(tr.court.send));
  expect(onSubmit).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByLabelText(tr.court.accuse('Veli')));
  await fireEvent.press(screen.getByText(tr.court.send));
  expect(onSubmit).toHaveBeenCalledWith('p2', tr.court.charges[0]);
});

test('jüri oy verir, savunma düğmesini görmez', async () => {
  const f = fns();
  await render(<CaseCard c={c} nameOf={nameOf} {...f} />);
  expect(screen.queryByText(tr.court.start)).toBeNull();
  await fireEvent.press(screen.getByText(tr.court.verdict.acidim));
  expect(f.onVote).toHaveBeenCalledWith('acidim');
});

test('sanık savunmayı başlatır, oy veremez', async () => {
  const f = fns();
  await render(<CaseCard c={{ ...c, role: 'accused' }} nameOf={nameOf} {...f} />);
  expect(screen.queryByText(tr.court.verdict.suclu)).toBeNull();
  await fireEvent.press(screen.getByText(tr.court.start));
  expect(f.onStart).toHaveBeenCalled();
});

test('kapanan davada karar ve dağılım; oy yoksa beraat', async () => {
  const closed = { ...c, open: false, defense_state: 'missed' as const, verdict: 'suclu' as const, votes: 3, tally: { suclu: 2, beraat: 0, acidim: 1 } };
  await render(<CaseCard c={closed} nameOf={nameOf} {...fns()} />);
  expect(screen.getByText(tr.court.verdict.suclu)).toBeTruthy();
  expect(screen.getByText('Suçlu: 2 · Beraat: 0 · Acıdım, geçtim: 1')).toBeTruthy();
  await render(<CaseCard c={{ ...closed, verdict: 'beraat', votes: 0, tally: { suclu: 0, beraat: 0, acidim: 0 } }} nameOf={nameOf} {...fns()} />);
  expect(screen.getByText(tr.court.noJury)).toBeTruthy();
});

test('30 saniye dolunca savunma alanı kapanır', async () => {
  jest.useFakeTimers();
  const onSend = jest.fn();
  await render(<DefenseTimer left={30} onSend={onSend} />);
  expect(screen.getByText(tr.court.seconds(30))).toBeTruthy();
  await act(async () => { jest.advanceTimersByTime(12_000); });
  expect(screen.getByText(tr.court.seconds(18))).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText(tr.court.defensePlaceholder), ' Zemin kaydı ');
  await fireEvent.press(screen.getByText(tr.court.sendDefense));
  expect(onSend).toHaveBeenCalledWith('Zemin kaydı');
  await act(async () => { jest.advanceTimersByTime(19_000); });
  expect(screen.getByText(tr.court.timeUp)).toBeTruthy();
  expect(screen.queryByText(tr.court.sendDefense)).toBeNull();
  jest.useRealTimers();
});
