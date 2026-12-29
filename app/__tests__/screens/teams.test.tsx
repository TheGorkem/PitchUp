import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { TeamBuilder, type BuilderPlayer } from '@/components/TeamBuilder';
import { balanceTeams } from '@/domain/balance';
import { tr } from '@/i18n/tr';

// Sürükleme jestleri yerel modül ister; dokunarak yerleştirme testleri için çocukları olduğu gibi çizmek yeter.
jest.mock('react-native-gesture-handler', () => ({
  GestureDetector: ({ children }: { children: unknown }) => children,
  usePanGesture: () => ({}),
}));

const players: BuilderPlayer[] = [
  { id: 'p1', name: 'Ali', rating: 9, position: 'gk', team: null, slot: null },
  { id: 'p2', name: 'Berk', rating: 8, position: 'gk', team: null, slot: null },
  { id: 'p3', name: 'Can', rating: 7, position: 'mid', team: null, slot: null },
  { id: 'p4', name: 'Deniz', rating: 6, position: 'mid', team: null, slot: null },
  { id: 'p5', name: 'Emre', rating: 5, position: 'fwd', team: null, slot: null },
  { id: 'p6', name: 'Fatih', rating: null, position: null, team: null, slot: null },
];
const names = (ids: string[]) => ids.map((id) => players.find((p) => p.id === id)!.name).sort();

test('Dengele basılınca iki takım balanceTeams sonucunu gösterir', async () => {
  await render(<TeamBuilder players={players} playersPerTeam={4} groupMean={6} editable onSave={jest.fn()} />);
  await fireEvent.press(screen.getByText(tr.teams.balance));
  const expected = balanceTeams(players, 6);
  const listA = within(screen.getByTestId('team-A')).getAllByTestId('player-name').map((n) => n.props.children).sort();
  const listB = within(screen.getByTestId('team-B')).getAllByTestId('player-name').map((n) => n.props.children).sort();
  expect(listA).toEqual(names(expected.A));
  expect(listB).toEqual(names(expected.B));
});

test('diziliş seçici takım boyuna göre seçenekleri gösterir', async () => {
  await render(<TeamBuilder players={players} playersPerTeam={7} groupMean={6} editable onSave={jest.fn()} />);
  for (const f of ['2-3-1', '3-2-1', '2-2-2']) expect(screen.getAllByText(f).length).toBeGreaterThan(0);
});

test('yetkisi olmayan kullanıcıda Kaydet ve Dengele yok', async () => {
  await render(<TeamBuilder players={players} playersPerTeam={4} groupMean={6} editable={false} onSave={jest.fn()} />);
  expect(screen.queryByText(tr.common.save)).toBeNull();
  expect(screen.queryByText(tr.teams.balance)).toBeNull();
});

test('oyuncuya sonra takıma dokununca oyuncu o takıma geçer ve kayıtta görünür', async () => {
  const onSave = jest.fn();
  await render(<TeamBuilder players={players} playersPerTeam={4} groupMean={6} editable onSave={onSave} />);
  await fireEvent.press(screen.getByText('Can'));
  await fireEvent.press(screen.getByLabelText(tr.teams.moveTo('A')));
  await fireEvent.press(screen.getByText(tr.common.save));
  const [assignments, fa, fb] = onSave.mock.calls[0];
  expect(assignments).toEqual([{ participant_id: 'p3', team: 'A', slot: null }]);
  expect(fa).toBe('2-1');
  expect(fb).toBe('2-1');
});

test('"Aynı takımda tut" ile seçilen iki oyuncu dengelemede birlikte kalır', async () => {
  await render(<TeamBuilder players={players} playersPerTeam={4} groupMean={6} editable onSave={jest.fn()} />);
  await fireEvent.press(screen.getByText(tr.teams.keepTogether));
  await fireEvent.press(screen.getByText('Ali'));
  await fireEvent.press(screen.getByText('Can'));
  expect(screen.getByText(tr.teams.pairLabel('Ali', 'Can'))).toBeTruthy();
  await fireEvent.press(screen.getByText(tr.teams.balance));
  const listA = within(screen.getByTestId('team-A')).getAllByTestId('player-name').map((n) => n.props.children);
  expect(listA.includes('Ali')).toBe(listA.includes('Can'));
});

test('takımlar kurulunca kazanma ihtimali görünür ve toplamı 100', async () => {
  await render(<TeamBuilder players={players} playersPerTeam={4} groupMean={6} editable onSave={jest.fn()} />);
  expect(screen.queryByTestId('odds')).toBeNull();
  await fireEvent.press(screen.getByText(tr.teams.balance));
  const nums = String(screen.getByTestId('odds').props.children).match(/\d+/g)!.map(Number);
  expect(nums.reduce((s, x) => s + x, 0)).toBe(100);
});

test('"Serbest" dizilişe geçince oyuncular durdukları yerde kalır ve serbest yerlerle kaydedilir', async () => {
  const onSave = jest.fn();
  await render(<TeamBuilder players={players} playersPerTeam={4} groupMean={6} editable onSave={onSave} />);
  await fireEvent.press(screen.getByText(tr.teams.balance));
  await fireEvent.press(screen.getAllByText(tr.teams.custom)[0]);
  await fireEvent.press(screen.getByText(tr.common.save));
  const [assignments, fa, fb] = onSave.mock.calls[0];
  expect(fa).toBe('custom');
  expect(fb).toBe('2-1');
  const slotsA = assignments.filter((a: { team: string }) => a.team === 'A').map((a: { slot: string }) => a.slot);
  expect(slotsA.length).toBeGreaterThan(0);
  for (const s of slotsA) expect(s === 'gk' || /^c:\d\.\d\d:\d\.\d\d$/.test(s)).toBe(true);
});

test('serbestten hazır dizilişe dönünce oyuncular dizilişin yerlerine oturur', async () => {
  const onSave = jest.fn();
  await render(<TeamBuilder players={players} playersPerTeam={4} groupMean={6} editable onSave={onSave} />);
  await fireEvent.press(screen.getByText(tr.teams.balance));
  await fireEvent.press(screen.getAllByText(tr.teams.custom)[0]);
  await fireEvent.press(screen.getAllByText('2-1')[0]);
  await fireEvent.press(screen.getByText(tr.common.save));
  const [assignments, fa] = onSave.mock.calls[0];
  expect(fa).toBe('2-1');
  for (const a of assignments.filter((x: { team: string }) => x.team === 'A')) expect(a.slot).toMatch(/^(gk|l\d-\d)$/);
});

test('ipucu sürükleyerek yerleştirmeyi anlatır', async () => {
  await render(<TeamBuilder players={players} playersPerTeam={4} groupMean={6} editable onSave={jest.fn()} />);
  expect(screen.getByText(tr.teams.hint)).toBeTruthy();
  expect(tr.teams.hint).toMatch(/sürükle/i);
});

describe('kurulu takımda yer değiştirme', () => {
  const placed: BuilderPlayer[] = players.map((p, i) => ({
    ...p, team: i < 3 ? 'A' : 'B', slot: ['gk', 'l0-0', 'l0-1'][i % 3],
  }));
  const saved = (onSave: jest.Mock) => Object.fromEntries(onSave.mock.calls[0][0].map((a: any) => [a.participant_id, [a.team, a.slot]]));

  test('sahadaki iki oyuncuya sırayla dokununca yer değiştirirler', async () => {
    const onSave = jest.fn();
    await render(<TeamBuilder players={placed} playersPerTeam={4} groupMean={6} editable onSave={onSave} />);
    await fireEvent.press(within(screen.getByTestId('pitch-A')).getByLabelText('slot-gk'));
    await fireEvent.press(within(screen.getByTestId('pitch-A')).getByLabelText('slot-l0-1'));
    await fireEvent.press(screen.getByText(tr.common.save));
    expect(saved(onSave)).toMatchObject({ p1: ['A', 'l0-1'], p3: ['A', 'gk'], p2: ['A', 'l0-0'] });
  });

  test('iki takımın oyuncuları da birbirleriyle değişir; boş yere dokununca oyuncu oraya geçer', async () => {
    const onSave = jest.fn();
    await render(<TeamBuilder players={placed} playersPerTeam={4} groupMean={6} editable onSave={onSave} />);
    await fireEvent.press(within(screen.getByTestId('pitch-A')).getByLabelText('slot-l0-0'));
    await fireEvent.press(within(screen.getByTestId('pitch-B')).getByLabelText('slot-l0-0'));
    await fireEvent.press(within(screen.getByTestId('pitch-A')).getByLabelText('slot-gk'));
    await fireEvent.press(within(screen.getByTestId('pitch-A')).getByLabelText('slot-l1-0'));
    await fireEvent.press(screen.getByText(tr.common.save));
    expect(saved(onSave)).toMatchObject({ p2: ['B', 'l0-0'], p5: ['A', 'l0-0'], p1: ['A', 'l1-0'] });
  });

  test('serbest dizilişte seçili oyuncu sahada dokunulan noktaya gider', async () => {
    const onSave = jest.fn();
    await render(<TeamBuilder players={placed} playersPerTeam={4} groupMean={6} editable onSave={onSave} />);
    await fireEvent.press(screen.getAllByText(tr.teams.custom)[0]);
    await fireEvent(screen.getByTestId('pitch-A'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 260 } } });
    await fireEvent.press(within(screen.getByTestId('pitch-A')).getByText('Berk'));
    await fireEvent.press(screen.getByTestId('pitch-A-field', { includeHiddenElements: true }), { nativeEvent: { locationX: 150, locationY: 65 } });
    await fireEvent.press(screen.getByText(tr.common.save));
    expect(saved(onSave).p2).toEqual(['A', 'c:0.50:0.25']);
  });
});

describe('kaptanlar', () => {
  const placed: BuilderPlayer[] = players.map((p, i) => ({ ...p, team: i < 3 ? 'A' : 'B', slot: null, hasAccount: p.id !== 'p6' }));

  test('yönetici her takıma kaptan seçer, kaptanlar kayıtla gönderilir', async () => {
    const onSave = jest.fn();
    await render(<TeamBuilder players={placed} playersPerTeam={4} groupMean={6} editable onSave={onSave} />);
    await fireEvent.press(screen.getByLabelText(tr.captain.pick('A')));
    expect(screen.getByText(tr.captain.pickHint)).toBeTruthy();
    await fireEvent.press(screen.getByText('Berk'));
    await fireEvent.press(screen.getByLabelText(tr.captain.pick('B')));
    await fireEvent.press(screen.getByText('Deniz'));
    expect(screen.getByLabelText(tr.captain.badge('Berk'))).toBeTruthy();
    await fireEvent.press(screen.getByText(tr.common.save));
    expect(onSave.mock.calls[0][3]).toEqual({ A: 'p2', B: 'p4' });
  });

  test('hesabı olmayan misafir kaptan seçilemez', async () => {
    const onSave = jest.fn();
    await render(<TeamBuilder players={placed} playersPerTeam={4} groupMean={6} editable onSave={onSave} />);
    await fireEvent.press(screen.getByLabelText(tr.captain.pick('B')));
    await fireEvent.press(screen.getByText('Fatih'));
    expect(screen.queryByLabelText(tr.captain.badge('Fatih'))).toBeNull();
    expect(screen.getByText(tr.captain.needsAccount)).toBeTruthy();
  });

  test('kaptan yalnızca kendi takımını dizer: takım kurma düğmeleri yok, kendi dizilişini kaydeder', async () => {
    const onSaveMyTeam = jest.fn();
    await render(
      <TeamBuilder
        players={placed}
        playersPerTeam={4}
        groupMean={6}
        editable={false}
        captains={{ A: 'p2', B: 'p4' }}
        captainOf="A"
        onSave={jest.fn()}
        onSaveMyTeam={onSaveMyTeam}
      />,
    );
    expect(screen.queryByText(tr.teams.balance)).toBeNull();
    expect(screen.getByText(tr.captain.yourTeam(tr.teams.teamName.A))).toBeTruthy();
    // A takımında 2-1, B takımının seçicisi kapalı
    await fireEvent.press(screen.getAllByText(tr.teams.custom)[0]);
    await fireEvent.press(screen.getByText('Ali'));
    await fireEvent.press(screen.getAllByLabelText('slot-gk')[0]);
    await fireEvent.press(screen.getByText(tr.common.save));
    const [formation, slots] = onSaveMyTeam.mock.calls[0];
    expect(formation).toBe('custom');
    expect(slots).toEqual(expect.arrayContaining([{ participant_id: 'p1', slot: 'gk' }]));
    expect(slots.map((s: { participant_id: string }) => s.participant_id).sort()).toEqual(['p1', 'p2', 'p3']);
  });

  test('kaptan rakip takımın oyuncusunu seçemez', async () => {
    await render(
      <TeamBuilder players={placed} playersPerTeam={4} groupMean={6} editable={false} captains={{ A: 'p2', B: 'p4' }} captainOf="A" onSave={jest.fn()} onSaveMyTeam={jest.fn()} />,
    );
    await fireEvent.press(screen.getByText('Emre'));
    // B sahasının yerleri kaptana kapalı kalır
    expect(screen.getAllByLabelText('slot-gk')[1].props.accessibilityState?.disabled ?? true).toBe(true);
  });
});
