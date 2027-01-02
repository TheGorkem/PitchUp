const mockConfigure = jest.fn();
// jest-expo kendini Expo Go gibi tanıtır; burada gerçek derleme denenir.
jest.mock('expo', () => ({ ...jest.requireActual('expo'), isRunningInExpoGo: () => false }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@react-native-google-signin/google-signin', () => ({ GoogleSignin: { configure: mockConfigure } }));

const env = process.env;
afterEach(() => { process.env = env; });

const load = (web: string, ios: string) => {
  mockConfigure.mockClear();
  jest.resetModules();
  process.env = { ...env, EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: web, EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID: ios };
  return require('@/api/auth').googleAvailable;
};

test("iOS'ta kimlik eksikse Google hiç başlatılmaz", () => {
  expect(load('', '')).toBe(false);
  expect(load('web', '')).toBe(false);
  expect(mockConfigure).not.toHaveBeenCalled();
  expect(load('web', 'ios')).toBe(true);
  expect(mockConfigure).toHaveBeenCalledWith({ webClientId: 'web', iosClientId: 'ios' });
});
