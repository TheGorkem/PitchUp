import { act, render, screen } from '@testing-library/react-native';
import { onlineManager } from '@tanstack/react-query';
import { OfflineBanner } from '@/components/OfflineBanner';
import { tr } from '@/i18n/tr';

afterEach(() => onlineManager.setOnline(true));

test('çevrimiçiyken görünmez, bağlantı gidince uyarır', async () => {
  await render(<OfflineBanner />);
  expect(screen.queryByText(tr.offline.title)).toBeNull();
  await act(async () => onlineManager.setOnline(false));
  expect(screen.getByText(tr.offline.title)).toBeTruthy();
  expect(screen.getByText(tr.offline.hint)).toBeTruthy();
  await act(async () => onlineManager.setOnline(true));
  expect(screen.queryByText(tr.offline.title)).toBeNull();
});
