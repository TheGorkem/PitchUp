import { fireEvent, render, screen } from '@testing-library/react-native';
const mockAuth = { signInWithPassword: jest.fn(), signUp: jest.fn() };
jest.mock('@/lib/supabase', () => ({ supabase: { get auth() { return mockAuth; } } }));
jest.mock('@react-native-google-signin/google-signin', () => ({ GoogleSignin: { configure: jest.fn() } }));
import { signInWithEmail, signUpWithEmail } from '@/api/auth';
import { EmailLogin } from '@/components/EmailLogin';
import { tr } from '@/i18n/tr';

test('giriş ve yeni hesap; kısa şifreyle hesap açılmaz', async () => {
  const onSubmit = jest.fn();
  await render(<EmailLogin onSubmit={onSubmit} />);
  await fireEvent.changeText(screen.getByLabelText(tr.auth.email), ' a@b.co ');
  await fireEvent.changeText(screen.getByLabelText(tr.auth.password), 'kisa');
  await fireEvent.press(screen.getByText(tr.auth.signIn));
  expect(onSubmit).toHaveBeenLastCalledWith('signIn', 'a@b.co', 'kisa');
  await fireEvent.press(screen.getByText(tr.auth.toSignUp));
  await fireEvent.press(screen.getByText(tr.auth.signUp));
  expect(onSubmit).toHaveBeenCalledTimes(1);
  await fireEvent.changeText(screen.getByLabelText(tr.auth.password), 'yeterince-uzun');
  await fireEvent.press(screen.getByText(tr.auth.signUp));
  expect(onSubmit).toHaveBeenLastCalledWith('signUp', 'a@b.co', 'yeterince-uzun');
});

test('hatalar Türkçe; onay bekleyen hesapta oturum açılmaz', async () => {
  mockAuth.signInWithPassword.mockResolvedValue({ error: { code: 'invalid_credentials', message: 'x' } });
  await expect(signInWithEmail('a@b.co', 'x')).rejects.toThrow(tr.auth.errors.invalid_credentials);
  mockAuth.signUp.mockResolvedValue({ data: { session: null }, error: null });
  await expect(signUpWithEmail('a@b.co', 'x')).rejects.toThrow(tr.auth.errors.email_not_confirmed);
  mockAuth.signUp.mockResolvedValue({ data: { session: {} }, error: null });
  await expect(signUpWithEmail('a@b.co', 'x')).resolves.toBe(true);
});
