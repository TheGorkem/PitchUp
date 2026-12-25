import { render, screen } from '@testing-library/react-native';
import { Pitch } from '@/components/Pitch';

test('serbest dizilişte oyuncular kendi yerlerinde ve kaleci kalede görünür', async () => {
  await render(
    <Pitch
      formation="custom"
      color="#5BE3A6"
      players={[
        { id: 'a', name: 'Ali', slot: 'gk' },
        { id: 'b', name: 'Berk', slot: 'c:0.30:0.40' },
        { id: 'c', name: 'Can', slot: null },
      ]}
    />,
  );
  expect(screen.getByText('Ali')).toBeTruthy();
  expect(screen.getByText('Berk')).toBeTruthy();
  expect(screen.queryByText('Can')).toBeNull();
  expect(screen.getByLabelText('slot-c:0.30:0.40')).toBeTruthy();
});

test('hazır dizilişte boş yerler + ile görünür', async () => {
  await render(<Pitch formation="2-2" color="#5BE3A6" players={[{ id: 'a', name: 'Ali', slot: 'l0-0' }]} />);
  expect(screen.getByText('Ali')).toBeTruthy();
  expect(screen.getAllByText('+')).toHaveLength(3);
  expect(screen.getByText('K')).toBeTruthy();
});
