// Expo Go'da Google girişinin yerel modülü yoktur; paketi yüklemek bile hata fırlatır.
let mockExpoGo = false;
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo', () => ({ ...jest.requireActual('expo'), isRunningInExpoGo: () => mockExpoGo }));
jest.mock('@react-native-google-signin/google-signin', () => {
  throw new Error("'RNGoogleSignin' could not be found");
});

const env = process.env;
afterEach(() => { process.env = env; });

const load = (web: string, ios: string) => {
  jest.resetModules();
  process.env = { ...env, EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: web, EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID: ios };
  return require('@/api/auth').googleAvailable;
};

test('Google kimliği yokken yerel modül yüklenmez', () => {
  mockExpoGo = false;
  expect(load('', '')).toBe(false);
});

test("Expo Go'da kimlik girilmiş olsa da yerel modül yüklenmez", () => {
  mockExpoGo = true;
  expect(load('web', 'ios')).toBe(false);
});
