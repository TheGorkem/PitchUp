import { render, screen } from '@testing-library/react-native';
import { LineupShareCard } from '@/components/share/LineupShareCard';
import { ResultShareCard } from '@/components/share/ResultShareCard';
import { headlineFor } from '@/domain/headline';
import { tr } from '@/i18n/tr';

test('kadro kartı iki takımı, dizilişi, kaptanı ve yedekleri gösterir', async () => {
  await render(
    <LineupShareCard
      venue="Yıldız Halı Saha"
      when="Cuma 20:00"
      teams={{
        A: { formation: '2-1', captainId: 'a1', players: [{ id: 'a1', name: 'Mert', slot: 'gk' }, { id: 'a2', name: 'Onur', slot: null }] },
        B: { formation: 'custom', captainId: null, players: [{ id: 'b1', name: 'Can', slot: 'c:0.50:0.40' }] },
      }}
    />,
  );
  expect(screen.getByText('Yıldız Halı Saha')).toBeTruthy();
  expect(screen.getByText(tr.teams.teamName.A)).toBeTruthy();
  expect(screen.getByText('2-1')).toBeTruthy();
  expect(screen.getByText(tr.teams.custom)).toBeTruthy();
  expect(screen.getByText('Mert')).toBeTruthy();
  expect(screen.getByText('C')).toBeTruthy();
  expect(screen.getByText(tr.share.bench('Onur'))).toBeTruthy();
});

test('manşet kartı başlığı, skoru, maçın oyuncusunu ve gol atanları gösterir', async () => {
  const scorers = [
    { name: 'Mert', team: 'A' as const, goals: 3, assists: 1 },
    { name: 'Can', team: 'B' as const, goals: 1, assists: 0 },
    { name: 'Onur', team: 'A' as const, goals: 0, assists: 0 },
  ];
  await render(<ResultShareCard matchId="m1" venue="Yıldız" when="Cuma 20:00" scoreA={5} scoreB={1} scorers={scorers} mvp={{ name: 'Mert', team: 'A' }} />);
  expect(screen.getByText(headlineFor({ scoreA: 5, scoreB: 1, scorers, mvp: null, seed: 'm1' }).title)).toBeTruthy();
  expect(screen.getByText('5–1')).toBeTruthy();
  expect(screen.getByText(tr.share.mvp)).toBeTruthy();
  expect(screen.getByText(` ${tr.share.stat(3, 1)}`)).toBeTruthy();
  // gol ya da asisti olmayan listede yer almaz
  expect(screen.queryByText('Onur')).toBeNull();
});

test('tek sahada Yeşiller alt yarıda, Turuncular üst yarıda ve aynalanmış', () => {
  const { fullPitchPoint } = jest.requireActual('@/components/share/LineupShareCard');
  expect(fullPitchPoint('A', { x: 0.2, y: 1 })).toEqual({ x: 0.2, y: 1 });
  expect(fullPitchPoint('A', { x: 0.5, y: 0 })).toEqual({ x: 0.5, y: 0.5 });
  expect(fullPitchPoint('B', { x: 0.2, y: 1 })).toEqual({ x: 0.8, y: 0 });
});

test('ifşa kartı açılış cümlesini, rezili, kurtarıcıyı ve mahkeme kararını gösterir', async () => {
  const { ExposeShareCard } = jest.requireActual('@/components/share/ExposeShareCard');
  await render(
    <ExposeShareCard venue="Yıldız" when="Cuma 20:00" scoreA={5} scoreB={1}
      expose={{ opener: "Bugün sahada 10 kişiydik, 1'i hayaletti.", villain: 'Ahmet', hero: 'Direk', badges: [{ badge: 'oksijen', names: 'Ahmet' }], guilty: 'Can' }} />,
  );
  expect(screen.getByText("Bugün sahada 10 kişiydik, 1'i hayaletti.")).toBeTruthy();
  expect(screen.getByText(tr.share.villain)).toBeTruthy();
  expect(screen.getByText('Direk')).toBeTruthy();
  expect(screen.getByText(tr.badges.name.oksijen)).toBeTruthy();
  expect(screen.getByText(`⚖️ ${tr.share.guilty('Can')}`)).toBeTruthy();
});
