import { fireEvent, render, screen } from '@testing-library/react-native';
import { MatchForm } from '@/components/MatchForm';
import { tr } from '@/i18n/tr';

const start = new Date('2026-12-18T18:00:00.000Z'); // 21:00 İstanbul

test('bitiş başlangıçtan önceyse hata gösterir ve kaydetmez', async () => {
  const onSubmit = jest.fn();
  await render(<MatchForm initial={{ venueName: 'Yıldız', startsAt: start, endsAt: new Date(start.getTime() - 3600_000) }} onSubmit={onSubmit} />);
  await fireEvent.press(screen.getByText(tr.common.save));
  expect(screen.getByText(tr.match.endBeforeStart)).toBeTruthy();
  expect(onSubmit).not.toHaveBeenCalled();
});

test('saha adı boşsa hata gösterir', async () => {
  const onSubmit = jest.fn();
  await render(<MatchForm initial={{ startsAt: start }} onSubmit={onSubmit} />);
  await fireEvent.press(screen.getByText(tr.common.save));
  expect(screen.getByText(tr.match.venueRequired)).toBeTruthy();
  expect(onSubmit).not.toHaveBeenCalled();
});

test('varsayılan takım başı oyuncu 7, bitiş başlangıçtan 1 saat sonra', async () => {
  const onSubmit = jest.fn();
  await render(<MatchForm initial={{ startsAt: start }} onSubmit={onSubmit} />);
  await fireEvent.changeText(screen.getByLabelText(tr.match.venueName), ' Yıldız Halısaha ');
  await fireEvent.changeText(screen.getByLabelText(tr.match.feeNote), '100 ₺');
  await fireEvent.press(screen.getByText(tr.common.save));
  expect(onSubmit).toHaveBeenCalledWith({
    venueName: 'Yıldız Halısaha',
    venueAddress: '',
    mapUrl: '',
    startsAt: start,
    endsAt: new Date(start.getTime() + 3600_000),
    playersPerTeam: 7,
    feeNote: '100 ₺',
  });
});

test('takım başı oyuncu 4 ile 11 arasında değiştirilebilir', async () => {
  const onSubmit = jest.fn();
  await render(<MatchForm initial={{ venueName: 'S', startsAt: start, playersPerTeam: 11 }} onSubmit={onSubmit} />);
  await fireEvent.press(screen.getByLabelText(tr.match.morePlayers));
  await fireEvent.press(screen.getByText(tr.common.save));
  expect(onSubmit.mock.calls[0][0].playersPerTeam).toBe(11);
});
