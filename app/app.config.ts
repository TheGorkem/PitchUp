import type { ExpoConfig, ConfigContext } from 'expo/config';

// app.json temel ayarları taşır (ad, bundle id app.halisaha, şema halisaha, eklentiler).
// Burada yalnızca ortama göre değişenler eklenir.
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  extra: {
    ...config.extra,
    eas: { projectId: process.env.EAS_PROJECT_ID },
  },
});
