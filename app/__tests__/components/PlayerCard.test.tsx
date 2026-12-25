import { fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn(), from: jest.fn() } }));
import { PlayerCard } from '@/components/PlayerCard';
import { CardEditor } from '@/components/CardEditor';
import { ObjectionForm } from '@/components/ObjectionForm';
import { tr } from '@/i18n/tr';

const base = { pace: 80, stamina: 70, shooting: 85, finishing: 90, passing: 60, defending: 40 };
const none = { pace: 0, stamina: 0, shooting: 0, finishing: 0, passing: 0, defending: 0 };

test('kart etkin özelliklerden genel puanı ve mevkiyi gösterir', async () => {
  await render(<PlayerCard name="Kerem" id="u6" position="fwd" base={base} drops={{ ...none, finishing: 8, shooting: 4, stamina: 4 }}
    reasons={{ finishing: 'Son 30 günde maç başı gol 2,0dan 1,0a indi.' }} status="locked" windowMatches={3} />);
  // (80+66+81+82+60+40)/6 = 68,2
  expect(screen.getByTestId('card-overall').props.children).toBe(68);
  expect(screen.getByText(tr.profile.positions.fwd)).toBeTruthy();
  expect(screen.getByTestId('attr-finishing').props.children).toBe(82);
  expect(screen.getByText('−8')).toBeTruthy();
  expect(screen.getByText(tr.cards.locked)).toBeTruthy();
});

test('kesinti işaretine dokununca nedenini söyler', async () => {
  const spy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await render(<PlayerCard name="Kerem" id="u6" position="fwd" base={base} drops={{ ...none, finishing: 8 }}
    reasons={{ finishing: 'Gol yarıya indi.' }} status="locked" windowMatches={3} />);
  await fireEvent.press(screen.getByText('−8'));
  expect(spy).toHaveBeenCalledWith(tr.cards.dropTitle, 'Gol yarıya indi.');
});

test('geçici kartta sayaç etiketi', async () => {
  await render(<PlayerCard name="Tolga" id="u11" position="mid" base={base} drops={none} reasons={{}} status="provisional" windowMatches={1} />);
  expect(screen.getByText(tr.cards.provisional(1))).toBeTruthy();
});

test('editör değeri artırıp azaltır ve kaydeder', async () => {
  const onSave = jest.fn();
  await render(<CardEditor initial={{ position: 'mid', ...base }} onSave={onSave} />);
  await fireEvent.press(screen.getByLabelText(`${tr.cards.attrs.pace} +`));
  await fireEvent.press(screen.getByLabelText(`${tr.cards.attrs.defending} −`));
  await fireEvent.press(screen.getByText(tr.common.save));
  expect(onSave).toHaveBeenCalledWith({ position: 'mid', ...base, pace: 81, defending: 39 });
});

test('editör 1–99 dışına çıkmaz', async () => {
  const onSave = jest.fn();
  await render(<CardEditor initial={{ position: 'gk', ...base, pace: 99, defending: 1 }} onSave={onSave} />);
  await fireEvent.press(screen.getByLabelText(`${tr.cards.attrs.pace} +`));
  await fireEvent.press(screen.getByLabelText(`${tr.cards.attrs.defending} −`));
  await fireEvent.press(screen.getByText(tr.common.save));
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ pace: 99, defending: 1 }));
});

test('itiraz notsuz gönderilmez, notla özellik ve değer gider', async () => {
  const onSubmit = jest.fn();
  await render(<ObjectionForm onSubmit={onSubmit} />);
  await fireEvent.press(screen.getByText(tr.cards.attrs.shooting));
  await fireEvent.press(screen.getByText(tr.cards.objectSend));
  expect(onSubmit).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByPlaceholderText(tr.cards.objectNote), 'Şut 85 fazla');
  await fireEvent.changeText(screen.getByPlaceholderText(tr.cards.objectSuggest), '70');
  await fireEvent.press(screen.getByText(tr.cards.objectSend));
  expect(onSubmit).toHaveBeenCalledWith({ attribute: 'shooting', note: 'Şut 85 fazla', suggested: 70 });
});

test('kartta forma numarası, lakap ve fotoğraf görünür', async () => {
  await render(<PlayerCard name="Kerem" id="u6" position="fwd" base={base} drops={none} reasons={{}} status="locked" windowMatches={3}
    nickname="Kartal" shirtNumber={9} photoUrl="https://example.com/k.jpg" />);
  expect(screen.getByText('9')).toBeTruthy();
  expect(screen.getByText('"Kartal"')).toBeTruthy();
  expect(screen.getByTestId('avatar-photo').props.source).toEqual({ uri: 'https://example.com/k.jpg' });
});

test('çöküşte kart çatlar, eski puan üstü çizili ve aşağı ok; yükselişte yalnız ok', async () => {
  const p = { name: 'Volkan', id: 'u10', position: 'def' as const, base, drops: none, reasons: {}, status: 'locked' as const, windowMatches: 3 };
  await render(<PlayerCard {...p} form={{ kind: 'crash', last: 4, usual: 7, points: 15 }} />);
  expect(screen.getByTestId('card-overall').props.children).toBe(56);
  expect(screen.getByText('71')).toBeTruthy();
  expect(screen.getByText('▼')).toBeTruthy();
  expect(screen.getByText(tr.cards.crash)).toBeTruthy();
  expect(screen.getByTestId('card-cracks')).toBeTruthy();
  await render(<PlayerCard {...p} form={{ kind: 'rise', last: 9, usual: 7, points: 10 }} />);
  expect(screen.getByTestId('card-overall').props.children).toBe(71);
  expect(screen.getByText('▲')).toBeTruthy();
  expect(screen.queryByTestId('card-cracks')).toBeNull();
});
