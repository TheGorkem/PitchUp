import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { onlineManager } from '@tanstack/react-query';
import { renderWithClient } from '../../test-utils/render';

const mockRpc = jest.fn();
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (...a: unknown[]) => mockPush(...a) } }));
jest.mock('@/hooks/useGroups', () => ({ useMyGroups: () => ({ data: [{ id: 'g1', name: 'Perşembe' }] }) }));
jest.mock('@/lib/supabase', () => ({ supabase: { rpc: (...a: unknown[]) => mockRpc(...a) } }));
import { ArcadeGame } from '@/components/arcade/ArcadeGame';
import { ArcadeHome } from '@/components/arcade/ArcadeHome';
import { saveScore } from '@/lib/arcadeStore';
import { tr } from '@/i18n/tr';

beforeEach(() => jest.clearAllMocks());
afterEach(() => onlineManager.setOnline(true));

test('sıralama: arkadaşlar, tek grup ve tüm zamanlar', async () => {
  mockRpc.mockResolvedValue({ data: [{ user_id: 'u2', name: 'Kerem', avatar_url: null, best: 80 }, { user_id: 'u1', name: 'Görkem', avatar_url: null, best: 40 }], error: null });
  await renderWithClient(<ArcadeHome uid="u1" />);
  const rows = await screen.findAllByTestId('board-row');
  expect(within(rows[0]).getByText('Kerem')).toBeTruthy();
  expect(within(rows[1]).getByText(tr.arcade.you)).toBeTruthy();
  expect(mockRpc).toHaveBeenLastCalledWith('arcade_leaderboard', { p_game: 'penalty', p_group: undefined, p_weekly: true });
  await fireEvent.press(screen.getByText('Perşembe'));
  await fireEvent.press(screen.getByText(tr.arcade.period.all));
  await waitFor(() => expect(mockRpc).toHaveBeenLastCalledWith('arcade_leaderboard', { p_game: 'penalty', p_group: 'g1', p_weekly: false }));
});

test('çevrimdışıyken kendi skorum ve neden eksik olduğu görünür; oyun açılır', async () => {
  onlineManager.setOnline(false);
  await saveScore('u9', 'penalty', 25);
  await renderWithClient(<ArcadeHome uid="u9" />);
  expect(await screen.findByText(tr.arcade.best(25))).toBeTruthy();
  expect(screen.getAllByTestId('board-row')).toHaveLength(1);
  expect(screen.getByText(tr.arcade.offline)).toBeTruthy();
  expect(mockRpc).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByLabelText(tr.arcade.games.freekick.name));
  expect(mockPush).toHaveBeenCalledWith('/arcade/freekick');
});

test('girişsiz liste sıralama istemez', async () => {
  await renderWithClient(<ArcadeHome uid={undefined} />);
  expect(screen.getByText(tr.arcade.guestHint)).toBeTruthy();
  expect(mockRpc).not.toHaveBeenCalled();
});

test('penaltı: üç kaçan şutta oyun biter', async () => {
  const view = await renderWithClient(<ArcadeGame game="penalty" uid={undefined} />);
  await fireEvent(view.root!, 'layout', { nativeEvent: { layout: { width: 390, height: 700 } } });
  await fireEvent.press(screen.getByText(tr.arcade.start));
  for (let i = 0; i < 3; i++) {
    const stage = screen.getByTestId('stage');
    // Kalenin çok üstüne: auta gider.
    await fireEvent(stage, 'responderGrant', { nativeEvent: { pageX: 195, pageY: 690 } });
    await fireEvent(stage, 'responderRelease', { nativeEvent: { pageX: 195, pageY: 90 } });
    await waitFor(() => expect(screen.getByLabelText(tr.arcade.lives(2 - i))).toBeTruthy(), { timeout: 3000 });
    await act(async () => { await new Promise((r) => setTimeout(r, 1100)); });
  }
  expect(screen.getByText(tr.arcade.over)).toBeTruthy();
  expect(screen.getByText(tr.arcade.again)).toBeTruthy();
}, 20000);
